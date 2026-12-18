// src/context/AuthContext.tsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  firebaseAuth,
  firebaseDb,
  isFirebaseConfigured,
} from '../config/firebase';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<boolean>;
  signInWithApple: () => Promise<boolean>;
  signUp: (
    displayName: string,
    email: string,
    password: string
  ) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: false,
  isConfigured: false,
  error: null,
  signIn: async () => false,
  signInWithGoogle: async () => false,
  signInWithApple: async () => false,
  signUp: async () => false,
  signOut: async () => {},
  clearError: () => {},
});

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Console.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    default:
      return err instanceof Error
        ? err.message
        : 'Authentication failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(firebaseAuth));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseAuth) return;
    const unsub = onAuthStateChanged(firebaseAuth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return unsub;
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!firebaseAuth) {
      setError('Firebase keys are not configured in .env yet.');
      return false;
    }
    setError(null);
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(
        firebaseAuth,
        email.trim(),
        password
      );
      if (firebaseDb) {
        await setDoc(
          doc(firebaseDb, 'users', cred.user.uid),
          {
            email: cred.user.email ?? email.trim(),
            name: cred.user.displayName ?? '',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
      return true;
    } catch (err) {
      setError(formatAuthError(err));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const signUp = useCallback(
    async (displayName: string, email: string, password: string) => {
      if (!firebaseAuth) {
        setError('Firebase keys are not configured in .env yet.');
        return false;
      }
      setError(null);
      setLoading(true);
      try {
        const cleanName = displayName.trim();
        const cleanEmail = email.trim();
        const cred = await createUserWithEmailAndPassword(
          firebaseAuth,
          cleanEmail,
          password
        );
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName });
        }
        if (firebaseDb) {
          await setDoc(
            doc(firebaseDb, 'users', cred.user.uid),
            {
              name: cleanName,
              email: cleanEmail,
              watchlist: [],
              portfolio: [],
              preferredBroker: null,
              dismissedAlertIds: [],
              broker: null,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
        return true;
      } catch (err) {
        setError(formatAuthError(err));
        return false;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const signInWithOAuth = useCallback(
    async (
      createProvider: () => GoogleAuthProvider | OAuthProvider,
      providerLabel: string
    ) => {
      if (!firebaseAuth) {
        setError('Firebase keys are not configured in .env yet.');
        return false;
      }
      if (Platform.OS !== 'web') {
        setError(
          `${providerLabel} sign-in uses Web OAuth popup in preview; native iOS/Android OAuth needs a development build.`
        );
        return false;
      }
      setError(null);
      setLoading(true);
      try {
        const provider = createProvider();
        const cred = await signInWithPopup(firebaseAuth, provider);
        if (firebaseDb) {
          const userRef = doc(firebaseDb, 'users', cred.user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            await setDoc(
              userRef,
              {
                name: cred.user.displayName ?? '',
                email: cred.user.email ?? '',
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          } else {
            await setDoc(
              userRef,
              {
                name: cred.user.displayName ?? '',
                email: cred.user.email ?? '',
                watchlist: [],
                portfolio: [],
                preferredBroker: null,
                dismissedAlertIds: [],
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        }
        return true;
      } catch (err) {
        setError(formatAuthError(err));
        return false;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const signInWithGoogle = useCallback(
    () =>
      signInWithOAuth(() => {
        const provider = new GoogleAuthProvider();
        provider.addScope('email');
        provider.addScope('profile');
        return provider;
      }, 'Google'),
    [signInWithOAuth]
  );

  const signInWithApple = useCallback(
    () =>
      signInWithOAuth(() => {
        const provider = new OAuthProvider('apple.com');
        provider.addScope('email');
        provider.addScope('name');
        return provider;
      }, 'Apple'),
    [signInWithOAuth]
  );

  const signOut = useCallback(async () => {
    if (!firebaseAuth) return;
    setError(null);
    await firebaseSignOut(firebaseAuth);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isConfigured: isFirebaseConfigured,
      error,
      signIn,
      signInWithGoogle,
      signInWithApple,
      signUp,
      signOut,
      clearError,
    }),
    [
      user,
      loading,
      error,
      signIn,
      signInWithGoogle,
      signInWithApple,
      signUp,
      signOut,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
