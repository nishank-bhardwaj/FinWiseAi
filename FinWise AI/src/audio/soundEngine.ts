export type HoverTone = 'healthy' | 'caution' | 'deficit' | 'neutral';

const MUTE_STORAGE_KEY = 'finwise_audio_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private lastHoverAt = 0;
  private lastSliderAt = 0;

  constructor() {
    let initialMuted = false;
    try {
      initialMuted = localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
    } catch {
      initialMuted = false;
    }
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
    if (!next) {
      this.playUiClick();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private triggerTone(params: {
    freqStart: number;
    freqEnd?: number;
    duration: number;
    gainPeak: number;
    type?: OscillatorType;
    delay?: number;
  }): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime + (params.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = params.type ?? 'sine';
    osc.frequency.setValueAtTime(params.freqStart, now);
    if (params.freqEnd && params.freqEnd !== params.freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, params.freqEnd),
        now + params.duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(params.gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + params.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + params.duration + 0.01);
  }

  public playHover(tone: HoverTone = 'neutral'): void {
    const now = performance.now();
    if (now - this.lastHoverAt < 65) return;
    this.lastHoverAt = now;

    const freqMap: Record<HoverTone, [number, number]> = {
      healthy: [540, 660],
      caution: [440, 480],
      deficit: [330, 290],
      neutral: [480, 540],
    };
    const [start, end] = freqMap[tone];

    this.triggerTone({
      freqStart: start,
      freqEnd: end,
      duration: 0.045,
      gainPeak: 0.028,
      type: 'sine',
    });
  }

  public playSelect3D(kind: string): void {
    const base =
      kind === 'core'
        ? 523.25
        : kind === 'purchase'
          ? 587.33
          : kind === 'subscriptions'
            ? 493.88
            : kind === 'goal'
              ? 659.25
              : 554.37;

    this.triggerTone({
      freqStart: base,
      duration: 0.08,
      gainPeak: 0.05,
      type: 'triangle',
    });
    this.triggerTone({
      freqStart: base * 1.5,
      duration: 0.11,
      gainPeak: 0.035,
      type: 'sine',
      delay: 0.035,
    });
  }

  public playUiClick(): void {
    this.triggerTone({
      freqStart: 340,
      freqEnd: 190,
      duration: 0.032,
      gainPeak: 0.042,
      type: 'triangle',
    });
  }

  public playSliderStep(): void {
    const now = performance.now();
    if (now - this.lastSliderAt < 45) return;
    this.lastSliderAt = now;

    this.triggerTone({
      freqStart: 700,
      freqEnd: 620,
      duration: 0.018,
      gainPeak: 0.016,
      type: 'sine',
    });
  }

  public playSaveChime(): void {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      this.triggerTone({
        freqStart: freq,
        duration: 0.14,
        gainPeak: 0.04,
        type: 'sine',
        delay: idx * 0.055,
      });
    });
  }
}

export const soundEngine = new SoundEngine();
