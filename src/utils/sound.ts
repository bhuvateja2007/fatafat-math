class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delaySec = 0,
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore audio failures when blocked by browser policy
    }
  }

  public tap() {
    this.playTone(520, 0.045, 'triangle', 0.04);
  }

  public correct(streak: number) {
    const base = streak >= 5 ? 660 : 587.33;
    this.playTone(base, 0.1, 'sine', 0.08, 0);
    this.playTone(base * 1.25, 0.14, 'sine', 0.08, 0.055);
  }

  public wrong() {
    this.playTone(210, 0.12, 'sawtooth', 0.05, 0);
    this.playTone(165, 0.18, 'sawtooth', 0.05, 0.07);
  }

  public tickUrgent() {
    this.playTone(880, 0.04, 'sine', 0.03);
  }

  public complete() {
    this.playTone(523.25, 0.12, 'sine', 0.08, 0);
    this.playTone(659.25, 0.12, 'sine', 0.08, 0.09);
    this.playTone(783.99, 0.18, 'sine', 0.09, 0.18);
    this.playTone(1046.5, 0.25, 'sine', 0.08, 0.28);
  }
}

export const soundEngine = new SoundEngine();
