import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '../lib/format';
import type { CurrencyCode, ThemeMode, UserProfile } from '../types/domain';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  logout: () => Promise<void>;
  updateUserProfile: (updates: {
    displayName?: string;
    currency?: CurrencyCode;
    timezone?: string;
    monthlyAlertThresholdPct?: number;
  }) => Promise<void>;
  getAuthHeaders: () => Promise<Record<string, string>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function applyDocumentTheme(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('ali_hamza_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    applyDocumentTheme(theme);
    localStorage.setItem('ali_hamza_theme', theme);
  }, [theme]);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(firebaseUser);

      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      if (!firebaseUser.emailVerified) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      unsubProfile = onSnapshot(
        userRef,
        async (snap) => {
          if (!snap.exists()) {
            const initialProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || 'user@example.com',
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Ali Hamza User',
              photoURL: firebaseUser.photoURL || '',
              currency: DEFAULT_CURRENCY,
              timezone: DEFAULT_TIMEZONE,
              theme,
              monthlyAlertThresholdPct: 80,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            try {
              await setDoc(userRef, initialProfile);
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}`);
            }
          } else {
            const data = snap.data() as UserProfile;
            setProfile(data);
            if (data.theme === 'dark' || data.theme === 'light') {
              setThemeState(data.theme);
            }
          }
          setLoading(false);
        },
        (err) => {
          setLoading(false);
          handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const setTheme = useCallback(
    async (next: ThemeMode) => {
      setThemeState(next);
      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            theme: next,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Theme remains applied locally even if profile is still initializing
        }
      }
    },
    [user]
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleAuthProvider);
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await sendEmailVerification(cred.user);
    setUser({ ...cred.user });
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    setUser(refreshed ? ({ ...refreshed } as User) : null);
    return Boolean(refreshed?.emailVerified);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
  }, []);

  const updateUserProfile = useCallback(
    async (updates: {
      displayName?: string;
      currency?: CurrencyCode;
      timezone?: string;
      monthlyAlertThresholdPct?: number;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const userRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(userRef, {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user]
  );

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    if (!auth.currentUser) {
      throw new Error('Authentication required');
    }
    const token = await auth.currentUser.getIdToken();
    return {
      Authorization: `Bearer ${token}`,
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        theme,
        setTheme,
        signInWithGoogle,
        registerWithEmail,
        signInWithEmail,
        sendResetEmail,
        resendVerificationEmail,
        refreshSession,
        logout,
        updateUserProfile,
        getAuthHeaders,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
