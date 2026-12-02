import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../utils/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`min-h-[40px] rounded-[10px] bg-[#222222] hover:bg-[#F6D928] text-white hover:text-[#090909] border border-[#333333] hover:border-[#F6D928] font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
          compact ? 'px-3 py-1.5' : 'px-4 py-2'
        }`}
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSModal(true)}
          className={`min-h-[40px] rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] text-white border border-[#333333] font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
            compact ? 'px-3 py-1.5' : 'px-4 py-2'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-[#F6D928]" aria-hidden="true" />
          <span>Install on iOS</span>
        </button>

        {showIOSModal && (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-[20px] bg-[#171717] border border-[#333333] p-6 flex flex-col gap-4 text-left animate-surface-enter">
              <div className="flex items-center justify-between gap-4">
                <h3 id="ios-install-title" className="text-lg font-bold text-white">
                  Install Fatafat Math
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSModal(false)}
                  aria-label="Close installation guide"
                  className="min-h-[36px] min-w-[36px] rounded-lg bg-[#222222] text-[#A1A1A1] hover:text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="flex flex-col gap-2.5 text-sm text-[#A1A1A1] list-decimal list-inside">
                <li>
                  Tap the <span className="text-white font-semibold">Share</span> icon in your Safari toolbar.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <span className="text-white font-semibold">Add to Home Screen</span>.
                </li>
                <li>
                  Launch <span className="text-[#F6D928] font-semibold">Fatafat Math</span> from your home screen for standalone full-screen play.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                className="min-h-[44px] w-full rounded-[12px] bg-[#F6D928] text-[#090909] font-bold text-sm"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 rounded-[12px] bg-[#222222] border border-[#F6D928] px-3.5 py-2 text-xs font-semibold text-white shadow-lg flex items-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F6D928] shrink-0" aria-hidden="true" />
      <span>Offline Mode · All 6,000 sets and local progress remain available</span>
    </div>
  );
}
