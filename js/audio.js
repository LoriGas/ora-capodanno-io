// Web Audio API synthesizer for playful party SFX + Mario Party-style background music
// Hardened for iOS Safari / iPhone (silent-switch playback session, touchstart unlock, interrupted-state recovery)

const MUSIC_THEMES = {
  // Cheerful Mario Party-style lobby / menu groove (C major, 122 BPM)
  lobby: {
    bpm: 122,
    leadType: 'triangle',
    bassType: 'sine',
    lead: [
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
      440.0, 0, 523.25, 659.25, 587.33, 0, 0, 0,
      523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
      587.33, 659.25, 587.33, 493.88, 523.25, 0, 0, 0
    ],
    bass: [
      130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
      174.61, 0, 220.0, 0, 196.0, 0, 146.83, 0,
      130.81, 0, 196.0, 0, 174.61, 0, 220.0, 0,
      196.0, 0, 146.83, 0, 130.81, 0, 196.0, 0
    ]
  },
  // Bouncy sunny board theme (F major, 118 BPM)
  board: {
    bpm: 118,
    leadType: 'triangle',
    bassType: 'triangle',
    lead: [
      349.23, 440.0, 523.25, 0, 587.33, 523.25, 440.0, 0,
      466.16, 0, 587.33, 523.25, 440.0, 0, 392.0, 0,
      349.23, 440.0, 523.25, 698.46, 659.25, 0, 587.33, 523.25,
      587.33, 523.25, 466.16, 440.0, 392.0, 0, 0, 0
    ],
    bass: [
      174.61, 0, 130.81, 0, 174.61, 0, 130.81, 0,
      116.54, 0, 174.61, 0, 130.81, 0, 196.0, 0,
      174.61, 0, 130.81, 0, 116.54, 0, 174.61, 0,
      130.81, 0, 196.0, 0, 174.61, 0, 130.81, 0
    ]
  },
  // Final 2 turns FEVER board theme (138 BPM!)
  board_fever: {
    bpm: 138,
    leadType: 'square',
    bassType: 'triangle',
    lead: [
      523.25, 659.25, 783.99, 0, 880.0, 783.99, 659.25, 587.33,
      659.25, 0, 783.99, 880.0, 1046.5, 0, 783.99, 0,
      698.46, 880.0, 783.99, 659.25, 587.33, 659.25, 783.99, 0,
      880.0, 783.99, 659.25, 587.33, 523.25, 0, 783.99, 0
    ],
    bass: [
      130.81, 130.81, 196.0, 0, 174.61, 174.61, 220.0, 0,
      146.83, 146.83, 196.0, 0, 130.81, 0, 196.0, 0,
      174.61, 174.61, 130.81, 0, 196.0, 196.0, 146.83, 0,
      174.61, 0, 196.0, 0, 130.81, 196.0, 130.81, 0
    ]
  },
  // High-energy 3D PvP minigame theme (146 BPM!)
  minigame: {
    bpm: 146,
    leadType: 'square',
    bassType: 'sawtooth',
    lead: [
      523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33,
      659.25, 783.99, 880.0, 0, 783.99, 659.25, 587.33, 0,
      587.33, 0, 659.25, 783.99, 880.0, 0, 987.77, 880.0,
      1046.5, 0, 987.77, 880.0, 783.99, 659.25, 587.33, 0
    ],
    bass: [
      130.81, 0, 130.81, 196.0, 130.81, 0, 196.0, 0,
      174.61, 0, 174.61, 220.0, 174.61, 0, 220.0, 0,
      146.83, 0, 146.83, 220.0, 196.0, 0, 146.83, 0,
      130.81, 0, 196.0, 0, 130.81, 196.0, 261.63, 0
    ]
  },
  // Festive victory podium march (128 BPM)
  podium: {
    bpm: 128,
    leadType: 'triangle',
    bassType: 'sine',
    lead: [
      523.25, 659.25, 783.99, 1046.5, 0, 783.99, 1046.5, 0,
      880.0, 783.99, 659.25, 587.33, 659.25, 0, 0, 0,
      698.46, 880.0, 1046.5, 987.77, 880.0, 783.99, 659.25, 0,
      783.99, 880.0, 987.77, 1046.5, 1046.5, 0, 0, 0
    ],
    bass: [
      130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
      174.61, 0, 130.81, 0, 196.0, 0, 130.81, 0,
      174.61, 0, 220.0, 0, 130.81, 0, 196.0, 0,
      196.0, 0, 146.83, 0, 130.81, 0, 130.81, 0
    ]
  }
};

class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.enabled = true;
    this._unlocked = false;
    this._htmlAudioUnlocked = false;
    this._currentTheme = null;
    this._musicTimer = null;
    this._musicStep = 0;
    this._bindGlobalUnlock();
  }

  _bindGlobalUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => this.unlock();
    ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, unlock, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this._stopMusicLoop();
      } else {
        if (this.ctx && this.ctx.state !== 'running') {
          this.ctx.resume().catch(() => {});
        }
        if (this.enabled && this._currentTheme) this._startMusicLoop();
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
      this.ctx.resume().then(() => {
        if (this.enabled && this._currentTheme && !this._musicTimer) this._startMusicLoop();
      }).catch(() => {});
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

    if (this.enabled && this._currentTheme && !this._musicTimer) {
      this._startMusicLoop();
    }
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.ratio.value = 6;
        this.master = this.ctx.createGain();
        this.master.gain.value = 1.75;
        this.master.connect(comp);

        // Separate gentler bus for background music so SFX always pop clearly above it
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.24;
        this.musicGain.connect(comp);

        comp.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMusic(themeName) {
    if (this._currentTheme === themeName) {
      if (this.enabled && !this._musicTimer && this.ctx && this.ctx.state === 'running') {
        this._startMusicLoop();
      }
      return;
    }
    this._currentTheme = themeName;
    this._musicStep = 0;
    this._stopMusicLoop();
    if (this.enabled && themeName && MUSIC_THEMES[themeName]) {
      this._startMusicLoop();
    }
  }

  _stopMusicLoop() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  _startMusicLoop() {
    this._stopMusicLoop();
    const theme = MUSIC_THEMES[this._currentTheme];
    if (!theme || !this.enabled || document.hidden) return;
    const stepMs = (60 / theme.bpm / 2) * 1000; // 8th-note steps

    this._musicTimer = setInterval(() => {
      if (!this.enabled || document.hidden || !this.ctx || this.ctx.state !== 'running') return;
      const t = MUSIC_THEMES[this._currentTheme];
      if (!t) return;
      const idx = this._musicStep % t.lead.length;
      this._musicStep++;

      const dur = Math.max(0.08, (stepMs / 1000) * 0.82);
      const leadFreq = t.lead[idx];
      const bassFreq = t.bass[idx];

      if (leadFreq > 0) this._musicNote(leadFreq, dur, t.leadType, 0.22);
      if (bassFreq > 0) this._musicNote(bassFreq, dur * 1.15, t.bassType, 0.26);
      // Soft rhythmic kick on downbeats (0, 4, 8, 12...)
      if (idx % 4 === 0) this._musicKick();
    }, stepMs);
  }

  _musicNote(freq, duration, type, volume) {
    if (!this.ctx || !this.musicGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(volume, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {}
  }

  _musicKick() {
    if (!this.ctx || !this.musicGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
      g.gain.setValueAtTime(0.26, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {}
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
      if (this._currentTheme) this._startMusicLoop();
      this.click();
    } else {
      this._stopMusicLoop();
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
