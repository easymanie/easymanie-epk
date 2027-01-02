/**
 * Slow 3-Stage Morphing iPod Click-Wheel ↔ 12" Vinyl Turntable Player (Apple Chicago Font)
 *
 * When entering Section 02 (`my clips`), runs a slow, deliberate 3-beat sequence:
 *   - Beat 1 (`morphStage = 1`, 0ms -> 950ms):
 *       Stays dead-center at full 440px size.
 *       01–04 numbers and halfway ticks slowly dissolve; 12" vinyl grooves, sheen & spindle appear.
 *   - Beat 2 (`morphStage = 2`, 950ms -> 1750ms):
 *       Stays dead-center at full 440px size.
 *       The Cue / Tonearm assembly and turntable plinth slowly materialize beside the vinyl.
 *   - Beat 3 (`morphStage = 3`, 1750ms -> 2800ms):
 *       Smoothly shrinks from 440px -> 336px and glides to the left side while the Clips section
 *       smoothly expands in on the right.
 */
import { soundEngine } from '../audio/clickSoundEngine.js';

export class VinylTurntableDeck {
  constructor({
    container,
    items,
    initialIndex = 0,
    onQuadrantChange,
    onNumberSelect,
    onCenterPress,
    onCrateFlip,
    onVinylScratch,
    onVinylScratchEnd
  }) {
    this.container = container;
    this.items = items || [
      { id: 'about', index: '01', label: 'about me' },
      { id: 'clips', index: '02', label: 'my clips' },
      { id: 'sets', index: '03', label: 'my sets' },
      { id: 'playlists', index: '04', label: 'my playlists' }
    ];
    this.onQuadrantChange = onQuadrantChange;
    this.onNumberSelect = onNumberSelect;
    this.onCenterPress = onCenterPress;
    this.onCrateFlip = onCrateFlip;
    this.onVinylScratch = onVinylScratch;
    this.onVinylScratchEnd = onVinylScratchEnd;

    this.mode = 'wheel'; // 'wheel' | 'turntable'
    this.morphStage = 0; // 0 = wheel, 1 = vinyl disc (440px), 2 = cue/tonearm (440px), 3 = docked (336px)
    this.activeIndex = initialIndex;
    this.angle = initialIndex * 90;
    this.isWheeling = false;
    this.prevDragAngle = null;
    this.activePointerId = null;
    this.hasPointerCapture = false;
    this.lastInteractionTime = 0;
    this.lastMoveTime = 0;
    this.angularVelocity = 0;
    this.dragAccumDeg = 0;
    this.suppressNextClick = false;
    this.microTickAccum = 0;
    this.crateNotchAccum = 0;

    // Turntable & analog cue state
    this.isVinylLoaded = false;
    this.isPlaying = false;
    this.cuePhase = 'idle'; // 'idle' | 'placing' | 'cueing' | 'lead-in' | 'spinning-up' | 'playing' | 'braking' | 'paused' | 'lifting'
    this.platterRpm = 0; // 0.0 -> 1.0 (33⅓ RPM direct-drive motor torque factor)
    this.activeVinyl = null;
    this.lastFrameTime = performance.now();
    this.rafId = null;

    this.render();
    this.bindEvents();
    this.updateUI(false);
    this.startLoop();
  }

