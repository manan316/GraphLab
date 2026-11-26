/**
 * Lightweight sound effects synthesised with the Web Audio API — no audio
 * files to download. Sounds are muted by default and the game never relies
 * on audio to communicate anything important.
 */
export type SoundName = 'tap' | 'connect' | 'remove' | 'correct' | 'wrong' | 'star' | 'complete' | 'achievement' | 'step' | 'unlock';

class SoundEngine {
  private ctx: AudioContext | null = null;
  enabled = false;
  volume = 0.6;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        this.ctx = new Ctor();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** One soft note with a quick attack and gentle fade. */
  private note(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.18) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(gain * this.volume, t + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  play(name: SoundName) {
    if (!this.enabled) return;
    switch (name) {
      case 'tap':
        this.note(660, 0, 0.07, 'triangle', 0.12);
        break;
      case 'connect':
        this.note(523, 0, 0.08, 'triangle');
        this.note(784, 0.06, 0.12, 'triangle');
        break;
      case 'remove':
        this.note(392, 0, 0.1, 'triangle', 0.12);
        break;
      case 'step':
        this.note(587, 0, 0.09, 'sine');
        break;
      case 'correct':
        [523, 659, 784].forEach((f, i) => this.note(f, i * 0.08, 0.22, 'triangle'));
        break;
      case 'wrong':
        // gentle "hmm", never harsh
        this.note(330, 0, 0.16, 'sine', 0.14);
        this.note(294, 0.12, 0.2, 'sine', 0.12);
        break;
      case 'star':
        this.note(1175, 0, 0.12, 'sine', 0.14);
        this.note(1568, 0.05, 0.18, 'sine', 0.1);
        break;
      case 'complete':
        [523, 659, 784, 1047].forEach((f, i) => this.note(f, i * 0.11, 0.3, 'triangle', 0.16));
        break;
      case 'achievement':
        [784, 988, 1175, 1568].forEach((f, i) => this.note(f, i * 0.09, 0.28, 'sine', 0.14));
        break;
      case 'unlock':
        [392, 523, 784].forEach((f, i) => this.note(f, i * 0.1, 0.3, 'square', 0.06));
        break;
    }
  }
}

export const sound = new SoundEngine();
