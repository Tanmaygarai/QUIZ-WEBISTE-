import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading application data.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Database access issue (${parsed.operationType || 'read'}): ${parsed.error}`;
        }
      } catch {
        if (this.state.message) friendly = this.state.message;
      }

      const isChunkError =
        friendly.includes('dynamically imported module') ||
        friendly.includes('Loading chunk') ||
        friendly.includes('Failed to fetch');

      if (isChunkError) {
        friendly = 'A newer version of this page was loaded. Please refresh to continue.';
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--light-bg)] p-6 text-[var(--light-text)] dark:bg-[var(--dark-bg)] dark:text-[var(--dark-text)]">
          <div className="w-full max-w-md rounded-2xl border border-[#E5484D]/30 bg-white p-6 text-center shadow-lg dark:border-[#E5484D]/40 dark:bg-[var(--dark-surface)]">
            <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-[#E5484D]" />
            <h1 className="font-display text-xl font-bold text-[var(--navy)] dark:text-white">LEARN WITH TG</h1>
            <p className="mt-2 text-sm text-[var(--light-muted)] dark:text-[var(--dark-muted)]">{friendly}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--yellow)] px-5 py-2.5 text-sm font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--yellow-hover)]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Refresh Page</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--hero-muted)] px-4 py-2.5 text-sm font-semibold text-[var(--navy)] transition-colors hover:bg-[#F8FAFC] dark:border-[var(--dark-line)] dark:text-white dark:hover:bg-[var(--dark-soft)]"
              >
                <span>Go Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
