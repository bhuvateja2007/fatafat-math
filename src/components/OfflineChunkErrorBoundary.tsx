import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

interface Props {
  children: ReactNode;
  onReturnHome: () => void;
}

interface State {
  hasError: boolean;
}

/**
 * Guards secondary screens against any transient offline module fetch failure,
 * keeping gameplay and core navigation accessible without crashing the app.
 */
export class OfflineChunkErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully by fallback UI
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto app-page-container">
          <div className="bg-[#171717] border border-[#333333] rounded-[20px] app-surface-card flex flex-col items-start gap-4">
            <div className="w-11 h-11 rounded-[12px] bg-[#222222] border border-[#F6D928]/50 flex items-center justify-center">
              <WifiOff className="w-5 h-5 text-[#F6D928]" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-bold text-white">
                Screen Unavailable Offline
              </h2>
              <p className="text-sm text-[#A1A1A1] leading-relaxed">
                This secondary view was not cached before you went offline. All 300 math sets and active gameplay remain available offline.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onReturnHome();
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-xs"
              >
                Return to Dashboard
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#222222] border border-[#333333] text-white font-semibold text-xs inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
