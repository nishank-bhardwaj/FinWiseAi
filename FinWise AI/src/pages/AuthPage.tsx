import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User as UserIcon } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useAuth } from '../auth/AuthContext';

type AuthMode = 'login' | 'signup';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage() {
  const { user, loading, login, loginWithGoogle, signUp } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/home" replace />;
  }

  const switchMode = (nextMode: AuthMode) => {
    soundEngine.playUiClick();
    setMode(nextMode);
    setFieldErrors({});
    setSubmitError(null);
  };

  const validate = (): boolean => {
    const errors: FieldErrors = {};

    if (mode === 'signup') {
      if (!fullName.trim()) {
        errors.fullName = 'Please enter your full name.';
      } else if (fullName.trim().length < 2) {
        errors.fullName = 'Full name must be at least 2 characters.';
      }
    }

    if (!email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Please enter your password.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (mode === 'signup') {
      if (!confirmPassword) {
        errors.confirmPassword = 'Please confirm your password.';
      } else if (confirmPassword !== password) {
        errors.confirmPassword = 'Passwords do not match.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signUp(fullName, email, password);
      }
      soundEngine.playSaveChime();
      navigate('/home', { replace: true });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Authentication failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    soundEngine.playUiClick();
    setSubmitError(null);
    setFieldErrors({});
    setGoogleSubmitting(true);
    try {
      await loginWithGoogle();
      soundEngine.playSaveChime();
      navigate('/home', { replace: true });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Google sign-in failed. Please try again.'
      );
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#090E1A] text-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle ambient background accents matching the 3D observatory */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-32 w-96 h-96 rounded-full bg-sky-500/10 blur-3xl"
      />

      <div className="relative w-full max-w-md rounded-2xl bg-[#0D1424]/96 border border-white/12 p-6 sm:p-7 shadow-2xl space-y-6">
        {/* Brand Header */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400 text-xs font-bold">
              F
            </span>
            <span className="text-xs font-semibold tracking-wide text-emerald-400">
              FinWise AI · Financial Decision Companion
            </span>
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            {mode === 'login'
              ? 'Sign in to manage your personal finances and explore your 3D cash-flow observatory.'
              : 'Track income, expenses, loans, and simulate big purchases with live 3D clarity.'}
          </p>
        </div>

        {/* Mode Toggle Tabs */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 p-1 rounded-xl bg-[#090E1A] border border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-emerald-500/18 text-emerald-300 border border-emerald-400/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => switchMode('signup')}
            className={`py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-emerald-500/18 text-emerald-300 border border-emerald-400/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-fullname" className="block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) {
                      setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                    }
                  }}
                  placeholder="Aarav Sharma"
                  className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-[#090E1A] border text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                    fieldErrors.fullName
                      ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-400/40'
                      : 'border-white/10 focus:border-emerald-400 focus:ring-emerald-400/40'
                  }`}
                />
              </div>
              {fieldErrors.fullName && (
                <p className="text-xs text-rose-300">{fieldErrors.fullName}</p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="you@example.com"
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-[#090E1A] border text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                  fieldErrors.email
                    ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-400/40'
                    : 'border-white/10 focus:border-emerald-400 focus:ring-emerald-400/40'
                }`}
              />
            </div>
            {fieldErrors.email && <p className="text-xs text-rose-300">{fieldErrors.email}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-lg bg-[#090E1A] border text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                  fieldErrors.password
                    ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-400/40'
                    : 'border-white/10 focus:border-emerald-400 focus:ring-emerald-400/40'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="p-1 text-slate-400 hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-xs text-rose-300">{fieldErrors.password}</p>
            )}
          </div>

          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-medium text-slate-300"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                    }
                  }}
                  placeholder="Re-enter your password"
                  className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-[#090E1A] border text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 ${
                    fieldErrors.confirmPassword
                      ? 'border-rose-500/60 focus:border-rose-400 focus:ring-rose-400/40'
                      : 'border-white/10 focus:border-emerald-400 focus:ring-emerald-400/40'
                  }`}
                />
              </div>
              {fieldErrors.confirmPassword && (
                <p className="text-xs text-rose-300">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-500/12 border border-rose-500/35 text-xs text-rose-200 leading-relaxed"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || googleSubmitting}
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <span>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Login'
                  : 'Create Account'}
            </span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" aria-hidden="true" />
          <span className="text-[11px] uppercase tracking-wider text-slate-500">or</span>
          <div className="h-px flex-1 bg-white/10" aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={() => void handleGoogleAuth()}
          disabled={submitting || googleSubmitting}
          className="w-full py-2.5 px-4 rounded-lg bg-white/6 hover:bg-white/12 disabled:opacity-60 text-white border border-white/12 text-sm font-medium flex items-center justify-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.3-2.04 3.01l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.47 0-.72-.06-1.41-.18-2.07H12z"
            />
            <path
              fill="#34A853"
              d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64C4.57 19.73 8.02 22 12 22z"
            />
            <path
              fill="#4A90E2"
              d="M6.3 13.76a6.03 6.03 0 0 1 0-3.52V7.6H2.89a9.99 9.99 0 0 0 0 8.8l3.41-2.64z"
            />
            <path
              fill="#FBBC05"
              d="M12 6.04c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.05 2.98 14.74 2 12 2 8.02 2 4.57 4.27 2.89 7.6l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z"
            />
          </svg>
          <span>{googleSubmitting ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>
      </div>
    </div>
  );
}
