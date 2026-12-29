/**
 * Big Clockwise-Numbered iPod Click-Wheel (Apple Chicago Font)
 *
 * Exact Halfway Quadrant Physics:
 *   - 01 ("about me")     =   0° (Top / 12 o'clock)
 *   - 02 ("my clips")     =  90° (Right / 3 o'clock)
 *   - 03 ("my sets")      = 180° (Bottom / 6 o'clock)
 *   - 04 ("my playlists") = 270° (Left / 9 o'clock)
 *
 * Halfway boundaries sit at exactly 45°, 135°, 225°, and 315°:
 *   Moving from 01 (0°) toward 02 (90°) stays on 01 up to 45° and ONLY switches
 *   to 02 once the wheel passes 45° (beyond halfway).
 *   When released, a smooth magnetic detent gently settles the wheel onto the active 90° mark.
 */
import { soundEngine } from '../audio/clickSoundEngine.js';

export class VinylTurntableDeck {
  constructor({
    container,
    items,
    initialIndex = 0,
    onQuadrantChange,
    onNumberSelect,
    onCenterPress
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

    this.activeIndex = initialIndex;
    this.angle = initialIndex * 90; // degrees (0 = top, 90 = right, 180 = bottom, 270 = left)
    this.isWheeling = false;
    this.prevDragAngle = null;
    this.lastInteractionTime = 0;
    this.rafId = null;

    this.render();
    this.bindEvents();
    this.updateUI(false);
    this.startDetentLoop();
  }

  render() {
    const positions = ['pos-top', 'pos-right', 'pos-bottom', 'pos-left'];

    this.container.innerHTML = `
      <div class="wheel-column">
        <div class="click-wheel-outer" id="click-wheel-outer" title="Rotate past halfway between numbers to switch">
          <!-- Subtle halfway boundary ticks at 45°, 135°, 225°, 315° -->
          <div class="wheel-halfway-ticks">
            <span class="halfway-tick t1"></span>
            <span class="halfway-tick t2"></span>
            <span class="halfway-tick t3"></span>
            <span class="halfway-tick t4"></span>
          </div>

          <div class="wheel-rotation-disc" id="wheel-rotation-disc">
            <div class="wheel-position-notch"></div>
          </div>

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

          <button class="wheel-center-btn" id="wheel-center-btn" type="button">
            <div class="center-label-group" id="center-label-group">
              <span class="center-index-kicker" id="wheel-center-kicker">01</span>
              <span class="center-main-label" id="wheel-center-main">about me</span>
              <span class="center-sub-label" id="wheel-center-sub">click to enter</span>
            </div>
          </button>
        </div>
        <div class="wheel-caption" id="wheel-caption">rotate wheel • click center to enter</div>
      </div>
    `;

    this.wheelEl = this.container.querySelector('#click-wheel-outer');
    this.rotatorEl = this.container.querySelector('#wheel-rotation-disc');
    this.labelGroupEl = this.container.querySelector('#center-label-group');
    this.centerKickerEl = this.container.querySelector('#wheel-center-kicker');
    this.centerMainEl = this.container.querySelector('#wheel-center-main');
    this.centerSubEl = this.container.querySelector('#wheel-center-sub');
    this.numBtns = Array.from(this.container.querySelectorAll('.wheel-num-btn'));
  }

  getPointerAngle(clientX, clientY) {
    const rect = this.wheelEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI);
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

    const onPointerDown = (e) => {
      if (e.target.closest('button')) return;
      this.isWheeling = true;
      this.lastInteractionTime = performance.now();
      this.wheelEl.classList.add('is-wheeling');
      this.prevDragAngle = this.getPointerAngle(e.clientX, e.clientY);
      if (this.wheelEl.setPointerCapture && e.pointerId !== undefined) {
        try {
          this.wheelEl.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };

    const onPointerMove = (e) => {
      if (!this.isWheeling || this.prevDragAngle === null) return;
      const cur = this.getPointerAngle(e.clientX, e.clientY);
      const delta = this.shortestAngleDelta(cur - this.prevDragAngle);
      this.prevDragAngle = cur;
      this.lastInteractionTime = performance.now();
      this.applyAngleDelta(delta);
    };

    const onPointerUp = () => {
      if (!this.isWheeling) return;
      this.isWheeling = false;
      this.prevDragAngle = null;
      this.lastInteractionTime = performance.now();
      this.wheelEl.classList.remove('is-wheeling');
    };

    this.wheelEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    this.wheelEl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.lastInteractionTime = performance.now();
        const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const deltaDeg = Math.max(-24, Math.min(24, raw * 0.42));
        this.applyAngleDelta(deltaDeg);
      },
      { passive: false }
    );
  }

  /**
   * Adds `deltaDeg` to the wheel angle and checks if the angle has crossed
   * the exact halfway threshold (45°, 135°, 225°, 315°) between two numbers!
   */
  applyAngleDelta(deltaDeg) {
    if (Math.abs(deltaDeg) < 0.02) return;
    this.angle = ((this.angle + deltaDeg) % 360 + 360) % 360;
    this.renderRotationNotch();

    // Exact halfway boundaries:
    //   [315° .. 45°)  -> 0 ("about me" at 0°)
    //   [45°  .. 135°) -> 1 ("my clips" at 90°)
    //   [135° .. 225°) -> 2 ("my sets" at 180°)
    //   [225° .. 315°) -> 3 ("my playlists" at 270°)
    const nextIndex = Math.floor(((this.angle + 45) % 360) / 90);
    if (nextIndex !== this.activeIndex) {
      this.activeIndex = nextIndex;
      soundEngine.playWheelTick(1.4);
      this.updateUI(true);
      this.onQuadrantChange?.(this.activeIndex);
    }
  }

  setIndexAndSnap(idx) {
    const changed = idx !== this.activeIndex;
    this.activeIndex = idx;
    this.angle = idx * 90;
    this.renderRotationNotch();
    this.updateUI(changed);
  }

  renderRotationNotch() {
    if (this.rotatorEl) {
      this.rotatorEl.style.transform = `rotate(${this.angle.toFixed(2)}deg)`;
    }
  }

  updateUI(animateText = false) {
    this.numBtns.forEach((btn, idx) => {
      btn.classList.toggle('active', idx === this.activeIndex);
    });

    const item = this.items[this.activeIndex] || this.items[0];

    if (animateText && this.labelGroupEl) {
      this.labelGroupEl.classList.add('switching');
      setTimeout(() => {
        if (!this.centerMainEl) return;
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

  /**
   * Gentle magnetic detent: when the user releases the wheel (or pauses scrolling for >220ms),
   * smoothly settles the notch toward the active quadrant's exact 90° position (0°, 90°, 180°, 270°).
   */
  startDetentLoop() {
    const tick = (now) => {
      if (!this.isWheeling && now - this.lastInteractionTime > 220) {
        const targetAngle = this.activeIndex * 90;
        const diff = this.shortestAngleDelta(targetAngle - this.angle);
        if (Math.abs(diff) > 0.15) {
          this.angle = ((this.angle + diff * 0.16) % 360 + 360) % 360;
          this.renderRotationNotch();
        } else if (Math.abs(diff) > 0.001) {
          this.angle = targetAngle;
          this.renderRotationNotch();
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }
}
