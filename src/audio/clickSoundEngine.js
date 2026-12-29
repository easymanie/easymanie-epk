/**
 * Web Audio API Hardware Acoustic Engine
 * Synthesizes:
 * 1. Classic 2004 iPod 1ms piezo click-wheel ticks when rotating menus/crates
 * 2. Mechanical vinyl spindle drop / thud when loading or unloading a 12" record
 * 3. Pioneer CDJ tactical switch clack on Hot Cue pads
 * 4. Subtle vinyl scrub / spinback texture when wheeling a gig clip backward or forward
 */

class HardwareSoundEngine {
  constructor() {
    this.ctx = null;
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
   * Heavy analog thud + spindle click when dropping a 12" vinyl onto the platter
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

    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);

    // Add metallic spindle lock click 20ms later
    setTimeout(() => this.playWheelTick(2.5), 22);
  }

  /**
   * Tactile Pioneer CDJ Hot-Cue micro-switch sound
   */
  playCuePadClick(pitch = 880) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.012);

    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.015);
  }

  /**
   * Subtle vinyl cue-scrub chirp when wheeling a clip backward/forward rapidly
   */
  playVinylScrubGrain(angularDelta = 0) {
    const now = performance.now();
    if (now - this.lastScrubTime < 28) return;
    this.lastScrubTime = now;

    const ctx = this._ensureContext();
    if (!ctx) return;

    const speed = Math.min(4, Math.max(0.4, Math.abs(angularDelta) * 8));
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    const startFreq = angularDelta < 0 ? 340 * speed : 260 * speed;
    const endFreq = angularDelta < 0 ? 180 : 480;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.018);

    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.022);
  }
}

export const soundEngine = new HardwareSoundEngine();
