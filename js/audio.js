// Web Audio API synthesizer for playful party sound effects (no external audio assets needed)
class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  vibrate(pattern = 25) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch {}
    }
  }

  tone(freq, duration = 0.12, type = 'sine', volume = 0.14, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(520, 0.06, 'triangle', 0.1);
  }

  diceTick() {
    this.tone(300 + Math.random() * 260, 0.05, 'square', 0.07);
  }

  step() {
    this.tone(440, 0.07, 'sine', 0.12);
    this.tone(620, 0.06, 'sine', 0.09, 0.04);
  }

  coin() {
    this.tone(987.77, 0.08, 'square', 0.09, 0);
    this.tone(1318.5, 0.18, 'square', 0.09, 0.07);
  }

  bad() {
    this.tone(240, 0.15, 'sawtooth', 0.1, 0);
    this.tone(175, 0.25, 'sawtooth', 0.1, 0.13);
  }

  star() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => this.tone(n, 0.18, 'triangle', 0.15, i * 0.08));
  }

  fanfare() {
    const seq = [
      [523.25, 0.12, 0],
      [659.25, 0.12, 0.12],
      [783.99, 0.12, 0.24],
      [1046.5, 0.35, 0.36]
    ];
    seq.forEach(([f, d, t]) => this.tone(f, d, 'triangle', 0.15, t));
  }

  simon(index) {
    const freqs = [329.63, 440, 554.37, 659.25];
    this.tone(freqs[index % 4], 0.22, 'sine', 0.16);
  }

  dash() {
    this.tone(360, 0.08, 'triangle', 0.12, 0);
    this.tone(680, 0.1, 'sine', 0.1, 0.03);
  }

  boom() {
    this.tone(110, 0.28, 'sawtooth', 0.16, 0);
    this.tone(68, 0.35, 'square', 0.14, 0.05);
  }

  horn() {
    this.tone(523.25, 0.12, 'sawtooth', 0.12, 0);
    this.tone(783.99, 0.28, 'sawtooth', 0.14, 0.09);
  }
}

export const sfx = new SoundFX();
