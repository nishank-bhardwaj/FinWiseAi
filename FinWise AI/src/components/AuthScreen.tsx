import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { auth, googleProvider } from '../firebase';

export function AuthScreen() {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    soundEngine.playUiClick();
    setSigningIn(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      soundEngine.playSaveChime();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to complete Google sign-in. Please allow popups and try again.';
      setError(message);
      setSigningIn(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-[#090E1A]/65">
      <div className="w-full max-w-md rounded-xl bg-[#0D1424]/96 border border-white/12 p-7 shadow-2xl space-y-6">
        <div className="space-y-2">
          <div className="text-xs font-medium text-emerald-400">
            FinWise AI · 3D Financial Observatory
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
            Sign in to your financial workspace
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Simulate EMIs, recurring subscriptions, and 12-month cash flow in 3D with private cloud sync for your income profile and saved scenarios.
          </p>
        </div>

        <div className="space-y-3 pt-1">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full py-3 px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-950 text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
            {!signingIn && <ArrowRight className="w-4 h-4" />}
          </button>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 leading-relaxed">
              {error}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-white/10 flex items-start gap-2.5 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Your income baseline, expenses, and simulation snapshots are isolated to your verified Google account.
          </span>
        </div>
      </div>
    </div>
  );
}
