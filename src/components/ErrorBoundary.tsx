import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('VEXTON ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070913] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0E1324] border border-slate-800 p-6 space-y-4">
            <h1 className="text-xl font-semibold text-white">VEXTON BUILDER</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-teal-400 text-white text-sm font-semibold hover:opacity-95 transition-opacity"
            >
              Перезагрузить интерфейс
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
