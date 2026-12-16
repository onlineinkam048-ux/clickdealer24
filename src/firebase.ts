import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore, getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import defaultFirebaseConfig from '../firebase-applet-config.json';

const hasCustomFirebaseEnv = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID &&
    import.meta.env.VITE_FIREBASE_APP_ID
);

const firebaseConfig = hasCustomFirebaseEnv
  ? {
      projectId: String(import.meta.env.VITE_FIREBASE_PROJECT_ID),
      appId: String(import.meta.env.VITE_FIREBASE_APP_ID),
      apiKey: String(import.meta.env.VITE_FIREBASE_API_KEY),
      authDomain: String(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
      firestoreDatabaseId: String(
        import.meta.env.VITE_FIREBASE_DATABASE_ID || '(default)'
      ),
      storageBucket: String(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || ''),
      messagingSenderId: String(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || ''),
    }
  : defaultFirebaseConfig;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const db = (() => {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 15 },
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
})();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_APP_INFO = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  authDomain: firebaseConfig.authDomain,
  isCustomEnv: hasCustomFirebaseEnv,
} as const;

let inFlightConnectionTest: Promise<boolean> | null = null;

export async function testConnection(): Promise<boolean> {
  if (inFlightConnectionTest) {
    return inFlightConnectionTest;
  }

  inFlightConnectionTest = (async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
        return false;
      }
      // Unauthenticated permission-denied on /test/connection confirms the Firestore endpoint is reachable
      return true;
    } finally {
      inFlightConnectionTest = null;
    }
  })();

  return inFlightConnectionTest;
}

if (typeof window !== 'undefined') {
  void testConnection();
}
