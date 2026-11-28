// Synthesised WebAudio sound effects. No audio assets, no network: every
// sound is an oscillator or filtered noise built at call time.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._noiseBuf = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this._noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  _tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  _noise(dur, vol = 0.4, freq = 1200, delay = 0) {
    if (!this.ctx || this.muted || !this._noiseBuf) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch { /* ignore */ }
  }

  // Gus's gobble: three quick descending clucks.
  gobble() {
    this._tone(420, 0.09, 'square', 0.22, 260);
    this._tone(380, 0.09, 'square', 0.22, 240, 0.11);
    this._tone(330, 0.14, 'square', 0.24, 190, 0.22);
  }

  // The dinner bell: a struck triangle wave with a long ring.
  bell() {
    this._tone(880, 1.4, 'triangle', 0.5, 872);
    this._tone(1318, 1.1, 'sine', 0.28, 1310, 0.02);
    this._tone(587, 1.6, 'triangle', 0.2, 580, 0.05);
  }

  // Farmer's heavy boot step.
  step() {
    this._noise(0.09, 0.16, 220);
    this._tone(90, 0.08, 'sine', 0.2, 55);
  }

  // Carving knife whistle as it falls or swings past.
  whoosh() {
    this._noise(0.28, 0.3, 2400);
    this._tone(900, 0.25, 'sine', 0.1, 300);
  }

  // A peck at corn: short tick + soft pop.
  peck() {
    this._tone(1400, 0.05, 'square', 0.18, 900);
    this._tone(300, 0.07, 'sine', 0.22, 180, 0.04);
  }

  // Farmer slipping on a pie: slide whistle down + splat.
  slip() {
    this._tone(700, 0.5, 'sine', 0.3, 120);
    this._noise(0.18, 0.35, 500, 0.42);
  }

  // Thud when Gus hits an obstacle.
  thud() {
    this._noise(0.16, 0.4, 300);
    this._tone(120, 0.18, 'sine', 0.4, 50);
  }

  // Jump whoosh, light and quick.
  jump() {
    this._noise(0.14, 0.16, 900);
  }

  // Dash: a burst of air.
  dash() {
    this._noise(0.3, 0.32, 1800);
  }

  // Win fanfare: three rising notes.
  fanfare() {
    this._tone(523, 0.22, 'triangle', 0.35);
    this._tone(659, 0.22, 'triangle', 0.35, null, 0.2);
    this._tone(784, 0.5, 'triangle', 0.4, null, 0.4);
  }

  // Sad trombone-ish sting for getting caught.
  caught() {
    this._tone(311, 0.3, 'sawtooth', 0.2, 300);
    this._tone(294, 0.3, 'sawtooth', 0.2, 280, 0.28);
    this._tone(262, 0.6, 'sawtooth', 0.22, 180, 0.56);
  }
}
