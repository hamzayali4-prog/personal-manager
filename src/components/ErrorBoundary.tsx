import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyMessage = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
      if (parsed.error) {
        friendlyMessage = `Access or database error (${parsed.operationType || 'operation'}): ${parsed.error}`;
      }
    } catch {
      // plain string error
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f8fb] dark:bg-[#060d1a] p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#0c172b] border border-slate-200 dark:border-[#1e3256] rounded-xl p-8 text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Something interrupted your session
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6 break-words">
            {friendlyMessage}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1D3A] dark:bg-[#E0B44A] text-white dark:text-[#060D1A] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reload Workspace
          </button>
        </div>
      </div>
    );
  }
}
