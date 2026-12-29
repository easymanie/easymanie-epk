/**
 * Web Audio API Hardware Acoustic Engine
 * Synthesizes:
 * 1. Classic 2004 iPod 1ms piezo click-wheel ticks when rotating menus/crates
 * 2. Mechanical vinyl spindle drop / thud + tonearm drop when loading/unloading a 12" record
 * 3. Tactile switch click on buttons
 * 4. Realistic vinyl record scratch sound (filtered noise + pitch-bent resonant chirp)
 *    when scratching a gig video backwards and forwards on the turntable platter
 */

class HardwareSoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.lastTickTime = 0;
    this.lastScrubTime = 0;
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      // Pre-generate 0.5s pink-ish vinyl surface noise buffer for scratching
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 0.5);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.35;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  toggleMute() {
    this.enabled = !this.enabled;
    if (this.enabled) this.playCuePadClick(1100);
    return this.enabled;
  }

  /**
   * 1ms piezo impulse modeled after Apple's classic click-wheel transducer
   */
  playWheelTick(velocity = 1) {
    const now = performance.now();
    if (now - this.lastTickTime < 14) return;
    this.lastTickTime = now;

    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const baseFreq = Math.min(2600, 1650 + Math.abs(velocity) * 140);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.0045);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100, t);
    filter.Q.setValueAtTime(3.2, t);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.005);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.0055);
  }

  /**
   * Heavy analog thud + needle drop click when dropping a 12" vinyl onto the platter
   */
  playVinylLoad(isLoad = true) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    if (isLoad) {
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.09);
    } else {
      osc.frequency.setValueAtTime(65, t);
      osc.frequency.exponentialRampToValueAtTime(170, t + 0.075);
    }

    gain.gain.setValueAtTime(0.26, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);

    setTimeout(() => this.playWheelTick(2.5), 25);
  }

  playCuePadClick(pitch = 880) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.012);

    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.015);
  }

  /**
   * Realistic vinyl record scratch grain when scratching backwards or forwards on the platter
   */
  playVinylScrubGrain(angularDelta = 0) {
    const now = performance.now();
    if (now - this.lastScrubTime < 22) return;
    this.lastScrubTime = now;

    const ctx = this._ensureContext();
    if (!ctx) return;

    const speed = Math.min(5, Math.max(0.5, Math.abs(angularDelta) * 0.45));
    const t = ctx.currentTime;

    // 1. Pitch-warped vinyl groove harmonic
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sawtooth';
    const startFreq = angularDelta < 0 ? 310 * speed : 240 * speed;
    const endFreq = angularDelta < 0 ? 150 : 520 * Math.min(2, speed);
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.032);

    oscGain.gain.setValueAtTime(0.038, t);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.036);

    // 2. Bandpass-filtered vinyl surface friction noise
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900 + speed * 420, t);
      filter.Q.setValueAtTime(2.4, t);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.06, t);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t, Math.random() * 0.2, 0.035);
    }
  }
}

export const soundEngine = new HardwareSoundEngine();
