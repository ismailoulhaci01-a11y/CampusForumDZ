import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      let readable = 'An unexpected error occurred while loading this view.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) readable = String(parsed.error);
      } catch {
        if (this.state.message) readable = this.state.message;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-6 py-12">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <h1 className="text-xl font-semibold text-slate-900">Something went wrong</h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">{readable}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="mt-6 px-5 py-2.5 text-sm font-medium rounded-lg bg-brand-700 text-white hover:bg-brand-800 transition-colors cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
