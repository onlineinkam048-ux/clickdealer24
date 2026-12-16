import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../firebase';
import { subscribeToStore, syncConfigToServer } from '../lib/storage';
import {
  isBootstrappedAdminFirebaseUser,
  pullAllStateFromFirestore,
  pushAllStateToFirestore,
  resetSyncMemoryCache,
  type FirestoreSyncSummary,
} from '../lib/firestoreSync';

interface FirebaseContextValue {
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isAdminEmail: boolean;
  isConnected: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  lastSyncSummary: FirestoreSyncSummary | null;
  syncError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutFirebase: () => Promise<void>;
  backupNow: (forceFull?: boolean) => Promise<FirestoreSyncSummary | null>;
  restoreNow: (forceOverwrite?: boolean) => Promise<FirestoreSyncSummary | null>;
  clearSyncError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function formatSyncErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'error' in parsed) {
      const inner = String(parsed.error || '');
      if (inner.toLowerCase().includes('quota exceeded')) {
        return 'Firestore ফ্রি ডেইলি কোটা পূর্ণ হয়েছে (আগামীকাল Pacific Midnight-এ রিসেট হবে)।';
      }
      if (inner.toLowerCase().includes('permission')) {
        return `Firestore অনুমতি ত্রুটি (${parsed.path || ''}): আপনার ভেরিফায়েড অ্যাডমিন Google ইমেইল (${parsed.authInfo?.email || 'unknown'}) দিয়ে সাইন ইন করুন।`;
      }
      return inner;
    }
  } catch {
    // Plain error string
  }
  if (raw.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    return `Firebase: Error (auth/unauthorized-domain) — বর্তমান ডোমেইন (${host}) Firebase Authentication-এ অনুমোদিত নয়। Render ডোমেইনে Google Sign-In চালাতে Firebase Console > Authentication > Settings > Authorized domains-এ "${host}" যোগ করুন (নিজস্ব Firebase প্রজেক্টের VITE_FIREBASE_* ভ্যারিয়েবল ব্যবহার করলে), অথবা AI Studio লিংক থেকে Cloud Sync ও নিচের JSON Backup/Restore ব্যবহার করুন।`;
  }
  if (raw.includes('popup-closed-by-user')) {
    return 'Google সাইন-ইন পপআপ বন্ধ করা হয়েছে।';
  }
  if (raw.includes('popup-blocked')) {
    return 'ব্রাউজারে পপআপ ব্লক করা হয়েছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
  }
  return raw;
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastSyncSummary, setLastSyncSummary] = useState<FirestoreSyncSummary | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const isPullingRef = useRef(false);
  const isPushingRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const initialSyncedUidRef = useRef<string | null>(null);

  const isAdminEmail = isBootstrappedAdminFirebaseUser(firebaseUser);

  useEffect(() => {
    void testConnection().then((ok) => setIsConnected(ok));
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void testConnection().then((ok) => setIsConnected(ok));
      } else {
        resetSyncMemoryCache();
        initialSyncedUidRef.current = null;
      }
    });
    return () => unsubscribe();
  }, []);

  const backupNow = useCallback(
    async (forceFull = false): Promise<FirestoreSyncSummary | null> => {
      const current = auth.currentUser;
      if (!current || !isBootstrappedAdminFirebaseUser(current)) {
        setSyncError(
          'ক্লাউড সিঙ্ক করতে অ্যাডমিন Google অ্যাকাউন্ট (onlineinkam048@gmail.com বা clickdealeradmin@gmail.com) দিয়ে সাইন ইন করুন।'
        );
        return null;
      }
      if (isPushingRef.current || isPullingRef.current) return null;

      isPushingRef.current = true;
      setIsSyncing(true);
      setSyncError(null);
      try {
        const summary = await pushAllStateToFirestore(current, { forceFull });
        setLastSyncedAt(summary.timestamp);
        setLastSyncSummary(summary);
        return summary;
      } catch (err) {
        setSyncError(formatSyncErrorMessage(err));
        return null;
      } finally {
        isPushingRef.current = false;
        setIsSyncing(false);
      }
    },
    []
  );

  const restoreNow = useCallback(
    async (forceOverwrite = false): Promise<FirestoreSyncSummary | null> => {
      const current = auth.currentUser;
      if (!current || !isBootstrappedAdminFirebaseUser(current)) {
        setSyncError(
          'রিস্টোর করতে অ্যাডমিন Google অ্যাকাউন্ট (onlineinkam048@gmail.com বা clickdealeradmin@gmail.com) দিয়ে সাইন ইন করুন।'
        );
        return null;
      }
      if (isPullingRef.current) return null;

      isPullingRef.current = true;
      setIsSyncing(true);
      setSyncError(null);
      try {
        const summary = await pullAllStateFromFirestore(current, { forceOverwrite });
        setLastSyncedAt(summary.timestamp);
        setLastSyncSummary(summary);
        return summary;
      } catch (err) {
        setSyncError(formatSyncErrorMessage(err));
        return null;
      } finally {
        isPullingRef.current = false;
        setIsSyncing(false);
      }
    },
    []
  );

  // Initial pull-then-push lifecycle when authenticated admin connects
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid || !isAdminEmail || initialSyncedUidRef.current === uid) {
      return;
    }
    initialSyncedUidRef.current = uid;

    void (async () => {
      const pulled = await restoreNow(false);
      // If Firestore had no prior data yet, seed current state once
      if (pulled && pulled.pulledDocs === 0) {
        await backupNow(false);
      } else if (pulled && pulled.pulledDocs > 0) {
        try {
          const res = await fetch('/api/sync/events');
          if (res.ok) {
            const ev = await res.json();
            if (ev?.success && ev.serverBootstrapped === false) {
              await syncConfigToServer(true);
            }
          }
        } catch {
          // ignore transient offline checks
        }
      }
    })();
  }, [authReady, firebaseUser?.uid, isAdminEmail, restoreNow, backupNow]);

  // Debounced auto-sync (>= 2.5s) whenever local store changes while admin Google session is active
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid || !isAdminEmail) return;

    const unsubscribe = subscribeToStore(() => {
      if (isPullingRef.current) return;
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void backupNow(false);
      }, 2500);
    });

    return () => {
      unsubscribe();
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [authReady, firebaseUser?.uid, isAdminEmail, backupNow]);

  const signInWithGoogle = useCallback(async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setSyncError(formatSyncErrorMessage(err));
    }
  }, []);

  const signOutFirebase = useCallback(async () => {
    setSyncError(null);
    await signOut(auth);
    resetSyncMemoryCache();
    setLastSyncSummary(null);
  }, []);

  const clearSyncError = useCallback(() => setSyncError(null), []);

  return (
    <FirebaseContext.Provider
      value={{
        firebaseUser,
        authReady,
        isAdminEmail,
        isConnected,
        isSyncing,
        lastSyncedAt,
        lastSyncSummary,
        syncError,
        signInWithGoogle,
        signOutFirebase,
        backupNow,
        restoreNow,
        clearSyncError,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
