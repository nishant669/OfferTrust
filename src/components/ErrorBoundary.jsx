import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Crash-proof React ErrorBoundary wrapping the main VeriOffer workspace.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message ? String(error.message) : 'Unexpected rendering error'
    };
  }

  componentDidCatch() {
    // Error captured cleanly inside boundary state for recovery UI
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="m-6 rounded-2xl border border-rose-200 bg-white p-8 shadow-sm text-slate-900"
        >
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-rose-50 p-3 text-rose-700">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">
                Workspace Protection Triggered
              </h2>
              <p className="text-sm text-slate-600">
                VeriOffer caught an unexpected rendering issue ({this.state.errorMessage}) and
                prevented a full-page crash.
              </p>
              <button
                type="button"
                onClick={this.handleRecover}
                className="inline-flex items-center gap-2 rounded-lg bg-forest-900 px-4 py-2 text-sm font-medium text-white hover:bg-forest-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Recover & Reset Demo Workspace
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