  render() {
    const positions = ['pos-top', 'pos-right', 'pos-bottom', 'pos-left'];

    this.container.innerHTML = `
      <div class="wheel-column" id="wheel-column">
        <div class="turntable-deck-chassis" id="turntable-deck-chassis">
          <!-- Minimalist Pivoting Cue / Tonearm (Appears in Beat 2) -->
          <div class="turntable-tonearm" id="turntable-tonearm">
            <div class="tonearm-base"></div>
            <div class="tonearm-rod"></div>
            <div class="tonearm-headshell"></div>
          </div>

          <div class="click-wheel-outer" id="click-wheel-outer" title="Drag in a circle or two-finger scroll">
            <!-- Outer Strobe Rim (Appears in Beat 1) -->
            <div class="turntable-strobe-rim"></div>

            <!-- Concentric 12" Vinyl Grooves & Sheen (Appears in Beat 1) -->
            <div class="wheel-vinyl-grooves" id="wheel-vinyl-grooves">
              <div class="vinyl-light-sheen"></div>
            </div>

            <!-- Halfway Quadrant Boundary Ticks at 45°, 135°, 225°, 315° -->
            <div class="wheel-halfway-ticks">
              <span class="halfway-tick t1"></span>
              <span class="halfway-tick t2"></span>
              <span class="halfway-tick t3"></span>
              <span class="halfway-tick t4"></span>
            </div>

            <!-- Rotating Disc & Position Notch -->
            <div class="wheel-rotation-disc" id="wheel-rotation-disc">
              <div class="wheel-position-notch"></div>
            </div>

            <!-- 01, 02, 03, 04 Clockwise Numbers -->
            ${this.items
              .map(
                (item, idx) => `
              <button
                class="wheel-num-btn ${positions[idx]} ${idx === this.activeIndex ? 'active' : ''}"
                data-wheel-idx="${idx}"
                type="button"
                title="${item.index} — ${item.label}"
              >
                ${item.index}
              </button>
            `
              )
              .join('')}

            <!-- Center Circle -->
            <button class="wheel-center-btn" id="wheel-center-btn" type="button">
              <img
                class="turntable-center-cover-img"
                id="turntable-center-cover-img"
                alt=""
                decoding="async"
                draggable="false"
              />
              <span class="turntable-spindle-pin"></span>
              <div class="center-label-group" id="center-label-group">
                <span class="center-index-kicker" id="wheel-center-kicker">01</span>
                <span class="center-main-label" id="wheel-center-main">about me</span>
                <span class="center-sub-label" id="wheel-center-sub">click to enter</span>
              </div>
            </button>
          </div>
        </div>
        <div class="wheel-caption" id="wheel-caption">rotate wheel • click center to enter</div>
      </div>
    `;

    this.chassisEl = this.container.querySelector('#turntable-deck-chassis');
    this.tonearmEl = this.container.querySelector('#turntable-tonearm');
    this.wheelEl = this.container.querySelector('#click-wheel-outer');
    this.rotatorEl = this.container.querySelector('#wheel-rotation-disc');
    this.groovesEl = this.container.querySelector('#wheel-vinyl-grooves');
    this.centerCoverImgEl = this.container.querySelector('#turntable-center-cover-img');
    this.labelGroupEl = this.container.querySelector('#center-label-group');
    this.centerKickerEl = this.container.querySelector('#wheel-center-kicker');
    this.centerMainEl = this.container.querySelector('#wheel-center-main');
    this.centerSubEl = this.container.querySelector('#wheel-center-sub');
    this.captionEl = this.container.querySelector('#wheel-caption');
    this.numBtns = Array.from(this.container.querySelectorAll('.wheel-num-btn'));
  }

  getPointerPolar(clientX, clientY) {
    const rect = this.wheelEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    return {
      angle: Math.atan2(dy, dx) * (180 / Math.PI),
      radius: Math.hypot(dx, dy)
    };
  }

  getPointerAngle(clientX, clientY) {
    return this.getPointerPolar(clientX, clientY).angle;
  }

  shortestAngleDelta(delta) {
    let d = delta;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }

