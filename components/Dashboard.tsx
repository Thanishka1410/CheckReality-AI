
import React, { useState, useEffect } from 'react';
import { User, DetectionResult, RiskLevel } from '../types';
import { analyzeContent } from '../services/geminiService';
import { db, auth } from '../services/firebase';
import { collection, addDoc, query, where, onSnapshot, orderBy } from 'firebase/firestore';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

const FuturisticLogo = ({ className = "w-10 h-10" }: { className?: string }) => (
  <div className={`${className} flex items-center justify-center relative group`}>
    <div className="absolute inset-0 bg-blue-500/10 blur-[10px] rounded-full group-hover:bg-blue-500/20 transition-all"></div>
    <svg viewBox="0 0 100 100" className="w-full h-full relative z-10" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dashShieldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <path d="M50 5 L15 20 V45 C15 70 50 90 50 90 C50 90 85 70 85 45 V20 L50 5Z" fill="url(#dashShieldGradient)" />
      <g transform="translate(50, 48)">
        <path d="M-22 0 Q0 -18 22 0 Q0 18 -22 0" stroke="white" strokeWidth="4" fill="none" />
        <path d="M-5 0 L-1 4 L6 -4" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </svg>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [uploading, setUploading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [results, setResults] = useState<DetectionResult[]>([]);
  const [currentResult, setCurrentResult] = useState<DetectionResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [textAreaValue, setTextAreaValue] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!auth || !db) return;
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    try {
      const q = query(
        collection(db, "scans"),
        where("userId", "==", currentUser.uid),
        orderBy("timestamp", "desc")
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DetectionResult));
        setResults(docs);
      });

      return () => unsubscribe();
    } catch (err) {
      console.error("Firestore Subscribe Error:", err);
    }
  }, []);

  const saveToFirestore = async (result: Omit<DetectionResult, 'id'>) => {
    if (!auth || !db) {
      // Offline fallback: Add to local state only
      const localResult = { ...result, id: Math.random().toString(36).substr(2, 9) } as DetectionResult;
      setResults(prev => [localResult, ...prev]);
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) return;

    try {
      await addDoc(collection(db, "scans"), {
        ...result,
        userId: currentUser.uid
      });
    } catch (err) {
      console.error("Firestore Save Error:", err);
    }
  };

  const processFile = async (file: File) => {
    const supportedTypes = ['text/plain', 'application/pdf', 'image/jpeg', 'image/png', 'video/mp4'];
    if (!supportedTypes.includes(file.type) && !file.name.endsWith('.txt') && !file.name.endsWith('.docx')) {
      alert(`File type not supported yet.`);
      return;
    }

    setErrorMsg(null);
    setUploading(true);
    setProgress(5);
    
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setPreviewType(file.type);

    const timer = setInterval(() => {
        setProgress(prev => (prev < 90 ? prev + (90 - prev) * 0.12 : prev));
    }, 200);

    try {
      const result = await analyzeContent(file, file.type || 'application/octet-stream', file.name);
      clearInterval(timer);
      setProgress(100);
      
      await saveToFirestore({
        timestamp: result.timestamp,
        fileName: result.fileName,
        fileType: result.fileType,
        probability: result.probability,
        category: result.category,
        explanation: result.explanation,
        risk: result.risk
      });

      setTimeout(() => {
        setUploading(false);
        setPreviewing(true);
        setTimeout(() => {
          setCurrentResult(result);
          setPreviewing(false);
          setProgress(0);
        }, 3500);
      }, 500);

    } catch (err: any) {
      clearInterval(timer);
      setUploading(false);
      setProgress(0);
      setErrorMsg(err.message);
    }
  };

  const handleTextAnalysis = async () => {
    if (!textAreaValue.trim()) return;
    setErrorMsg(null);
    setUploading(true);
    setProgress(20);

    try {
      const result = await analyzeContent(textAreaValue, 'text/plain', "Text Stream");
      await saveToFirestore({
        timestamp: result.timestamp,
        fileName: result.fileName,
        fileType: result.fileType,
        probability: result.probability,
        category: result.category,
        explanation: result.explanation,
        risk: result.risk
      });
      setProgress(100);
      setTimeout(() => {
        setUploading(false);
        setCurrentResult(result);
        setTextAreaValue('');
        setProgress(0);
      }, 500);
    } catch (err: any) {
      setUploading(false);
      setProgress(0);
      setErrorMsg(err.message);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const downloadReport = (res: DetectionResult) => {
    const content = `CHECKREALITY AI - FORENSIC REPORT\nID: ${res.id}\nSource: ${res.fileName}\nAI Confidence: ${res.probability}%\nExplanation: ${res.explanation}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CR_Report_${res.id}.txt`;
    a.click();
  };

  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      case 'medium': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'low': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      default: return 'text-slate-400';
    }
  };

  const getRiskBarColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'bg-gradient-to-r from-rose-600 to-rose-400';
      case 'medium': return 'bg-gradient-to-r from-amber-600 to-amber-400';
      case 'low': return 'bg-gradient-to-r from-emerald-600 to-emerald-400';
      default: return 'bg-slate-500';
    }
  };

  const radius = 34; 
  const circumference = 2 * Math.PI * radius; 
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-cyan-500/30">
      <nav className="border-b border-white/5 bg-slate-950/80 backdrop-blur-2xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-4 group cursor-pointer" onClick={() => setCurrentResult(null)}>
            <FuturisticLogo className="w-12 h-12" />
            <div className="flex flex-col">
                <span className="text-2xl font-black tracking-tighter text-white leading-none">CheckReality AI</span>
                <span className="text-[10px] text-cyan-500 font-bold uppercase tracking-[0.3em] leading-none mt-1">Forensic Node</span>
            </div>
          </div>
          <div className="flex items-center space-x-6">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-xs font-black text-slate-300 uppercase tracking-widest">{user.username}</span>
              <span className={`text-[9px] font-bold uppercase tracking-widest ${auth ? 'text-emerald-500' : 'text-amber-500'}`}>
                {auth ? 'Authenticated' : 'Local Session'}
              </span>
            </div>
            <button onClick={onLogout} className="w-10 h-10 rounded-xl bg-slate-900 border border-white/5 flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-rose-400/10 transition-all">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {!db && (
          <div className="mb-8 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center space-x-3">
            <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Archive sync is offline. Scans will persist only for this session.</span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-10">
            {errorMsg && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center space-x-3">
                  <svg className="w-5 h-5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span className="text-xs font-bold text-rose-400">{errorMsg}</span>
                </div>
              </div>
            )}

            <section>
              <h2 className="text-lg font-black flex items-center mb-5 uppercase tracking-widest text-slate-500">
                <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full mr-3 animate-ping"></span>
                Initialize Analysis
              </h2>
              <div 
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => { e.preventDefault(); setIsDragging(false); const file = e.dataTransfer.files?.[0]; if (file) processFile(file); }}
                className={`relative group transition-all duration-700 border border-white/5 rounded-[2.5rem] overflow-hidden min-h-[22rem] flex items-center justify-center
                  ${isDragging ? 'border-cyan-500/50 bg-cyan-500/5 scale-[1.01]' : 'bg-slate-900/40 hover:bg-slate-900/60 hover:border-white/10'}
                  ${uploading || previewing ? 'pointer-events-none' : 'cursor-pointer'}
                `}
              >
                {uploading ? (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-xl">
                    <div className="w-32 h-32 relative mb-6">
                      <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full -rotate-90">
                        <circle cx="40" cy="40" r={radius} fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="6" />
                        <circle 
                          cx="40" cy="40" r={radius} 
                          fill="none" 
                          stroke="#22d3ee" 
                          strokeWidth="6" 
                          strokeDasharray={circumference} 
                          strokeDashoffset={strokeDashoffset} 
                          strokeLinecap="round"
                          className="transition-all duration-300 shadow-[0_0_20px_rgba(34,211,238,1)]" 
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center font-black text-2xl text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.8)]">
                        {Math.round(progress)}%
                      </div>
                    </div>
                    <p className="text-sm font-black text-cyan-400 uppercase tracking-[0.4em] animate-pulse">Scanning Neural Paths...</p>
                  </div>
                ) : previewing ? (
                  <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950 p-6">
                    <div className="w-full max-w-lg h-56 rounded-3xl overflow-hidden border border-white/10 bg-black flex items-center justify-center relative shadow-2xl group/preview">
                        {previewType.startsWith('image/') ? (
                          <img src={previewUrl!} className="w-full h-full object-cover opacity-80 group-hover/preview:opacity-100 transition-opacity" alt="Forensic Source" />
                        ) : previewType.startsWith('video/') ? (
                          <video src={previewUrl!} className="w-full h-full object-cover opacity-80 group-hover/preview:opacity-100 transition-opacity" autoPlay muted loop />
                        ) : (
                          <div className="text-slate-700 italic text-sm uppercase tracking-widest font-black">Decrypting Stream...</div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-cyan-500/20 to-transparent animate-pulse pointer-events-none"></div>
                        <div className="absolute top-4 left-4 flex items-center space-x-2 bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/20">
                            <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></div>
                            <span className="text-[10px] font-black text-white uppercase tracking-tighter">Forensic Scan v2.4</span>
                        </div>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-4 animate-pulse uppercase tracking-[0.4em] font-black">Extracting Synthetic Markers...</p>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-full p-12 text-center group cursor-pointer">
                    <div className="w-20 h-20 mb-6 bg-slate-950 rounded-3xl border border-white/5 flex items-center justify-center group-hover:border-cyan-500/50 group-hover:shadow-[0_0_30px_rgba(6,182,212,0.3)] transition-all duration-500">
                      <svg className="w-9 h-9 text-slate-600 group-hover:text-cyan-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <p className="text-xl font-bold text-white group-hover:text-cyan-400 transition-colors">Inject Forensic Material</p>
                    <p className="text-[11px] text-slate-500 mt-3 uppercase tracking-[0.3em] font-black">Digital Assets • Visual Media • Neural Streams</p>
                    <input type="file" className="hidden" onChange={handleFileChange} />
                  </label>
                )}
              </div>
            </section>

            <section className="bg-slate-900/30 border border-white/5 rounded-[2.5rem] p-8 relative overflow-hidden">
              <h2 className="text-xs font-black flex items-center mb-5 uppercase tracking-[0.3em] text-slate-500"> Linguistic Heuristics </h2>
              <textarea 
                className="w-full h-40 bg-slate-950/40 border border-white/5 rounded-2xl p-5 text-sm text-slate-300 focus:border-cyan-500/50 transition-all outline-none resize-none placeholder:text-slate-800"
                placeholder="Analyze suspicious text streams here..."
                value={textAreaValue}
                onChange={(e) => setTextAreaValue(e.target.value)}
              />
              <div className="flex items-center justify-end mt-5">
                <button 
                  onClick={handleTextAnalysis}
                  disabled={uploading || !textAreaValue.trim()}
                  className="px-6 py-2.5 bg-slate-950 hover:bg-slate-900 border border-white/10 disabled:opacity-30 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all"
                >
                  Initiate Scan
                </button>
              </div>
            </section>

            {currentResult && !previewing && (
              <section className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                <div className="bg-slate-900/60 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 relative overflow-hidden shadow-2xl">
                  <div className="flex flex-wrap items-start justify-between gap-6 mb-10 relative z-10">
                    <div className="flex items-center space-x-5">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${getRiskColor(currentResult.risk)} bg-white/5 shadow-inner`}>
                         <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                         </svg>
                      </div>
                      <div>
                        <div className="text-[10px] font-black text-cyan-500 uppercase tracking-widest mb-1">Forensic Complete</div>
                        <h3 className="text-2xl font-black truncate max-w-sm tracking-tighter">{currentResult.fileName}</h3>
                      </div>
                    </div>
                    <div className={`px-5 py-2.5 rounded-full border text-xs font-black uppercase tracking-[0.2em] shadow-lg ${getRiskColor(currentResult.risk)}`}>
                      {currentResult.category}
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-10 relative z-10">
                    <div className="space-y-8">
                      <div>
                        <div className="flex items-end justify-between mb-4">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">AI Probability Matrix</span>
                          <span className={`text-5xl font-black tracking-tighter ${getRiskColor(currentResult.risk).split(' ')[0]}`}>{currentResult.probability}%</span>
                        </div>
                        <div className="w-full h-3.5 bg-slate-950 rounded-full p-1 border border-white/5 overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-[1.5s] ease-out ${getRiskBarColor(currentResult.risk)}`} style={{ width: `${currentResult.probability}%` }}></div>
                        </div>
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 rounded-3xl p-6 relative overflow-hidden group">
                        <h4 className="text-[10px] font-black text-slate-500 mb-4 uppercase tracking-widest">Neural Verdict</h4>
                        <p className="text-slate-300 text-sm leading-relaxed font-medium italic">"{currentResult.explanation}"</p>
                      </div>
                    </div>
                    <div className="flex flex-col justify-end">
                        <button onClick={() => downloadReport(currentResult)} className="w-full py-5 bg-gradient-to-r from-blue-600 to-teal-500 text-white text-xs font-black uppercase tracking-widest rounded-2xl transition-all">
                          Export Forensic Report
                        </button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>

          <div className="lg:col-span-4 space-y-8">
            <h2 className="text-xs font-black flex items-center text-slate-500 uppercase tracking-[0.4em]"> Data Archives </h2>
            <div className="space-y-4 max-h-[700px] overflow-y-auto pr-3 custom-scrollbar">
              {results.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-700 bg-slate-900/20 border border-white/5 border-dashed rounded-[2.5rem]">
                  <p className="text-[10px] font-black uppercase tracking-widest">Empty Archive</p>
                </div>
              ) : (
                results.map((res) => (
                  <button 
                    key={res.id}
                    onClick={() => setCurrentResult(res)}
                    className={`w-full text-left p-5 rounded-2xl border transition-all relative overflow-hidden group
                      ${currentResult?.id === res.id ? 'bg-cyan-500/10 border-cyan-500/40 shadow-lg shadow-cyan-900/10' : 'bg-slate-900/40 border-white/5 hover:bg-slate-900/60 hover:border-white/10'}
                    `}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-black text-xs truncate max-w-[140px] tracking-tight">{res.fileName}</span>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-md border ${getRiskColor(res.risk)}`}>
                        {res.probability}%
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-white/5 text-center">
          <p className="text-slate-700 text-[9px] font-black uppercase tracking-[0.6em]">CheckReality AI Forensic Node v2.4.0</p>
      </footer>
    </div>
  );
};

export default Dashboard;
