import { useEffect, useRef, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import {
  OFFLINE_TOAST_DURATION_MS,
  OfflineToastController,
} from '../utils/offlineToastController';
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
        className={`min-h-[44px] rounded-[10px] bg-[#222222] hover:bg-[#F6D928] text-white hover:text-[#090909] border border-[#333333] hover:border-[#F6D928] font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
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
          className={`min-h-[44px] rounded-[10px] bg-[#222222] hover:bg-[#2C2C2E] text-white border border-[#333333] font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928] ${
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
                  className="min-h-[44px] min-w-[44px] rounded-lg bg-[#222222] text-[#A1A1A1] hover:text-white flex items-center justify-center"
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

/**
 * Temporary top-aligned offline toast notification.
 * - Mounted once at the application root so normal navigation never re-triggers it.
 * - Automatically dismisses after exactly 8,000 ms (8 seconds).
 * - Returns null when dismissed, leaving zero blank container or reserved space.
 * - Rendered in normal top document flow above headers/gameplay HUD so it never overlaps
 *   answer options, navigation controls, or timers.
 */
export function OfflineToast() {
  const isOnline = useOnlineStatus();
  const [visible, setVisible] = useState<boolean>(() => !isOnline);
  const controllerRef = useRef<OfflineToastController | null>(null);

  useEffect(() => {
    const controller = new OfflineToastController({
      initialOnline: isOnline,
      durationMs: OFFLINE_TOAST_DURATION_MS,
      onChange: (nextVisible) => setVisible(nextVisible),
    });
    controllerRef.current = controller;
    setVisible(controller.isVisible());

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
    // Initialize controller once on mount; subsequent updates flow through handleConnectivityChange
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.handleConnectivityChange(isOnline);
  }, [isOnline]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-toast"
      className="sticky top-0 z-50 w-full bg-[#090909] border-b border-[#222222] px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 flex justify-center animate-surface-enter"
    >
      <div className="max-w-xl w-full rounded-[12px] bg-[#222222] border border-[#F6D928] px-3.5 py-2 text-xs font-semibold text-white shadow-lg flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <WifiOff
            className="w-3.5 h-3.5 text-[#F6D928] shrink-0"
            aria-hidden="true"
          />
          <span className="leading-snug">
            Offline Mode · All 6,000 sets and local progress remain available
          </span>
        </div>
        <button
          type="button"
          onClick={() => controllerRef.current?.dismiss()}
          aria-label="Dismiss offline notification"
          className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[#333333] text-[#A1A1A1] hover:text-white flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#F6D928]"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// Keep alias export for backwards compatibility
export const OfflineBanner = OfflineToast;
