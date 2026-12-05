/**
 * Monotonic, pause/resume-safe question countdown timer.
 * Guarantees:
 * - Uses monotonic clock timestamps (performance.now()) rather than assuming fixed interval cadence.
 * - Pausing freezes exact remainingMs and cancels the scheduled frame immediately.
 * - Resuming continues from the exact preserved remainingMs without consuming background time.
 * - Generation token + single handle tracking prevents duplicate loops or stale callbacks.
 * - Calling stop() immediately prevents any future tick or expiration callback.
 */

export type TimerStatus = 'idle' | 'running' | 'paused' | 'stopped';

export interface MonotonicQuestionTimerOptions {
  durationMs: number;
  initialRemainingMs?: number;
  now?: () => number;
  scheduleFrame?: (cb: () => void) => number;
  cancelFrame?: (id: number) => void;
  onTick: (remainingMs: number, elapsedMs: number) => void;
  onExpire: () => void;
}

export class MonotonicQuestionTimer {
  private readonly durationMs: number;
  private readonly now: () => number;
  private readonly scheduleFrame: (cb: () => void) => number;
  private readonly cancelFrame: (id: number) => void;
  private readonly onTick: (remainingMs: number, elapsedMs: number) => void;
  private readonly onExpire: () => void;

  private remainingMs: number;
  private startedAtMs: number | null = null;
  private status: TimerStatus = 'idle';
  private generation = 0;
  private frameHandle: number | null = null;

  constructor(options: MonotonicQuestionTimerOptions) {
    this.durationMs = Math.max(0, options.durationMs);
    this.remainingMs = clampMs(
      options.initialRemainingMs ?? this.durationMs,
      0,
      this.durationMs,
    );
    this.now = options.now ?? (() => performance.now());
    this.scheduleFrame =
      options.scheduleFrame ??
      ((cb) =>
        typeof requestAnimationFrame === 'function'
          ? requestAnimationFrame(() => cb())
          : (setTimeout(cb, 16) as unknown as number));
    this.cancelFrame =
      options.cancelFrame ??
      ((id) => {
        if (typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(id);
        } else {
          clearTimeout(id as unknown as ReturnType<typeof setTimeout>);
        }
      });
    this.onTick = options.onTick;
    this.onExpire = options.onExpire;
  }

  public getStatus(): TimerStatus {
    return this.status;
  }

  public getDurationMs(): number {
    return this.durationMs;
  }

  public getRemainingMs(): number {
    if (this.status === 'running' && this.startedAtMs !== null) {
      const delta = Math.max(0, this.now() - this.startedAtMs);
      return Math.max(0, this.remainingMs - delta);
    }
    return this.remainingMs;
  }

  public getElapsedMs(): number {
    return Math.max(0, Math.min(this.durationMs, this.durationMs - this.getRemainingMs()));
  }

  /**
   * Starts (or restarts) the timer from the given remaining milliseconds.
   * Always cancels any existing loop first so duplicate loops cannot run.
   */
  public start(overrideRemainingMs?: number): void {
    this.cancelScheduledFrame();
    this.generation += 1;

    if (overrideRemainingMs !== undefined) {
      this.remainingMs = clampMs(overrideRemainingMs, 0, this.durationMs);
    }

    if (this.remainingMs <= 0) {
      this.remainingMs = 0;
      this.startedAtMs = null;
      this.status = 'stopped';
      this.onTick(0, this.durationMs);
      this.onExpire();
      return;
    }

    this.startedAtMs = this.now();
    this.status = 'running';
    this.onTick(this.remainingMs, this.durationMs - this.remainingMs);
    this.scheduleNextTick(this.generation);
  }

  /**
   * Pauses the timer and preserves the exact remaining milliseconds.
   * Returns the preserved remainingMs.
   */
  public pause(): number {
    if (this.status !== 'running') {
      return this.remainingMs;
    }
    const nowMs = this.now();
    const delta = this.startedAtMs !== null ? Math.max(0, nowMs - this.startedAtMs) : 0;
    this.remainingMs = Math.max(0, this.remainingMs - delta);
    this.startedAtMs = null;
    this.status = 'paused';
    this.generation += 1;
    this.cancelScheduledFrame();
    this.onTick(this.remainingMs, this.durationMs - this.remainingMs);
    return this.remainingMs;
  }

  /**
   * Resumes a paused timer from its exact preserved remainingMs.
   * Safe to call multiple times: never creates duplicate loops.
   */
  public resume(): void {
    if (this.status !== 'paused') {
      return;
    }
    this.cancelScheduledFrame();
    this.generation += 1;

    if (this.remainingMs <= 0) {
      this.remainingMs = 0;
      this.startedAtMs = null;
      this.status = 'stopped';
      this.onTick(0, this.durationMs);
      this.onExpire();
      return;
    }

    this.startedAtMs = this.now();
    this.status = 'running';
    this.onTick(this.remainingMs, this.durationMs - this.remainingMs);
    this.scheduleNextTick(this.generation);
  }

  /**
   * Permanently stops the current countdown (called on answer, skip, set finish, or unmount).
   * Prevents any pending frame callback from executing.
   */
  public stop(): number {
    const finalRemaining = this.getRemainingMs();
    this.remainingMs = finalRemaining;
    this.startedAtMs = null;
    this.status = 'stopped';
    this.generation += 1;
    this.cancelScheduledFrame();
    return finalRemaining;
  }

  private scheduleNextTick(expectedGen: number): void {
    this.cancelScheduledFrame();
    this.frameHandle = this.scheduleFrame(() => {
      this.frameHandle = null;
      // Discard stale callbacks from previous generations or paused/stopped states
      if (expectedGen !== this.generation || this.status !== 'running') {
        return;
      }

      const currentRemaining = this.getRemainingMs();
      const currentElapsed = this.durationMs - currentRemaining;
      this.onTick(currentRemaining, currentElapsed);

      // Re-check generation in case onTick called pause() or stop()
      if (expectedGen !== this.generation || this.status !== 'running') {
        return;
      }

      if (currentRemaining <= 0) {
        this.remainingMs = 0;
        this.startedAtMs = null;
        this.status = 'stopped';
        this.generation += 1;
        this.onExpire();
        return;
      }

      this.scheduleNextTick(expectedGen);
    });
  }

  private cancelScheduledFrame(): void {
    if (this.frameHandle !== null) {
      this.cancelFrame(this.frameHandle);
      this.frameHandle = null;
    }
  }
}

function clampMs(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return max;
  return Math.max(min, Math.min(max, value));
}
