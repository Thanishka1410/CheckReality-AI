
import React, { useState } from 'react';
import { auth } from '../services/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile 
} from 'firebase/auth';

const FuturisticLogo = ({ className = "w-16 h-16" }: { className?: string }) => (
  <div className={`${className} flex items-center justify-center relative`}>
    <div className="absolute inset-0 bg-blue-500/10 blur-[20px] rounded-full"></div>
    <svg viewBox="0 0 100 100" className="w-full h-full relative z-10" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="authShieldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <path d="M50 5 L15 20 V45 C15 70 50 90 50 90 C50 90 85 70 85 45 V20 L50 5Z" fill="url(#authShieldGradient)" />
      <g transform="translate(50, 48)">
        <path d="M-22 0 Q0 -18 22 0 Q0 18 -22 0" stroke="white" strokeWidth="4" fill="none" />
        <path d="M-5 0 L-1 4 L6 -4" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </svg>
  </div>
);

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');

  const handleToggle = () => {
    setIsLogin(!isLogin);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!auth) {
      setError("CRITICAL: Firebase Auth service is offline. Please check .env configuration.");
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, formData.email, formData.password);
      } else {
        if (!formData.username) throw new Error("Username is required");
        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        await updateProfile(userCredential.user, { displayName: formData.username });
      }
    } catch (err: any) {
      setError(err.message.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-950 relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-2xl h-[500px] bg-blue-600/5 blur-[150px] pointer-events-none"></div>

      <div className="mb-10 flex flex-col items-center animate-in fade-in zoom-in duration-700">
        <FuturisticLogo className="mb-4 w-24 h-24" />
        <h1 className="text-4xl font-black text-white tracking-tighter">CheckReality AI</h1>
        <p className="text-cyan-500 text-xs font-bold uppercase tracking-[0.3em] mt-1">Security Node v2.4</p>
      </div>

      <div className="w-full max-w-md bg-slate-900/40 backdrop-blur-3xl border border-white/10 rounded-[2rem] p-10 z-10 shadow-2xl relative">
        <div className="absolute -top-px left-10 right-10 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent"></div>
        
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">
            {isLogin ? 'Access Portal' : 'Register Auditor'}
          </h2>
          <p className="text-slate-400 text-sm">
            {isLogin ? 'Initialize verification session' : 'Join the global truth network'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Identity (Username)</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="w-full px-5 py-4 bg-slate-950/50 border border-white/5 rounded-2xl focus:outline-none focus:border-cyan-500/50 text-white transition-all text-sm placeholder:text-slate-700"
                placeholder="Forensic Agent"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Auditor Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full px-5 py-4 bg-slate-950/50 border border-white/5 rounded-2xl focus:outline-none focus:border-cyan-500/50 text-white transition-all text-sm placeholder:text-slate-700"
              placeholder="auditor@checkreality.ai"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Encryption Key (Password)</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full px-5 py-4 bg-slate-950/50 border border-white/5 rounded-2xl focus:outline-none focus:border-cyan-500/50 text-white transition-all text-sm placeholder:text-slate-700"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
              <p className="text-rose-400 text-[10px] font-bold text-center animate-pulse uppercase leading-relaxed">
                {error}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-teal-500 hover:from-blue-500 hover:to-teal-400 text-white font-black rounded-2xl shadow-xl shadow-blue-900/40 transition-all active:scale-95 mt-6 text-sm uppercase tracking-widest disabled:opacity-50"
          >
            {loading ? 'Establishing Link...' : isLogin ? 'Establish Link' : 'Register Node'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button
            onClick={handleToggle}
            className="text-[10px] font-bold text-slate-500 hover:text-cyan-400 uppercase tracking-widest transition-colors"
          >
            {isLogin ? "New Auditor? Request Access" : 'Existing Node? Re-link'}
          </button>
        </div>
      </div>
      
      {!auth && (
        <div className="fixed bottom-6 left-6 right-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl backdrop-blur-md z-50">
          <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em] text-center">
            Development Mode: Firebase not configured. Historical sync and authentication are disabled.
          </p>
        </div>
      )}
    </div>
  );
};

export default Auth;
