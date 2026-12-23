/**
 * Procedural Web Audio synthesizer & adaptive ambient bed for Magnet Mayhem: The Shattered Heart.
 * Unlocks automatically on first user gesture. Supports independent SFX & Ambience toggles.
 */

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

const ACT_CHORDS = {
  valley: [146.83, 220.0, 293.66, 369.99],   // Warm Dmaj7 floating valley
  ruins: [130.81, 196.0, 261.63, 311.13],    // Ancient Cm magnetic ruins
  storm: [110.0, 164.81, 220.0, 261.63],     // Moody Am electric storm
  chamber: [123.47, 185.0, 246.94, 293.66],  // Monumental Bm shattered heart temple
};

export class SoundEngine {
  constructor(settings = {}) {
    this.ctx = null;
    this.muted = Boolean(settings.muted);
    this.musicMuted = Boolean(settings.musicMuted);
    this.bgMuted = false;
    this.master = null;
    this.ambientGain = null;
    this.ambientOscs = [];
    this.ambientKey = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.34;
        this.master.connect(this.ctx.destination);

        this.ambientGain = this.ctx.createGain();
        this.ambientGain.gain.value = this.muted || this.musicMuted ? 0 : 0.14;
        this.ambientGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ambientKey && this.ambientOscs.length === 0) {
        this.setAmbience(this.ambientKey);
      }
    } catch {
      // Ignore restricted environments
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.master) {
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.34, now, 0.03);
      }
      if (this.ambientGain) {
        this.ambientGain.gain.cancelScheduledValues(now);
        this.ambientGain.gain.setTargetAtTime(this.muted || this.musicMuted ? 0 : 0.14, now, 0.08);
      }
    }
  }

  setMusicMuted(musicMuted) {
    this.musicMuted = Boolean(musicMuted);
    if (this.ctx && this.ambientGain) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setTargetAtTime(this.muted || this.bgMuted || this.musicMuted ? 0 : 0.14, now, 0.08);
    }
  }

  setBackgroundMuted(bgMuted) {
    this.bgMuted = Boolean(bgMuted);
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.master) {
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.muted || this.bgMuted ? 0 : 0.34, now, 0.02);
      }
      if (this.ambientGain) {
        this.ambientGain.gain.cancelScheduledValues(now);
        this.ambientGain.gain.setTargetAtTime(this.muted || this.bgMuted || this.musicMuted ? 0 : 0.14, now, 0.04);
      }
      if (this.bgMuted && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      } else if (!this.bgMuted && !this.muted && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore restricted AudioContext state transitions
    }
  }

  setAmbience(key) {
    if (this.ambientKey === key && this.ambientOscs.length > 0) return;
    this.ambientKey = key;
    if (!this.ctx || !this.ambientGain) return;
    const freqs = ACT_CHORDS[key] || ACT_CHORDS.valley;

    // Fade out old oscillators & LFOs gracefully without leaking nodes
    const old = this.ambientOscs;
    this.ambientOscs = [];
    const now = this.ctx.currentTime;
    for (const node of old) {
      try {
        node.g.gain.cancelScheduledValues(now);
        node.g.gain.setTargetAtTime(0.0001, now, 0.18);
        node.osc.stop(now + 0.8);
        if (node.lfo) node.lfo.stop(now + 0.8);
      } catch {
        // Ignore already stopped
      }
    }

    freqs.forEach((f, idx) => {
      try {
        const osc = this.ctx.createOscillator();
        const lfo = this.ctx.createOscillator();
        const lfoG = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();

        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.value = f;

        lfo.type = 'sine';
        lfo.frequency.value = 0.09 + idx * 0.035;
        lfoG.gain.value = idx === 0 ? 0.5 : 1.4;
        lfo.connect(lfoG);
        lfoG.connect(osc.frequency);

        filter.type = 'lowpass';
        filter.frequency.value = key === 'storm' ? 420 : key === 'chamber' ? 560 : 680;

        g.gain.setValueAtTime(0.0001, now);
        g.gain.setTargetAtTime(idx === 0 ? 0.24 : 0.12, now, 0.55);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.ambientGain);
        osc.start(now);
        lfo.start(now);
        this.ambientOscs.push({ osc, lfo, g });
      } catch {
        // Skip unsupported nodes
      }
    });
  }

  _tone({ type = 'sine', startFreq, endFreq, duration = 0.14, gain = 0.22, delay = 0 }) {
    if (this.muted || this.bgMuted || !this.ctx || !this.master) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      if (endFreq && endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), now + duration);
      }
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gain, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(env);
      env.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Skip
    }
  }

  _noise({ duration = 0.14, gain = 0.18, filterFreq = 900, q = 1.2, delay = 0 }) {
    if (this.muted || this.bgMuted || !this.ctx || !this.master) return;
    try {
      const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = q;

      const now = this.ctx.currentTime + delay;
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(gain, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.master);
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch {
      // Skip
    }
  }

  playFlip(isPull) {
    if (isPull) {
      this._tone({ type: 'triangle', startFreq: 195, endFreq: 440, duration: 0.12, gain: 0.22 });
      this._tone({ type: 'sine', startFreq: 390, endFreq: 690, duration: 0.1, gain: 0.11, delay: 0.02 });
    } else {
      this._tone({ type: 'triangle', startFreq: 470, endFreq: 145, duration: 0.14, gain: 0.26 });
      this._tone({ type: 'square', startFreq: 240, endFreq: 95, duration: 0.08, gain: 0.07 });
    }
  }

  playPulse(isPull) {
    if (isPull) {
      this._tone({ type: 'sine', startFreq: 220, endFreq: 620, duration: 0.19, gain: 0.24 });
      this._noise({ duration: 0.12, gain: 0.12, filterFreq: 1200, q: 2.2 });
    } else {
      this._tone({ type: 'triangle', startFreq: 540, endFreq: 110, duration: 0.22, gain: 0.3 });
      this._noise({ duration: 0.15, gain: 0.2, filterFreq: 750, q: 1.4 });
    }
  }

  playJump() {
    this._tone({ type: 'sine', startFreq: 260, endFreq: 520, duration: 0.11, gain: 0.16 });
  }

  playBouncePad() {
    this._tone({ type: 'triangle', startFreq: 180, endFreq: 690, duration: 0.22, gain: 0.25 });
    this._tone({ type: 'sine', startFreq: 360, endFreq: 920, duration: 0.18, gain: 0.14, delay: 0.03 });
  }

  playLand(strength = 0.5) {
    this._noise({ duration: 0.07, gain: 0.08 * Math.min(1.4, strength), filterFreq: 320, q: 1.1 });
  }

  playCollect(combo = 1, isShard = false) {
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, combo - 1));
    const base = PENTATONIC_HZ[idx];
    this._tone({ type: 'sine', startFreq: base, endFreq: base * 1.12, duration: 0.15, gain: 0.22 });
    this._tone({ type: 'triangle', startFreq: base * 1.5, endFreq: base * 1.62, duration: 0.14, gain: 0.1, delay: 0.03 });
    if (isShard) {
      this._tone({ type: 'sine', startFreq: base * 2, endFreq: base * 2.25, duration: 0.28, gain: 0.16, delay: 0.05 });
    }
  }

  playSecret() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._tone({ type: 'sine', startFreq: f, endFreq: f * 1.02, duration: 0.26, gain: 0.18, delay: i * 0.07 });
    });
  }

  playSwitch() {
    this._tone({ type: 'triangle', startFreq: 392, endFreq: 587.33, duration: 0.14, gain: 0.22 });
    this._tone({ type: 'sine', startFreq: 587.33, endFreq: 783.99, duration: 0.22, gain: 0.16, delay: 0.08 });
  }

  playCheckpoint() {
    this._tone({ type: 'sine', startFreq: 523.25, endFreq: 523.25, duration: 0.22, gain: 0.18 });
    this._tone({ type: 'sine', startFreq: 659.25, endFreq: 659.25, duration: 0.24, gain: 0.16, delay: 0.09 });
    this._tone({ type: 'sine', startFreq: 783.99, endFreq: 783.99, duration: 0.36, gain: 0.18, delay: 0.18 });
  }

  playParry() {
    this._tone({ type: 'triangle', startFreq: 660, endFreq: 1080, duration: 0.14, gain: 0.2 });
    this._noise({ duration: 0.09, gain: 0.14, filterFreq: 1950, q: 2.6 });
  }

  playHit() {
    this._noise({ duration: 0.22, gain: 0.34, filterFreq: 360, q: 0.9 });
    this._tone({ type: 'sawtooth', startFreq: 175, endFreq: 56, duration: 0.24, gain: 0.2 });
  }

  playEnemyDefeat() {
    this._tone({ type: 'triangle', startFreq: 320, endFreq: 95, duration: 0.16, gain: 0.2 });
    this._noise({ duration: 0.12, gain: 0.16, filterFreq: 850, q: 1.5 });
  }

  playThunder() {
    this._noise({ duration: 0.65, gain: 0.24, filterFreq: 210, q: 0.6 });
    this._tone({ type: 'sawtooth', startFreq: 85, endFreq: 36, duration: 0.45, gain: 0.14 });
  }

  playBossSlam() {
    this._noise({ duration: 0.34, gain: 0.32, filterFreq: 190, q: 0.8 });
    this._tone({ type: 'sawtooth', startFreq: 130, endFreq: 40, duration: 0.36, gain: 0.25 });
  }

  playBossPhase() {
    this._tone({ type: 'sawtooth', startFreq: 146, endFreq: 293, duration: 0.4, gain: 0.2 });
    this._tone({ type: 'triangle', startFreq: 220, endFreq: 440, duration: 0.5, gain: 0.18, delay: 0.1 });
    this._noise({ duration: 0.35, gain: 0.2, filterFreq: 480, q: 1.2, delay: 0.08 });
  }

  playActClear() {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this._tone({ type: 'triangle', startFreq: f, endFreq: f, duration: 0.34, gain: 0.2, delay: i * 0.1 });
    });
  }

  playVictory() {
    [392, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
      this._tone({ type: 'triangle', startFreq: f, endFreq: f * 1.01, duration: 0.55, gain: 0.22, delay: i * 0.11 });
    });
  }

  playStart() {
    this._tone({ type: 'triangle', startFreq: 330, endFreq: 440, duration: 0.11, gain: 0.16 });
    this._tone({ type: 'triangle', startFreq: 440, endFreq: 659.25, duration: 0.18, gain: 0.18, delay: 0.07 });
  }

  playGameOver() {
    this._tone({ type: 'triangle', startFreq: 392, endFreq: 349.23, duration: 0.22, gain: 0.2 });
    this._tone({ type: 'triangle', startFreq: 311.13, endFreq: 261.63, duration: 0.26, gain: 0.18, delay: 0.15 });
    this._tone({ type: 'sine', startFreq: 196, endFreq: 130.81, duration: 0.48, gain: 0.2, delay: 0.32 });
  }

  destroy() {
    const old = this.ambientOscs;
    this.ambientOscs = [];
    for (const node of old) {
      try {
        node.osc.stop();
        if (node.lfo) node.lfo.stop();
      } catch {
        // Ignore already stopped
      }
    }
    if (this.ctx) {
      try {
        this.ctx.close().catch(() => {});
      } catch {
        // Ignore
      }
      this.ctx = null;
      this.master = null;
      this.ambientGain = null;
    }
  }
}
