
import React, { useState, useEffect } from 'react';
import Splash from './components/Splash';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import { User } from './types';
import { auth } from './services/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

const App: React.FC = () => {
  const [isSplashVisible, setIsSplashVisible] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Show splash for 10 seconds
    const splashTimer = setTimeout(() => {
      setIsSplashVisible(false);
    }, 10000);

    // Guard: Only listen to auth if the service was initialized
    let unsubscribe = () => {};
    if (auth) {
      unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          setCurrentUser({
            username: firebaseUser.displayName || 'Auditor',
            email: firebaseUser.email || ''
          });
        } else {
          setCurrentUser(null);
        }
        setInitializing(false);
      });
    } else {
      // If auth is null (missing config), just stop initializing
      setInitializing(false);
    }

    return () => {
      clearTimeout(splashTimer);
      unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  if (isSplashVisible) {
    return <Splash />;
  }

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="text-cyan-500 uppercase tracking-widest text-xs font-black animate-pulse">
          Initializing Security Protocols...
        </div>
        <div className="w-48 h-1 bg-slate-900 rounded-full overflow-hidden">
          <div className="h-full bg-cyan-500 animate-[loading_2s_infinite]"></div>
        </div>
        <style>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
      </div>
    );
  }

  // If not logged in (or auth is missing), show Auth screen
  // Auth screen will handle the "missing auth" case by showing an error to the user
  if (!currentUser) {
    return <Auth />;
  }

  return <Dashboard user={currentUser} onLogout={handleLogout} />;
};

export default App;
