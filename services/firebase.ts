
import { initializeApp, getApp, getApps, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

/**
 * Robust env lookup.
 * Vite automatically populates import.meta.env with variables prefixed with VITE_.
 * Our vite.config.ts also maps process.env for broader compatibility.
 */
const getEnv = (key: string): string => {
  // @ts-ignore
  const metaVal = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env[key] : undefined;
  // @ts-ignore
  const processVal = typeof process !== 'undefined' && process.env ? process.env[key] : undefined;
  
  return (metaVal || processVal || "").trim();
};

const firebaseConfig = {
  apiKey: getEnv('VITE_FIREBASE_API_KEY'),
  authDomain: getEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: getEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: getEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: getEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: getEnv('VITE_FIREBASE_APP_ID')
};

const isConfigValid = !!(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isConfigValid) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    console.log("CheckReality AI: Firebase initialized successfully.");
  } catch (error) {
    console.error("Firebase Initialization Error:", error);
  }
} else {
  console.warn(
    "CheckReality AI: Firebase configuration is missing or incomplete.\n" +
    "Authentication and Firestore features will be disabled.\n" +
    "Please ensure your .env file is in the project root and restart the dev server."
  );
}

export { auth, db };