  bindEvents() {
    this.numBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.mode !== 'wheel') return;
        if (this.suppressNextClick) {
          this.suppressNextClick = false;
          return;
        }
        const idx = parseInt(btn.dataset.wheelIdx, 10);
        soundEngine.playCuePadClick(780);
        if (this.activeIndex === idx) {
          this.onCenterPress?.(this.activeIndex);
        } else {
          this.setIndexAndSnap(idx);
          this.onNumberSelect?.(idx);
        }
      });
    });

    this.container.querySelector('#wheel-center-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      soundEngine.playCuePadClick(740);
      this.onCenterPress?.(this.activeIndex);
    });

    this._onPointerDown = (e) => {
      if (this.mode === 'wheel' && e.target.closest('#wheel-center-btn')) return;
      const now = performance.now();
      this.isWheeling = true;
      this.activePointerId = e.pointerId ?? null;
      this.hasPointerCapture = false;
      this.dragAccumDeg = 0;
      this.suppressNextClick = false;
      this.angularVelocity = 0;
      this.microTickAccum = 0;
      this.lastMoveTime = now;
      this.lastInteractionTime = now;
      this.wheelEl.classList.add('is-wheeling');
      this.prevDragAngle = this.getPointerAngle(e.clientX, e.clientY);
      this.crateNotchAccum = 0;
    };

    this._onPointerMove = (e) => {
      if (!this.isWheeling || this.prevDragAngle === null) return;
      const now = performance.now();
      const { angle: cur, radius } = this.getPointerPolar(e.clientX, e.clientY);
      if (radius < 24) {
        this.prevDragAngle = cur;
        this.lastMoveTime = now;
        return;
      }

      const delta = this.shortestAngleDelta(cur - this.prevDragAngle);
      const dt = Math.max(0.008, (now - this.lastMoveTime) / 1000);
      this.prevDragAngle = cur;
      this.lastMoveTime = now;
      this.lastInteractionTime = now;

      this.dragAccumDeg += Math.abs(delta);
      if (this.dragAccumDeg >= 5) {
        this.suppressNextClick = true;
        if (!this.hasPointerCapture && this.wheelEl.setPointerCapture && this.activePointerId !== null) {
          try {
            this.wheelEl.setPointerCapture(this.activePointerId);
            this.hasPointerCapture = true;
          } catch {
            // ignore
          }
        }
      }

      const instVel = Math.max(-720, Math.min(720, delta / dt));
      this.angularVelocity = this.angularVelocity * 0.55 + instVel * 0.45;
      this.applyAngleDelta(delta);
    };

    this._onPointerUp = () => {
      if (!this.isWheeling) return;
      const now = performance.now();
      this.isWheeling = false;
      this.prevDragAngle = null;
      if (this.hasPointerCapture && this.wheelEl.releasePointerCapture && this.activePointerId !== null) {
        try {
          this.wheelEl.releasePointerCapture(this.activePointerId);
        } catch {
          // ignore
        }
      }
      this.activePointerId = null;
      this.hasPointerCapture = false;
      this.lastInteractionTime = now;
      this.wheelEl.classList.remove('is-wheeling');
      if (now - this.lastMoveTime > 90) {
        this.angularVelocity = 0;
      }
      if (this.suppressNextClick) {
        setTimeout(() => {
          this.suppressNextClick = false;
        }, 0);
      }
      if (this.mode === 'turntable' && this.isVinylLoaded) {
        this.onVinylScratchEnd?.();
      }
    };

    this.wheelEl.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);

    this.wheelEl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.lastInteractionTime = performance.now();
        const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const deltaDeg = Math.max(-42, Math.min(42, raw * 0.78));
        this.angularVelocity = Math.max(-420, Math.min(420, deltaDeg * 6));
        this.applyAngleDelta(deltaDeg);
      },
      { passive: false }
    );
  }

  applyAngleDelta(deltaDeg) {
    if (Math.abs(deltaDeg) < 0.02) return;
    this.angle = ((this.angle + deltaDeg) % 360 + 360) % 360;
    this.renderRotationTransform();

    if (this.mode === 'wheel') {
      const nextIndex = Math.floor(((this.angle + 45) % 360) / 90);
      if (nextIndex !== this.activeIndex) {
        this.activeIndex = nextIndex;
        this.microTickAccum = 0;
        soundEngine.playWheelTick(1.4);
        this.updateUI(true);
        this.onQuadrantChange?.(this.activeIndex);
      } else {
        this.microTickAccum += Math.abs(deltaDeg);
        if (this.microTickAccum >= 15) {
          this.microTickAccum %= 15;
          soundEngine.playWheelTick(0.65);
        }
      }
    } else {
      if (this.isVinylLoaded) {
        const secondsDelta = (deltaDeg / 360) * 5.2;
        this.onVinylScratch?.(secondsDelta, deltaDeg);
        this.captionEl.textContent = deltaDeg >= 0 ? 'scratching fwd ››' : '‹‹ scratching back';
      } else {
        this.crateNotchAccum += deltaDeg;
        const STEP = 18;
        while (Math.abs(this.crateNotchAccum) >= STEP) {
          const dir = this.crateNotchAccum > 0 ? 1 : -1;
          this.crateNotchAccum -= dir * STEP;
          soundEngine.playWheelTick(1.2);
          this.onCrateFlip?.(dir);
        }
      }
    }
  }

  /**
   * Sets the visual morph stage (0, 1, 2, or 3) and turntable cuePhase so both the
   * 3-beat morph AND the vinyl placement / tonearm cue / motor spin-up are authentic.
   */
  setMorphStage(
    stage,
    { activeVinyl = null, isVinylLoaded = false, isPlaying = false, cuePhase = null } = {}
  ) {
    this.morphStage = stage;
    this.mode = stage === 0 ? 'wheel' : 'turntable';
    this.angularVelocity = 0;
    if (activeVinyl !== null) this.activeVinyl = activeVinyl;
    this.isVinylLoaded = Boolean(isVinylLoaded);
    this.isPlaying = Boolean(isPlaying);

    if (cuePhase !== null) {
      this.cuePhase = cuePhase;
    } else if (!this.isVinylLoaded) {
      this.cuePhase = 'idle';
    } else {
      this.cuePhase = this.isPlaying ? 'playing' : 'paused';
    }

    if (stage === 0) {
      this.platterRpm = 0;
    }

    // Stage 1+: Vinyl grooves, strobe rim & spindle appear at full 440px size
    this.wheelEl.classList.toggle('morph-stage-1-vinyl', stage >= 1);
    // Stage 2+: Cue / Tonearm & plinth appear at full 440px size
    this.chassisEl.classList.toggle('morph-stage-2-cue', stage >= 2);
    // Stage 3: Shrinks to 336px as it docks on the left
    this.wheelEl.classList.toggle('morph-stage-3-dock', stage >= 3);
    this.chassisEl.classList.toggle('morph-stage-3-dock', stage >= 3);

    const isDiscOnPlatter =
      stage >= 2 &&
      (this.isVinylLoaded || ['placing', 'cueing', 'lead-in', 'spinning-up'].includes(this.cuePhase));
    const isTonearmHover = stage >= 2 && this.cuePhase === 'cueing';
    const isStylusInGroove =
      stage >= 2 &&
      this.isVinylLoaded &&
      ['lead-in', 'spinning-up', 'playing', 'braking', 'paused'].includes(this.cuePhase);

    this.wheelEl.classList.toggle('vinyl-loaded', isDiscOnPlatter);
    this.tonearmEl.classList.toggle('tonearm-hover-rim', isTonearmHover);
    this.tonearmEl.classList.toggle('tonearm-engaged', isStylusInGroove);

    if (this.centerCoverImgEl && this.activeVinyl) {
      const coverUrl =
        this.activeVinyl.posterUrl ||
        (this.activeVinyl.hasLocalVideo !== false
          ? `./public/media/posters/${this.activeVinyl.id}.jpg`
          : this.activeVinyl.driveThumbUrl || '');
      if (coverUrl && this.centerCoverImgEl.getAttribute('src') !== coverUrl) {
        this.centerCoverImgEl.src = coverUrl;
      }
    }

    if (stage === 0) {
      this.angle = this.activeIndex * 90;
      this.renderRotationTransform();
      this.updateUI(false);
      this.captionEl.textContent = 'rotate wheel • click center to enter';
    } else if (stage === 1) {
      this.centerKickerEl.textContent = '02 / my clips';
      this.centerMainEl.textContent = 'vinyl deck';
      this.centerSubEl.textContent = 'initializing platter...';
      this.captionEl.textContent = 'transforming click-wheel into 12" vinyl platter...';
    } else if (stage === 2) {
      this.centerKickerEl.textContent = 'cue ready';
      this.centerMainEl.textContent = 'tonearm set';
      this.centerSubEl.textContent = 'opening crate...';
      this.captionEl.textContent = 'engaging cue assembly...';
    } else {
      this.updateTurntableLabel();
    }
  }

  updateTurntableLabel() {
    if (!this.centerMainEl) return;
    const v = this.activeVinyl;
    if (!v) return;

    if (this.cuePhase === 'placing') {
      this.centerKickerEl.textContent = `${v.catalogNo} • 12" wax`;
      this.centerMainEl.textContent = 'placing...';
      this.centerSubEl.textContent = 'settling on slipmat';
      this.captionEl.textContent = 'fading room track • setting 12" onto platter...';
      return;
    }

    if (this.cuePhase === 'cueing') {
      this.centerKickerEl.textContent = `${v.catalogNo} • cueing`;
      this.centerMainEl.textContent = 'cueing arm';
      this.centerSubEl.textContent = 'aligning outer rim';
      this.captionEl.textContent = 'swinging tonearm over lead-in groove...';
      return;
    }

    if (this.cuePhase === 'lead-in') {
      this.centerKickerEl.textContent = `${v.catalogNo} • stylus`;
      this.centerMainEl.textContent = 'needle down';
      this.centerSubEl.textContent = 'lead-in groove...';
      this.captionEl.textContent = 'stylus in groove • warm surface crackle...';
      return;
    }

    if (this.cuePhase === 'spinning-up') {
      this.centerKickerEl.textContent = `${v.catalogNo} • ${v.bpm} BPM`;
      this.centerMainEl.textContent = '33⅓ torque';
      this.centerSubEl.textContent = 'motor spinning up...';
      this.captionEl.textContent = 'direct-drive motor catching quartz lock...';
      return;
    }

    if (this.cuePhase === 'lifting') {
      this.centerKickerEl.textContent = `${v.catalogNo} • cue up`;
      this.centerMainEl.textContent = 'lifting arm';
      this.centerSubEl.textContent = 'returning to crate';
      this.captionEl.textContent = 'lifting stylus • returning record to crate...';
      return;
    }

    if (this.isVinylLoaded) {
      this.centerKickerEl.textContent = `${v.catalogNo} • ${v.bpm} BPM`;
      this.centerMainEl.textContent = this.isPlaying ? 'playing' : 'paused';
      this.centerSubEl.textContent = 'spin platter to scratch';
      this.captionEl.textContent = 'grab & rotate vinyl to scratch backwards / forwards';
    } else {
      this.centerKickerEl.textContent = `${v.catalogNo} • in crate`;
      this.centerMainEl.textContent = 'load vinyl';
      this.centerSubEl.textContent = 'drop onto platter';
      this.captionEl.textContent = 'spin platter to flip crate • click center to load';
    }
  }

  setIndexAndSnap(idx) {
    const changed = idx !== this.activeIndex;
    this.activeIndex = idx;
    this.angle = idx * 90;
    this.angularVelocity = 0;
    this.renderRotationTransform();
    this.updateUI(changed);
  }

  renderRotationTransform() {
    const rot = `rotate(${this.angle.toFixed(2)}deg)`;
    if (this.rotatorEl) this.rotatorEl.style.transform = rot;
    if (this.groovesEl && this.mode === 'turntable') {
      this.groovesEl.style.transform = rot;
    }
    if (this.centerCoverImgEl && this.mode === 'turntable') {
      this.centerCoverImgEl.style.transform = rot;
    }
  }

  updateUI(animateText = false) {
    this.numBtns.forEach((btn, idx) => {
      btn.classList.toggle('active', idx === this.activeIndex);
    });

    if (this.mode !== 'wheel') {
      if (this.morphStage >= 3) this.updateTurntableLabel();
      return;
    }

    const item = this.items[this.activeIndex] || this.items[0];

    if (animateText && this.labelGroupEl) {
      this.labelGroupEl.classList.add('switching');
      setTimeout(() => {
        if (!this.centerMainEl || this.mode !== 'wheel') return;
        this.centerKickerEl.textContent = item.index;
        this.centerMainEl.textContent = item.label;
        this.centerSubEl.textContent = 'click to enter';
        this.labelGroupEl.classList.remove('switching');
      }, 90);
    } else if (this.centerMainEl) {
      this.centerKickerEl.textContent = item.index;
      this.centerMainEl.textContent = item.label;
      this.centerSubEl.textContent = 'click to enter';
    }
  }

  startLoop() {
    const tick = (now) => {
      const dt = Math.min(0.06, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      if (this.mode === 'wheel') {
        if (!this.isWheeling) {
          if (Math.abs(this.angularVelocity) > 12) {
            this.applyAngleDelta(this.angularVelocity * dt);
            this.angularVelocity *= Math.pow(0.04, dt);
            this.lastInteractionTime = now;
          } else if (now - this.lastInteractionTime > 450) {
            this.angularVelocity = 0;
            const targetAngle = this.activeIndex * 90;
            const diff = this.shortestAngleDelta(targetAngle - this.angle);
            if (Math.abs(diff) > 0.15) {
              this.angle = ((this.angle + diff * 0.14) % 360 + 360) % 360;
              this.renderRotationTransform();
            } else if (Math.abs(diff) > 0.001) {
              this.angle = targetAngle;
              this.renderRotationTransform();
            }
          }
        }
      } else if (this.mode === 'turntable') {
        // Gentle slow rotation during morph stages 1 & 2
        if (this.morphStage === 1 || this.morphStage === 2) {
          this.angle = (this.angle + dt * 45) % 360;
          this.renderRotationTransform();
        } else {
          // Direct-drive 33⅓ RPM motor torque spin-up & braking inertia
          const motorPowered =
            this.isVinylLoaded &&
            (this.cuePhase === 'spinning-up' || (this.isPlaying && this.cuePhase === 'playing'));
          const targetRpm = motorPowered ? 1.0 : 0.0;

          if (this.platterRpm < targetRpm) {
            // Direct-drive motor torque ramp (~480ms from 0 -> 33⅓ RPM)
            this.platterRpm = Math.min(1.0, this.platterRpm + dt * 2.1);
          } else if (this.platterRpm > targetRpm) {
            // Electronic motor brake spin-down (~340ms from 33⅓ -> 0 RPM)
            this.platterRpm = Math.max(0.0, this.platterRpm - dt * 2.9);
          }

          if (this.platterRpm > 0.002 && !this.isWheeling) {
            this.angle = (this.angle + dt * 200 * this.platterRpm) % 360;
            this.renderRotationTransform();
          }
        }
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._onPointerMove) window.removeEventListener('pointermove', this._onPointerMove);
    if (this._onPointerUp) {
      window.removeEventListener('pointerup', this._onPointerUp);
      window.removeEventListener('pointercancel', this._onPointerUp);
    }
  }
}
