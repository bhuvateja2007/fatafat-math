export type PerformanceTier = 'low' | 'mid' | 'high';

export interface DeviceCapabilityProfile {
  tier: PerformanceTier;
  hardwareConcurrency: number;
  deviceMemoryGb: number | null;
  saveData: boolean;
  prefersReducedMotion: boolean;
  isTouchPrimary: boolean;
}

interface NavigatorWithDeviceHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

/**
 * Determines the device performance tier using standard browser capability signals
 * and optional measured frame pacing rather than fragile user-agent sniffing.
 *
 * - 'low': Resource-constrained / older Android devices (e.g., OPPO A55 class:
 *   <= 4GB RAM or low core count, Data Saver active, or reduced motion preferred).
 *   Disables expensive GPU backdrop-filter blurs and heavy simultaneous transitions.
 * - 'mid': Standard modern smartphones and tablets. Preserves full design and smooth transitions.
 * - 'high': High-core/memory flagship mobile and desktop devices.
 */
export function detectDeviceCapabilityProfile(): DeviceCapabilityProfile {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      tier: 'mid',
      hardwareConcurrency: 4,
      deviceMemoryGb: 4,
      saveData: false,
      prefersReducedMotion: false,
      isTouchPrimary: false,
    };
  }

  const nav = navigator as NavigatorWithDeviceHints;
  const cores =
    typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0
      ? nav.hardwareConcurrency
      : 4;
  const memoryGb =
    typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0
      ? nav.deviceMemory
      : null;
  const saveData = Boolean(nav.connection?.saveData);
  const effectiveType = nav.connection?.effectiveType ?? '';
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchPrimary =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  // Allow deterministic QA testing override via ?perf=low|mid|high
  try {
    const paramTier = new URLSearchParams(window.location.search).get('perf');
    if (paramTier === 'low' || paramTier === 'mid' || paramTier === 'high') {
      return {
        tier: paramTier,
        hardwareConcurrency: cores,
        deviceMemoryGb: memoryGb,
        saveData,
        prefersReducedMotion,
        isTouchPrimary,
      };
    }
  } catch {
    // Ignore URL parsing errors
  }

  let tier: PerformanceTier = 'mid';

  if (
    prefersReducedMotion ||
    saveData ||
    effectiveType === '2g' ||
    effectiveType === 'slow-2g' ||
    cores <= 2 ||
    (memoryGb !== null && memoryGb <= 2) ||
    (memoryGb !== null && memoryGb <= 4 && cores <= 4) ||
    (isTouchPrimary && cores <= 4 && (memoryGb === null || memoryGb <= 4))
  ) {
    tier = 'low';
  } else if (cores >= 8 && (memoryGb === null || memoryGb >= 8)) {
    tier = 'high';
  }

  return {
    tier,
    hardwareConcurrency: cores,
    deviceMemoryGb: memoryGb,
    saveData,
    prefersReducedMotion,
    isTouchPrimary,
  };
}

/**
 * Passively measures initial requestAnimationFrame pacing over a short sample window.
 * If average frame delta exceeds 26ms (< ~38fps) on a constrained mobile GPU/CPU,
 * downgrades the active tier to 'low' to keep touch interactions and timers responsive.
 */
export function probeRuntimeFramePacing(
  onDowngradeToLow: () => void,
  sampleFrames = 18,
): () => void {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    return () => {};
  }

  let rafId = 0;
  let lastTime = performance.now();
  let recordedFrames = 0;
  let totalDeltaMs = 0;
  let cancelled = false;

  const step = (now: number) => {
    if (cancelled) return;
    const delta = now - lastTime;
    lastTime = now;

    // Ignore tab-switch spikes (> 200ms)
    if (delta > 0 && delta < 200) {
      totalDeltaMs += delta;
      recordedFrames += 1;
    }

    if (recordedFrames >= sampleFrames) {
      const avgFrameMs = totalDeltaMs / recordedFrames;
      if (avgFrameMs > 26) {
        onDowngradeToLow();
      }
      return;
    }

    rafId = requestAnimationFrame(step);
  };

  rafId = requestAnimationFrame(step);
  return () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
  };
}
