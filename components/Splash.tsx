
import React from 'react';

// Futuristic AI Cybersecurity Logo Component
const FuturisticLogo = ({ className = "w-32 h-32" }: { className?: string }) => (
  <div className={`${className} flex items-center justify-center relative`}>
    {/* Glow Effect */}
    <div className="absolute inset-0 bg-blue-500/20 blur-[40px] rounded-full animate-pulse"></div>
    <svg viewBox="0 0 100 100" className="w-full h-full relative z-10" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="shieldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      {/* Circuit Lines Background */}
      <g stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" fill="none">
        <path d="M10 30 L30 30 L35 25" />
        <path d="M90 70 L70 70 L65 75" />
        <circle cx="35" cy="25" r="1" fill="rgba(255,255,255,0.2)" />
        <circle cx="65" cy="75" r="1" fill="rgba(255,255,255,0.2)" />
      </g>

      {/* Glowing Digital Shield */}
      <path 
        d="M50 5 L15 20 V45 C15 70 50 90 50 90 C50 90 85 70 85 45 V20 L50 5Z" 
        fill="url(#shieldGradient)" 
        fillOpacity="0.9"
        filter="url(#glow)"
      />
      
      {/* Stylized Eye + Integrated Checkmark */}
      <g transform="translate(50, 48)" filter="url(#glow)">
        {/* Eye Outer */}
        <path 
          d="M-22 0 Q0 -18 22 0 Q0 18 -22 0" 
          stroke="white" 
          strokeWidth="3.5" 
          fill="rgba(0,0,0,0.2)" 
        />
        {/* Eye Inner / Iris */}
        <circle cx="0" cy="0" r="7.5" fill="white" fillOpacity="0.1" stroke="white" strokeWidth="1" />
        {/* Checkmark Pupil */}
        <path 
          d="M-5 0 L-1 4 L6 -4" 
          stroke="#020617" 
          strokeWidth="4" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          fill="none" 
        />
        <path 
          d="M-5 0 L-1 4 L6 -4" 
          stroke="white" 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          fill="none" 
        />
      </g>
    </svg>
  </div>
);

const Splash: React.FC = () => {
  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center z-50 overflow-hidden">
      {/* Background Tech Motifs */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-600/10 blur-[120px] rounded-full"></div>
      </div>

      <div className="animate-splash text-center relative z-10">
        <div className="mb-12 flex justify-center scale-110 md:scale-125">
          <FuturisticLogo className="w-48 h-48 md:w-64 md:h-64" />
        </div>
        
        <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter mb-4 font-sans bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400">
          CheckReality AI
        </h1>
        <p className="text-cyan-400 text-sm md:text-base font-bold tracking-[0.5em] uppercase animate-pulse">
          Truth Verification Engine
        </p>
        <div className="mt-8 flex justify-center space-x-2">
            {[...Array(3)].map((_, i) => (
                <div key={i} className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.2}s` }}></div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default Splash;
