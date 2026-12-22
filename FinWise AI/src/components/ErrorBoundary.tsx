import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('FinWise ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#090E1A] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-[#0D1424] border border-white/12 p-6 space-y-4">
            <h1 className="font-display text-lg font-semibold text-white">
              Session Interrupted
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              FinWise AI encountered a data synchronization error. Your saved records remain intact in the cloud.
            </p>
            <div className="p-3 rounded-lg bg-[#090E1A] border border-white/8 text-[11px] font-mono-tabular text-rose-300 break-words max-h-28 overflow-y-auto">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 text-xs font-semibold rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
