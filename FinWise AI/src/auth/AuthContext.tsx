import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import type { AppUser } from '../types/finance';
import {
  clearLocalSession,
  getLocalSession,
  localLogin,
  localSignUp,
} from './localAuth';

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  login: (email: string, password: string) => Promise<AppUser>;
  loginWithGoogle: () => Promise<AppUser>;
  signUp: (fullName: string, email: string, password: string) => Promise<AppUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const FIREBASE_CONFIG_FALLBACK_CODES = new Set([
  'auth/operation-not-allowed',
  'auth/configuration-not-found',
  'auth/invalid-api-key',
  'auth/app-not-authorized',
  'auth/unauthorized-domain',
  'auth/network-request-failed',
]);

function getFirebaseErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code: unknown }).code);
  }
  return '';
}

function mapFirebaseAuthError(code: string, mode: 'login' | 'signup'): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please log in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return mode === 'login'
        ? 'Invalid email or password. Please check your credentials and try again.'
        : 'Unable to create account with those credentials.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    default:
      return mode === 'login'
        ? 'Unable to sign in right now. Please try again.'
        : 'Unable to create your account right now. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(
      auth,
      (fbUser) => {
        if (!active) return;
        if (fbUser) {
          clearLocalSession();
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName:
              fbUser.displayName || fbUser.email?.split('@')[0] || 'FinWise User',
            provider: 'firebase',
          });
          setAuthNotice(null);
        } else {
          const localUser = getLocalSession();
          setUser(localUser);
          if (localUser) {
            setAuthNotice(
              'Running in local session mode (browser storage). Enable Email/Password in Firebase Console for cloud auth.'
            );
          }
        }
        setLoading(false);
      },
      () => {
        if (!active) return;
        const localUser = getLocalSession();
        setUser(localUser);
        setLoading(false);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signUp = useCallback(async (fullName: string, email: string, password: string) => {
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      try {
        await updateProfile(cred.user, { displayName: cleanName });
      } catch {
        // Non-fatal: displayName can still be saved in Firestore/local state
      }
      clearLocalSession();
      const nextUser: AppUser = {
        uid: cred.user.uid,
        email: cred.user.email || cleanEmail,
        displayName: cleanName || cred.user.displayName || cleanEmail.split('@')[0],
        provider: 'firebase',
      };
      setUser(nextUser);
      setAuthNotice(null);
      return nextUser;
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (FIREBASE_CONFIG_FALLBACK_CODES.has(code)) {
        const localUser = await localSignUp(cleanName, cleanEmail, password);
        setUser(localUser);
        setAuthNotice(null);
        return localUser;
      }
      throw new Error(mapFirebaseAuthError(code, 'signup'));
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim();
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      clearLocalSession();
      const nextUser: AppUser = {
        uid: cred.user.uid,
        email: cred.user.email || cleanEmail,
        displayName: cred.user.displayName || cleanEmail.split('@')[0],
        provider: 'firebase',
      };
      setUser(nextUser);
      setAuthNotice(null);
      return nextUser;
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (FIREBASE_CONFIG_FALLBACK_CODES.has(code)) {
        const localUser = await localLogin(cleanEmail, password);
        setUser(localUser);
        setAuthNotice(null);
        return localUser;
      }
      throw new Error(mapFirebaseAuthError(code, 'login'));
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      clearLocalSession();
      const nextUser: AppUser = {
        uid: cred.user.uid,
        email: cred.user.email || '',
        displayName:
          cred.user.displayName || cred.user.email?.split('@')[0] || 'FinWise User',
        provider: 'firebase',
      };
      setUser(nextUser);
      setAuthNotice(null);
      return nextUser;
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      switch (code) {
        case 'auth/popup-closed-by-user':
        case 'auth/cancelled-popup-request':
          throw new Error('Google sign-in was cancelled.');
        case 'auth/popup-blocked':
          throw new Error('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
        case 'auth/unauthorized-domain':
          throw new Error('This domain is not authorized in Firebase Console (Authentication → Settings → Authorized domains).');
        case 'auth/operation-not-allowed':
          throw new Error('Google sign-in is not enabled in Firebase Console yet.');
        case 'auth/account-exists-with-different-credential':
          throw new Error('An account already exists with this email using a different sign-in method.');
        default:
          throw new Error(
            err instanceof Error
              ? err.message
              : 'Unable to complete Google sign-in. Please try again.'
          );
      }
    }
  }, []);

  const logout = useCallback(async () => {
    clearLocalSession();
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
    } catch (err) {
      console.warn('Firebase signOut warning:', err);
    }
    setUser(null);
    setAuthNotice(null);
  }, []);

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authNotice,
      clearAuthNotice,
      login,
      loginWithGoogle,
      signUp,
      logout,
    }),
    [user, loading, authNotice, clearAuthNotice, login, loginWithGoogle, signUp, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
