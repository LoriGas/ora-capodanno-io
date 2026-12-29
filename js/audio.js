// Web Audio API synthesizer for playful party sound effects
// Hardened for iOS Safari / iPhone (silent-switch playback session, touchstart unlock, interrupted-state recovery)
class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this._unlocked = false;
    this._htmlAudioUnlocked = false;
    this._bindGlobalUnlock();
  }

  _bindGlobalUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => this.unlock();
    ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, unlock, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.ctx && this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  unlock() {
    // iOS 16.4+/17+ Safari: switch audio session to 'playback' so game audio plays even with iPhone silent switch on!
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch {}

    // Fallback for older iOS Safari: unlock media channel with a tiny silent WAV data URI
    if (!this._htmlAudioUnlocked) {
      this._htmlAudioUnlocked = true;
      try {
        const a = document.createElement('audio');
        a.setAttribute('playsinline', '');
        a.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        const p = a.play();
        if (p && p.catch) p.catch(() => { this._htmlAudioUnlocked = false; });
      } catch {
        this._htmlAudioUnlocked = false;
      }
    }

    this.init();
    if (!this.ctx) return;

    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }

    // Play a 1-sample silent buffer synchronously inside the user gesture to wake iOS WebAudio hardware
    if (!this._unlocked) {
      try {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
        this._unlocked = true;
      } catch {}
    }
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        // Master gain + limiter so sound effects are crisp and audible on iPhone speakers
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.ratio.value = 6;
        this.master = this.ctx.createGain();
        this.master.gain.value = 1.75;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      this.click();
    }
    return this.enabled;
  }

  vibrate(pattern = 25) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch {}
    }
  }

  tone(freq, duration = 0.12, type = 'sine', volume = 0.16, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const schedule = () => {
      if (!this.ctx || !this.enabled) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.025, duration));

        osc.connect(gain);
        gain.connect(this.master || this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.03);
      } catch {}
    };

    if (this.ctx.state !== 'running') {
      this.ctx.resume().then(schedule).catch(() => {});
    } else {
      schedule();
    }
  }

  click() {
    this.tone(540, 0.06, 'triangle', 0.14);
  }

  diceTick() {
    this.tone(320 + Math.random() * 260, 0.05, 'square', 0.1);
  }

  step() {
    this.tone(440, 0.07, 'sine', 0.15);
    this.tone(620, 0.06, 'sine', 0.12, 0.04);
  }

  coin() {
    this.tone(987.77, 0.08, 'square', 0.12, 0);
    this.tone(1318.5, 0.18, 'square', 0.12, 0.07);
  }

  bad() {
    this.tone(240, 0.15, 'sawtooth', 0.14, 0);
    this.tone(175, 0.25, 'sawtooth', 0.14, 0.13);
  }

  star() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => this.tone(n, 0.18, 'triangle', 0.18, i * 0.08));
  }

  fanfare() {
    const seq = [
      [523.25, 0.12, 0],
      [659.25, 0.12, 0.12],
      [783.99, 0.12, 0.24],
      [1046.5, 0.35, 0.36]
    ];
    seq.forEach(([f, d, t]) => this.tone(f, d, 'triangle', 0.18, t));
  }

  simon(index) {
    const freqs = [329.63, 440, 554.37, 659.25];
    this.tone(freqs[index % 4], 0.22, 'sine', 0.18);
  }

  dash() {
    this.tone(360, 0.08, 'triangle', 0.16, 0);
    this.tone(680, 0.1, 'sine', 0.14, 0.03);
  }

  boom() {
    this.tone(110, 0.28, 'sawtooth', 0.2, 0);
    this.tone(68, 0.35, 'square', 0.18, 0.05);
  }

  horn() {
    this.tone(523.25, 0.12, 'sawtooth', 0.16, 0);
    this.tone(783.99, 0.28, 'sawtooth', 0.18, 0.09);
  }
}

export const sfx = new SoundFX();
