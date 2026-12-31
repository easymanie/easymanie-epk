/**
 * Web Audio API Hardware Acoustic Engine
 * Synthesizes:
 * 1. Classic 2004 iPod 1ms piezo click-wheel ticks when rotating menus/crates
 * 2. Paper sleeve slide, heavy 180g platter settle, damped tonearm cue lever,
 *    stylus needle drop + warm analog lead-in groove crackle & dust pops,
 *    and Technics-style start/stop switch clicks
 * 3. Tactile switch click on buttons
 * 4. Realistic vinyl record scratch sound (filtered noise + pitch-bent resonant chirp)
 *    when scratching a gig video backwards and forwards on the turntable platter
 */

class HardwareSoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.crackleBuffer = null;
    this.enabled = true;
    this.lastTickTime = 0;
    this.lastScrubTime = 0;
    this.activeLeadInNodes = null;
    this.scratchBuffers = new Map();
    this.scratchLoadingUrls = new Set();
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
      const sr = this.ctx.sampleRate;

      // 1. 0.8s pink-ish vinyl surface friction buffer for sleeve slide & scratching
      const len = Math.floor(sr * 0.8);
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

      // 2. 1.6s warm analog lead-in groove floor + sparse vinyl dust micro-crackles
      const cLen = Math.floor(sr * 1.6);
      const cBuf = this.ctx.createBuffer(1, cLen, sr);
      const cData = cBuf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < cLen; i++) {
        const white = Math.random() * 2 - 1;
        lp = 0.92 * lp + 0.08 * white;
        // Subtle warm groove hiss
        let sample = lp * 0.16 + white * 0.022;
        // Occasional warm vinyl dust pop / static tick
        const r = Math.random();
        if (r < 0.00045) {
          // Medium warm crackle pop
          const popAmp = (0.32 + Math.random() * 0.42) * (Math.random() < 0.5 ? 1 : -1);
          sample += popAmp;
          if (i + 1 < cLen) cData[i + 1] += popAmp * -0.45;
        } else if (r < 0.0022) {
          // Fine surface dust tick
          sample += (Math.random() * 2 - 1) * 0.14;
        }
        cData[i] = Math.max(-0.95, Math.min(0.95, sample));
      }
      this.crackleBuffer = cBuf;
    }
    return this.ctx;
  }

  toggleMute() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopLeadInCrackle();
    } else {
      this.playCuePadClick(1100);
    }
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
   * Soft paper inner-sleeve friction whisper when pulling a 12" vinyl out of the crate
   */
  playSleeveSlide(durationSec = 0.36) {
    const ctx = this._ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.6, t);
    filter.frequency.setValueAtTime(680, t);
    filter.frequency.exponentialRampToValueAtTime(1420, t + durationSec * 0.55);
    filter.frequency.exponentialRampToValueAtTime(540, t + durationSec);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.065, t + durationSec * 0.28);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(t, Math.random() * 0.2);
    src.stop(t + durationSec + 0.02);
  }

  /**
   * Heavy 180g vinyl settling onto the rubber slipmat + brass center spindle click
   */
  playPlatterSettle() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;

    // 1. Damped rubber slipmat low-end thump
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(128, t);
    subOsc.frequency.exponentialRampToValueAtTime(34, t + 0.115);

    subGain.gain.setValueAtTime(0.28, t);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.125);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(t);
    subOsc.stop(t + 0.13);

    // 2. Subtle center-hole spindle clink 26ms later
    const pinOsc = ctx.createOscillator();
    const pinFilter = ctx.createBiquadFilter();
    const pinGain = ctx.createGain();

    pinOsc.type = 'triangle';
    pinOsc.frequency.setValueAtTime(2850, t + 0.026);
    pinOsc.frequency.exponentialRampToValueAtTime(860, t + 0.042);

    pinFilter.type = 'bandpass';
    pinFilter.frequency.setValueAtTime(2400, t + 0.026);
    pinFilter.Q.setValueAtTime(4.0, t + 0.026);

    pinGain.gain.setValueAtTime(0.0001, t);
    pinGain.gain.setValueAtTime(0.085, t + 0.026);
    pinGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

    pinOsc.connect(pinFilter);
    pinFilter.connect(pinGain);
    pinGain.connect(ctx.destination);
    pinOsc.start(t + 0.025);
    pinOsc.stop(t + 0.048);
  }

  /**
   * Damped mechanical cue-lever tick when swinging / cueing the tonearm over the rim
   */
  playTonearmCueLever(down = true) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(down ? 1720 : 1340, t);
    osc.frequency.exponentialRampToValueAtTime(down ? 520 : 880, t + 0.011);

    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.013);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.015);
  }

  stopLeadInCrackle() {
    if (!this.activeLeadInNodes) return;
    const { src, gain, ctx } = this.activeLeadInNodes;
    this.activeLeadInNodes = null;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      src.stop(now + 0.09);
    } catch {
      // ignore already-stopped nodes
    }
  }

  /**
   * Authentic stylus cartridge touch-down onto the outer wax rim + warm lead-in groove crackle
   */
  playNeedleDropAndLeadIn(leadInDurationSec = 0.85) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    this.stopLeadInCrackle();
    const t = ctx.currentTime;

    // 1. Warm phono cartridge mechanical touch-down thud (resonates through stylus cantilever)
    const thumpOsc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thumpOsc.type = 'sine';
    thumpOsc.frequency.setValueAtTime(96, t);
    thumpOsc.frequency.exponentialRampToValueAtTime(29, t + 0.085);

    thumpGain.gain.setValueAtTime(0.24, t);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thumpOsc.start(t);
    thumpOsc.stop(t + 0.1);

    // 2. Tiny diamond-stylus groove contact transient pop
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'square';
    popOsc.frequency.setValueAtTime(2350, t + 0.004);
    popOsc.frequency.exponentialRampToValueAtTime(360, t + 0.014);

    popGain.gain.setValueAtTime(0.075, t + 0.004);
    popGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.016);

    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(t + 0.004);
    popOsc.stop(t + 0.018);

    // 3. Continuous warm analog vinyl lead-in surface hiss + dust micro-crackles
    if (this.crackleBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.crackleBuffer;
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(220, t);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4800, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.045);
      gain.gain.setValueAtTime(0.15, t + Math.max(0.1, leadInDurationSec * 0.58));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + leadInDurationSec);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);

      src.start(t + 0.01, Math.random() * 0.3);
      src.stop(t + leadInDurationSec + 0.04);

      const handle = { src, gain, ctx };
      this.activeLeadInNodes = handle;
      src.onended = () => {
        if (this.activeLeadInNodes === handle) {
          this.activeLeadInNodes = null;
        }
      };
    }
  }

  /**
   * Technics SL-1200 tactile metallic START/STOP button click
   */
  playStartStopButton() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(310, t);
    bodyOsc.frequency.exponentialRampToValueAtTime(95, t + 0.022);
    bodyGain.gain.setValueAtTime(0.14, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(t);
    bodyOsc.stop(t + 0.026);

    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'square';
    clickOsc.frequency.setValueAtTime(1280, t);
    clickOsc.frequency.exponentialRampToValueAtTime(380, t + 0.008);
    clickGain.gain.setValueAtTime(0.08, t);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.009);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(t);
    clickOsc.stop(t + 0.01);
  }

  /**
   * Stylus lift off the groove + return to tonearm rest
   */
  playNeedleLift() {
    this.stopLeadInCrackle();
    const ctx = this._ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(58, t);
    osc.frequency.exponentialRampToValueAtTime(165, t + 0.055);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.065);

    setTimeout(() => this.playTonearmCueLever(false), 38);
  }

  /**
   * Heavy analog thud + needle drop click (used for morph Beat 1 & mixer deck load)
   */
  playVinylLoad(isLoad = true) {
    if (isLoad) {
      this.playPlatterSettle();
    } else {
      this.playNeedleLift();
    }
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
   * Decodes and caches both forward and time-reversed AudioBuffers for a gig video URL
   * so platter scratching plays the real track audio forward AND backward!
   */
  async preloadTrackScratchBuffer(url) {
    if (!url || this.scratchBuffers.has(url) || this.scratchLoadingUrls.has(url)) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    this.scratchLoadingUrls.add(url);
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      const forward = await ctx.decodeAudioData(arr);
      const reverse = ctx.createBuffer(forward.numberOfChannels, forward.length, forward.sampleRate);
      for (let ch = 0; ch < forward.numberOfChannels; ch++) {
        const srcData = forward.getChannelData(ch);
        const dstData = reverse.getChannelData(ch);
        const len = srcData.length;
        for (let i = 0; i < len; i++) {
          dstData[i] = srcData[len - 1 - i];
        }
      }
      this.scratchBuffers.set(url, {
        forward,
        reverse,
        duration: forward.duration
      });
      // Decoded audio is tens of MB per clip, so keep only the most recent few
      while (this.scratchBuffers.size > 4) {
        this.scratchBuffers.delete(this.scratchBuffers.keys().next().value);
      }
    } catch {
      // Fallback to synthetic vinyl scrub grain if audio decode fails
    } finally {
      this.scratchLoadingUrls.delete(url);
    }
  }

  /**
   * Plays a pitch-bent forward or time-reversed grain from the actual video's audio buffer
   * at `currentTimeSec` when scratching the turntable platter!
   */
  playRealAudioScratch(url, currentTimeSec, secondsDelta, angularDelta = 0, isMuted = false) {
    const entry = url ? this.scratchBuffers.get(url) : null;
    if (!entry || isMuted) {
      this.playVinylScrubGrain(angularDelta, 1.0);
      return;
    }

    const now = performance.now();
    if (now - this.lastScrubTime < 18) return;
    this.lastScrubTime = now;

    const ctx = this._ensureContext();
    if (!ctx) return;

    const isReverse = secondsDelta < 0 || angularDelta < 0;
    const buf = isReverse ? entry.reverse : entry.forward;
    const dur = entry.duration;
    if (!buf || dur <= 0.1) return;

    const clampedTime = Math.max(0.02, Math.min(dur - 0.08, currentTimeSec));
    const offset = isReverse ? Math.max(0.02, dur - clampedTime) : clampedTime;
    const rate = Math.max(0.42, Math.min(2.35, Math.abs(angularDelta) * 0.18 + 0.55));
    const grainDur = 0.085;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(rate, t);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150 + rate * 450, t);
    filter.Q.setValueAtTime(0.85, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.88, t + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.001, t + grainDur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    try {
      src.start(t, offset, grainDur + 0.02);
      src.stop(t + grainDur + 0.025);
    } catch {
      // ignore boundary seek
    }

    this.playVinylScrubGrain(angularDelta, 0.32, true);
  }

  /**
   * Realistic vinyl record scratch grain when scratching backwards or forwards on the platter
   */
  playVinylScrubGrain(angularDelta = 0, gainScale = 1.0, skipThrottle = false) {
    if (!skipThrottle) {
      const now = performance.now();
      if (now - this.lastScrubTime < 22) return;
      this.lastScrubTime = now;
    }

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

    oscGain.gain.setValueAtTime(0.038 * gainScale, t);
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
      nGain.gain.setValueAtTime(0.06 * gainScale, t);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t, Math.random() * 0.2, 0.035);
    }
  }
}

export const soundEngine = new HardwareSoundEngine();
