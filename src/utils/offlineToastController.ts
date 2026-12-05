/**
 * Offline notification transition & auto-dismiss controller.
 * Ensures the offline toast:
 * - Shows for exactly 8,000 ms (8 seconds) on meaningful offline transitions.
 * - Automatically dismisses after 8,000 ms without leaving any DOM space behind.
 * - Does not re-trigger during normal navigation or duplicate offline events.
 * - Immediately dismisses when connectivity is restored, and re-arms for a future online -> offline transition.
 */

export const OFFLINE_TOAST_DURATION_MS = 8000;

export interface OfflineToastState {
  visible: boolean;
  wasOnline: boolean;
  hasNotifiedCurrentOfflinePeriod: boolean;
}

export interface OfflineTransitionDecision {
  nextState: OfflineToastState;
  action: 'show' | 'dismiss' | 'noop';
}

export function createInitialOfflineToastState(isInitiallyOnline: boolean): OfflineToastState {
  return {
    visible: !isInitiallyOnline,
    wasOnline: isInitiallyOnline,
    hasNotifiedCurrentOfflinePeriod: !isInitiallyOnline,
  };
}

/**
 * Pure state machine deciding whether an online/offline status update
 * represents a meaningful offline-state transition.
 */
export function evaluateOfflineTransition(
  prev: OfflineToastState,
  nextOnline: boolean,
): OfflineTransitionDecision {
  if (nextOnline) {
    return {
      nextState: {
        visible: false,
        wasOnline: true,
        hasNotifiedCurrentOfflinePeriod: false,
      },
      action: prev.visible ? 'dismiss' : 'noop',
    };
  }

  // Transitioned online -> offline OR first offline notification for this offline period
  if (prev.wasOnline || !prev.hasNotifiedCurrentOfflinePeriod) {
    return {
      nextState: {
        visible: true,
        wasOnline: false,
        hasNotifiedCurrentOfflinePeriod: true,
      },
      action: 'show',
    };
  }

  // Already offline and already notified in this offline period -> do not repeat
  return {
    nextState: prev,
    action: 'noop',
  };
}

export function dismissOfflineToastState(prev: OfflineToastState): OfflineToastState {
  return {
    ...prev,
    visible: false,
  };
}

export interface OfflineToastControllerOptions {
  initialOnline: boolean;
  durationMs?: number;
  onChange: (visible: boolean) => void;
  setTimer?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimer?: (handle: ReturnType<typeof setTimeout>) => void;
}

/**
 * Framework-agnostic controller managing the exact 8-second auto-dismiss timer.
 */
export class OfflineToastController {
  private state: OfflineToastState;
  private readonly durationMs: number;
  private readonly onChange: (visible: boolean) => void;
  private readonly setTimer: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  private readonly clearTimer: (handle: ReturnType<typeof setTimeout>) => void;
  private timeoutHandle: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;

  constructor(options: OfflineToastControllerOptions) {
    this.durationMs = options.durationMs ?? OFFLINE_TOAST_DURATION_MS;
    this.onChange = options.onChange;
    this.setTimer = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = options.clearTimer ?? ((h) => clearTimeout(h));
    this.state = createInitialOfflineToastState(options.initialOnline);

    if (this.state.visible) {
      this.scheduleAutoDismiss();
    }
  }

  public isVisible(): boolean {
    return this.state.visible;
  }

  public getState(): OfflineToastState {
    return { ...this.state };
  }

  public handleConnectivityChange(nextOnline: boolean): void {
    if (this.disposed) return;
    const { nextState, action } = evaluateOfflineTransition(this.state, nextOnline);
    this.state = nextState;

    if (action === 'show') {
      this.onChange(true);
      this.scheduleAutoDismiss();
    } else if (action === 'dismiss') {
      this.clearPendingTimer();
      this.onChange(false);
    }
  }

  public dismiss(): void {
    if (this.disposed) return;
    this.clearPendingTimer();
    if (!this.state.visible) return;
    this.state = dismissOfflineToastState(this.state);
    this.onChange(false);
  }

  public dispose(): void {
    this.disposed = true;
    this.clearPendingTimer();
  }

  private scheduleAutoDismiss(): void {
    this.clearPendingTimer();
    this.timeoutHandle = this.setTimer(() => {
      this.timeoutHandle = null;
      if (this.disposed || !this.state.visible) return;
      this.state = dismissOfflineToastState(this.state);
      this.onChange(false);
    }, this.durationMs);
  }

  private clearPendingTimer(): void {
    if (this.timeoutHandle !== null) {
      this.clearTimer(this.timeoutHandle);
      this.timeoutHandle = null;
    }
  }
}
