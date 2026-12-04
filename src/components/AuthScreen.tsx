import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

type AuthMode = 'login' | 'register' | 'reset';

export const AuthScreen: React.FC = () => {
  const {
    user,
    theme,
    setTheme,
    signInWithGoogle,
    registerWithEmail,
    signInWithEmail,
    sendResetEmail,
    resendVerificationEmail,
    refreshSession,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email & password sign-in is not yet enabled on your Firebase project. Use Google Sign-In below, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Invalid email or password. Please verify your credentials.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters long.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google Sign-In window was closed before completing authentication.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else if (mode === 'register') {
        if (!name.trim()) throw new Error('Please enter your full name.');
        await registerWithEmail(name, email, password);
        setNotice('Account created. A verification email has been sent to your inbox.');
      } else {
        await sendResetEmail(email);
        setNotice('Password reset instructions have been sent to your email address.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  // Email verification hold screen for email/password signups
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f8fb] dark:bg-[#060d1a] p-6">
        <div className="w-full max-w-md bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] rounded-xl p-8">
          <div className="flex items-center justify-between mb-6">
            <BrandLogo size="md" />
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-[#1e3256] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="w-11 h-11 rounded-lg bg-[#0B1D3A]/10 dark:bg-[#E0B44A]/15 text-[#0B1D3A] dark:text-[#E0B44A] flex items-center justify-center mb-4">
            <Mail className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Verify your email address
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
            We sent a verification link to <strong className="text-slate-900 dark:text-white">{user.email}</strong>. Verify your email before unlocking your ledger and private vault.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
              {notice}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  const verified = await refreshSession();
                  if (!verified) {
                    setNotice('Verification not detected yet. Please click the link in your email inbox.');
                  }
                } catch (err) {
                  setError(formatAuthError(err));
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              I have verified my email
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await resendVerificationEmail();
                  setNotice('A fresh verification link was dispatched to your inbox.');
                } catch (err) {
                  setError(formatAuthError(err));
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-200 dark:border-[#1e3256] text-slate-700 dark:text-slate-200 text-sm font-medium flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-[#12213d] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Resend verification email
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              Sign out and switch account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#f7f8fb] dark:bg-[#060d1a]">
      {/* Left Architectural Showcase Column */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-[#071326] text-white flex-col justify-between p-12">
        <img
          src="/src/assets/images/wealth_vault_study_1796394065482.jpg"
          alt="Private executive wealth study"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(160deg, rgba(7,19,38,0.92) 0%, rgba(11,29,58,0.78) 55%, rgba(6,13,26,0.96) 100%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo size="lg" onDark />
          <span className="text-xs font-mono tracking-wider text-[#E0B44A]">PKR · ASIA/KARACHI</span>
        </div>

        <div className="relative z-10 max-w-xl my-auto py-12">
          <div className="flex items-center gap-4 mb-6">
            <img
              src="/src/assets/images/vault_shield_crest_1796394063793.jpg"
              alt="ALI HAMZA security shield crest"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover border border-[#E0B44A]/40"
            />
            <div>
              <p className="text-xs font-medium text-[#E0B44A] tracking-wide">
                Private Wealth &amp; Document Vault
              </p>
              <p className="text-sm text-slate-300 mt-0.5">
                Your Money. Your Memories. Your Control.
              </p>
            </div>
          </div>

          <h1
            className="font-display text-4xl xl:text-5xl font-bold tracking-tight text-white leading-[1.12] mb-5"
            style={{ textWrap: 'balance' }}
          >
            Command your personal finances and private archives in one vault.
          </h1>
          <p className="text-base text-slate-300 leading-relaxed max-w-lg mb-10">
            Track Cash, Meezan, Easypaisa, and JazzCash balances in real time, monitor monthly budgets, and safeguard personal documents and memories with strict account isolation.
          </p>

          <div className="grid grid-cols-3 gap-6 pt-8 border-t border-white/15">
            <div>
              <p className="text-xs text-slate-400 mb-1">Accounts Supported</p>
              <p className="text-sm font-semibold text-white">Cash, Bank, Mobile</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Vault Formats</p>
              <p className="text-sm font-semibold text-white">PDF, Office, Photos</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Data Isolation</p>
              <p className="text-sm font-semibold text-white">Per-User Ownership</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-[#E0B44A]" />
          <span>Protected by verified authentication, rate limiting, and private server storage</span>
        </div>
      </div>

      {/* Right Sign-In / Register Form Column */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white dark:bg-[#0c172b] border-l border-slate-200 dark:border-[#1e3256]">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandLogo size="md" />
          </div>
          <div className="hidden lg:block text-xs text-slate-500 dark:text-slate-400">
            ALI HAMZA Workspace
          </div>
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle color theme"
            className="p-2.5 rounded-lg border border-slate-200 dark:border-[#1e3256] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#12213d] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="mb-7">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'register'
                  ? 'Create your private vault'
                  : 'Reset your password'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              {mode === 'login'
                ? 'Sign in to access your financial ledger and digital vault.'
                : mode === 'register'
                  ? 'Set up your personal finance and memory manager in PKR.'
                  : 'Enter your email address to receive a secure password reset link.'}
            </p>
          </div>

          {/* Primary Google Sign-In */}
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-4 rounded-lg border border-slate-300 dark:border-[#28406b] bg-white dark:bg-[#12213d] text-slate-900 dark:text-white text-sm font-semibold flex items-center justify-center gap-3 hover:bg-slate-50 dark:hover:bg-[#16294a] transition-colors cursor-pointer disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200 dark:bg-[#1e3256]" />
            <span className="text-xs text-slate-400 dark:text-slate-500">or with email</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-[#1e3256]" />
          </div>

          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#071122] rounded-lg mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setNotice(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#12213d] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setNotice(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#12213d] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setError(null);
                setNotice(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'reset'
                  ? 'bg-white dark:bg-[#12213d] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Reset
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 leading-relaxed">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ali Hamza"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C9972C]/50"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C9972C]/50"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-slate-200 dark:border-[#1e3256] bg-white dark:bg-[#071122] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C9972C]/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
            >
              {mode === 'reset' ? <KeyRound className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              {busy
                ? 'Processing...'
                : mode === 'login'
                  ? 'Sign In to Workspace'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Send Password Reset Link'}
            </button>
          </form>
        </div>

        <p className="text-xs text-slate-400 dark:text-slate-500 text-center">
          ALI HAMZA · Your Money. Your Memories. Your Control.
        </p>
      </div>
    </div>
  );
};
