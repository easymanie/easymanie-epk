/**
 * easymanie — Slow 3-Beat Morphing Click-Wheel ↔ 12" Vinyl Turntable & Up-to-Down Vinyl Crate
 *
 * In Section 02 (`my clips`):
 *   - Left: The Click-Wheel morphs in 3 slow beats into the 12" Vinyl Turntable Player.
 *   - Right Top: A real-life Up-to-Down (Back-to-Front) 3D Vinyl Crate where all 21 clips
 *     are actual round 12" Grooved Vinyl Discs. Scrolling or dragging up/down flips the
 *     front vinyl forward and down (`rotateX(-68deg)`) at 60fps via in-place DOM updates!
 *   - Right Bottom (Below the Crate): Clean editorial block with filler text explaining what
 *     that clip means to easymanie.
 */
import {
  ARTIST_PROFILE,
  GIG_GROUP_DEFAULTS,
  SELECTOR_CRATE,
  GENRE_PADS,
  enrichVinylRecord
} from './data/epkOverrides.js';
import { VinylTurntableDeck } from './components/VinylTurntableDeck.js';
import { renderPlaylistClubMixer, mixerEngine } from './components/PlaylistClubMixer.js';
import { soundEngine } from './audio/clickSoundEngine.js';
import { getSpotifyTelemetry } from './services/spotify.js';
import { askTheSelector } from './services/selectorAi.js';

const ROOT_MENU_ITEMS = [
  { id: 'about', index: '01', label: 'about me' },
  { id: 'clips', index: '02', label: 'my clips' },
  { id: 'sets', index: '03', label: 'my sets' },
  { id: 'playlists', index: '04', label: 'my playlists' }
];

const state = {
  viewMode: 'wheel', // 'wheel' | 'all'
  activeSection: null, // null (Opening Wheel) | 'about' | 'clips' | 'sets' | 'playlists'
  rootMenuIndex: 0,
  isTransitioning: false,
  hasPlayedOpeningReveal: false,

  // Opening Theme Song: "Welcome to Leonida" by Overmono
  themePlaying: false,
  themeUserPaused: false,

  manifest: null,
  vinyls: [],
  photos: [],

  // 01: about me photo index
  photoIndex: 0,

  // 02: my clips (Morphing Turntable + Up-to-Down 21-Vinyl Disc Crate)
  clipIndex: 0,
  isVinylLoaded: false,
  isPlaying: false,
  cuePhase: 'idle', // 'idle' | 'placing' | 'cueing' | 'lead-in' | 'spinning-up' | 'playing' | 'braking' | 'paused' | 'lifting'
  isMuted: false,

  // 03: my sets
  sets: [],
  setIndex: 0,

  // 04: my playlists
  playlistViewTab: 'library', // 'library' (Primary default) | 'mixer' (Secondary 2-Deck Club Console)
  spotifyData: null,
  spotifyEmbedType: 'playlist', // 'playlist' | 'track'
  activeSpotifyPlaylistId: null,
  activeSpotifyTrack: null,
  selectedGenreId: 'all',
  promptQuery: '',
  recommendation: null
};

let wheelInstance = null;
let themeAudio = null;
let themeFadeRaf = null;
let themeUnlockBound = false;
let activeCueToken = 0;

function initOpeningThemeAudio() {
  if (!themeAudio) {
    themeAudio =
      document.getElementById('theme-audio') || new Audio('./public/media/welcome-to-leonida.m4a?v=10');
    themeAudio.loop = true;
    themeAudio.preload = 'auto';
  }

  let hasStartedFromZero = false;

  const startFromBeginningNow = () => {
    if (!hasStartedFromZero) {
      try {
        themeAudio.currentTime = 0;
      } catch {
        // ignore if metadata not yet ready
      }
      hasStartedFromZero = true;
    }
    themeAudio.muted = false;
    themeAudio.volume = 0.4;
    state.themePlaying = true;
    updateThemeButtonText();
    fadeThemeVolumeTo(0.8, 1400);
  };

  const attachGestureUnlock = () => {
    if (themeUnlockBound) return;
    themeUnlockBound = true;
    const gestureEvents = ['pointerdown', 'mousedown', 'wheel', 'keydown', 'touchstart', 'click'];

    const unlock = () => {
      if (state.themeUserPaused || state.isVinylLoaded) {
        gestureEvents.forEach((ev) => window.removeEventListener(ev, unlock, true));
        themeUnlockBound = false;
        return;
      }
      themeAudio.muted = false;
      try {
        themeAudio.currentTime = 0;
      } catch {
        // ignore
      }
      themeAudio.volume = 0.4;
      themeAudio
        .play()
        .then(() => {
          gestureEvents.forEach((ev) => window.removeEventListener(ev, unlock, true));
          themeUnlockBound = false;
          startFromBeginningNow();
        })
        .catch(() => {});
    };

    gestureEvents.forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  };

  const tryAutoplayDuringLoad = () => {
    if (state.themeUserPaused || state.isVinylLoaded) return;
    themeAudio.muted = false;
    if (!hasStartedFromZero) {
      try {
        themeAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    themeAudio.volume = 0.4;
    themeAudio
      .play()
      .then(() => {
        startFromBeginningNow();
      })
      .catch(() => {
        attachGestureUnlock();
      });
  };

  if (!themeAudio.paused && !themeAudio.muted) {
    startFromBeginningNow();
    return;
  }

  tryAutoplayDuringLoad();
  themeAudio.addEventListener('canplay', tryAutoplayDuringLoad, { once: true });
}

function fadeThemeVolumeTo(targetVol, durationMs = 1000) {
  if (!themeAudio) return Promise.resolve();
  if (themeFadeRaf) {
    cancelAnimationFrame(themeFadeRaf);
    themeFadeRaf = null;
  }

  const clampedTarget = Math.max(0, Math.min(1, targetVol));
  const startVol = themeAudio.volume;
  if (Math.abs(clampedTarget - startVol) < 0.005 || durationMs <= 0) {
    themeAudio.volume = clampedTarget;
    if (clampedTarget === 0 && !themeAudio.paused) {
      themeAudio.pause();
      state.themePlaying = false;
      updateThemeButtonText();
    }
    return Promise.resolve();
  }

  const startTime = performance.now();
  return new Promise((resolve) => {
    const step = (now) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      // Smooth cosine S-curve so fade-out / fade-in feels completely natural & musical
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * p);
      const next = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * eased));
      themeAudio.volume = next;

      if (p < 1) {
        themeFadeRaf = requestAnimationFrame(step);
      } else {
        themeFadeRaf = null;
        if (clampedTarget === 0 && !themeAudio.paused) {
          themeAudio.pause();
          state.themePlaying = false;
          updateThemeButtonText();
        }
        resolve();
      }
    };
    themeFadeRaf = requestAnimationFrame(step);
  });
}

function duckThemeForClipVideo(shouldDuck, durationMs) {
  if (!themeAudio) return Promise.resolve();
  if (shouldDuck) {
    return fadeThemeVolumeTo(0, durationMs ?? 1150);
  }
  if (!state.themeUserPaused) {
    themeAudio.muted = false;
    if (themeAudio.paused) {
      themeAudio.volume = Math.min(themeAudio.volume || 0, 0.02);
    }
    return themeAudio
      .play()
      .then(() => {
        state.themePlaying = true;
        updateThemeButtonText();
        return fadeThemeVolumeTo(0.78, durationMs ?? 1350);
      })
      .catch(() => {});
  }
  return Promise.resolve();
}

function toggleThemeAudio() {
  if (!themeAudio) initOpeningThemeAudio();
  if (state.themePlaying && !themeAudio.paused) {
    state.themeUserPaused = true;
    fadeThemeVolumeTo(0, 300);
  } else {
    state.themeUserPaused = false;
    themeAudio.muted = false;
    if (themeAudio.currentTime < 0.2) {
      try {
        themeAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    themeAudio.volume = 0.5;
    themeAudio
      .play()
      .then(() => {
        state.themePlaying = true;
        updateThemeButtonText();
        fadeThemeVolumeTo(0.8, 500);
      })
      .catch(() => {});
  }
  updateThemeButtonText();
}

function updateThemeButtonText() {
  const btn = document.getElementById('btn-theme-audio');
  if (!btn) return;
  const isPlaying = !state.themeUserPaused && (state.themePlaying || (themeAudio && !themeAudio.paused));
  btn.textContent = `♪ overmono — welcome to leonida: ${isPlaying ? 'playing' : 'paused'}`;
  btn.classList.toggle('active', Boolean(isPlaying));
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildSetsFromVinyls(vinyls) {
  const groups = Object.entries(GIG_GROUP_DEFAULTS);
  return groups.map(([groupName, meta], idx) => {
    const matchingClips = vinyls.filter((v) => v.gigGroup === groupName);
    const primaryClip = matchingClips[0] || vinyls[idx % Math.max(1, vinyls.length)];
    return {
      id: `set-${idx + 1}`,
      index: `0${idx + 1}`,
      title: meta.venue.split('//')[0].trim(),
      venue: meta.venue,
      date: meta.date,
      story: meta.story,
      tracklist: meta.tracklist,
      clip: primaryClip,
      allClips: matchingClips
    };
  });
}

async function loadManifest() {
  try {
    const res = await fetch(`./src/data/driveManifest.json?t=${Date.now()}`);
    const data = await res.json();
    state.manifest = data;
    state.vinyls = (data.vinyls || []).map(enrichVinylRecord);
    state.photos = data.photos || [];
    state.sets = buildSetsFromVinyls(state.vinyls);
  } catch (err) {
    console.warn('[main] Could not load driveManifest.json:', err.message);
  }
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderApp() {
  const app = document.getElementById('app');
  const isInitialOpening = !state.hasPlayedOpeningReveal && state.viewMode === 'wheel' && state.activeSection === null;

  app.innerHTML = `
    <div class="mono-shell ${isInitialOpening ? 'is-initial-opening' : ''}" id="mono-shell">
      <header class="quiet-topbar">
        <div class="brand-wordmark" id="brand-home-trigger">
          easymanie <span>BLR</span>
        </div>
        <div class="topbar-actions">
          <button class="text-link-btn ${state.themePlaying && !state.themeUserPaused ? 'active' : ''}" id="btn-theme-audio" type="button" title="Toggle Overmono — Welcome to Leonida">
            ♪ overmono — welcome to leonida: ${state.themePlaying && !state.themeUserPaused ? 'playing' : 'play'}
          </button>
          <button class="text-link-btn ${state.viewMode === 'wheel' ? 'active' : ''}" id="btn-mode-wheel" type="button">
            wheel view
          </button>
          <button class="text-link-btn ${state.viewMode === 'all' ? 'active' : ''}" id="btn-mode-all" type="button">
            all view
          </button>
          <button class="text-link-btn" id="btn-sound-toggle" type="button">
            click: ${soundEngine.enabled ? 'on' : 'off'}
          </button>
        </div>
      </header>

      <div id="stage-mount" class="wheel-stage"></div>
    </div>
  `;

  if (isInitialOpening) {
    setTimeout(() => {
      state.hasPlayedOpeningReveal = true;
      document.getElementById('mono-shell')?.classList.remove('is-initial-opening');
    }, 2600);
  }

  document.getElementById('btn-theme-audio')?.addEventListener('click', () => {
    toggleThemeAudio();
  });

  document.getElementById('brand-home-trigger').addEventListener('click', () => {
    if (state.viewMode === 'wheel' && state.activeSection !== null) {
      transitionToHomeWheel();
    } else {
      activeCueToken++;
      soundEngine.stopLeadInCrackle();
      if (state.isVinylLoaded) {
        state.isVinylLoaded = false;
        state.isPlaying = false;
        state.cuePhase = 'idle';
        duckThemeForClipVideo(false, 1300);
      }
      state.viewMode = 'wheel';
      state.activeSection = null;
      renderApp();
    }
  });

  document.getElementById('btn-mode-wheel').addEventListener('click', () => {
    state.viewMode = 'wheel';
    renderApp();
  });

  document.getElementById('btn-mode-all').addEventListener('click', () => {
    state.viewMode = 'all';
    renderApp();
  });

  document.getElementById('btn-sound-toggle').addEventListener('click', (e) => {
    const on = soundEngine.toggleMute();
    e.currentTarget.textContent = `click: ${on ? 'on' : 'off'}`;
  });

  const stageMount = document.getElementById('stage-mount');
  if (state.viewMode === 'all') {
    stageMount.className = '';
    renderFullOrderedView(stageMount);
  } else {
    stageMount.className = 'wheel-stage';
    setupPersistentWorkspace(stageMount);
  }
}

/* ==========================================================================
   PERSISTENT WORKSPACE & 3-BEAT SLOW MORPH CHOREOGRAPHY
   ========================================================================== */
function setupPersistentWorkspace(stageMount) {
  if (wheelInstance) {
    wheelInstance.destroy();
    wheelInstance = null;
  }

  stageMount.innerHTML = `
    <div class="master-workspace" id="master-workspace">
      <div class="persistent-wheel-holder" id="persistent-wheel-holder"></div>
      <div class="dynamic-section-holder" id="dynamic-section-holder"></div>
    </div>
  `;

  wheelInstance = new VinylTurntableDeck({
    container: document.getElementById('persistent-wheel-holder'),
    items: ROOT_MENU_ITEMS,
    initialIndex: state.rootMenuIndex,
    onQuadrantChange: (idx) => {
      state.rootMenuIndex = idx;
    },
    onNumberSelect: (idx) => {
      state.rootMenuIndex = idx;
    },
    onCenterPress: (idx) => {
      if (state.isTransitioning) return;
      if (state.activeSection === null) {
        state.rootMenuIndex = idx;
        const chosen = ROOT_MENU_ITEMS[idx] || ROOT_MENU_ITEMS[0];
        transitionToSection(chosen.id);
      } else if (state.activeSection === 'clips') {
        if (!state.isVinylLoaded) {
          loadSelectedClipOntoTurntable();
        } else {
          handlePlayPause();
        }
      }
    },
    onCrateFlip: (dir) => {
      if (state.activeSection === 'clips' && state.vinyls.length) {
        stepCrateSelection(dir);
      }
    },
    onVinylScratch: (secondsDelta) => {
      scrubClipVideo(secondsDelta);
    },
    onVinylScratchEnd: () => {
      syncTurntableMode();
    }
  });
}

function getActiveVideoEl() {
  return document.getElementById('active-pulled-video');
}

function stepCrateSelection(dir) {
  const total = state.vinyls.length;
  if (!total) return;

  const wasLoaded = state.isVinylLoaded;
  activeCueToken++;
  soundEngine.stopLeadInCrackle();

  const oldVideo = getActiveVideoEl();
  if (oldVideo) {
    oldVideo.pause();
    oldVideo.playbackRate = 1.0;
    oldVideo.volume = 1.0;
  }

  state.clipIndex = (state.clipIndex + dir + total) % total;
  state.isVinylLoaded = false;
  state.isPlaying = false;
  state.cuePhase = 'idle';

  if (wasLoaded) {
    soundEngine.playNeedleLift();
    duckThemeForClipVideo(false, 1250);
  }

  updateCrateInPlace();
  syncTurntableMode();
}

function jumpToCrateIndex(idx) {
  const total = state.vinyls.length;
  if (!total) return;

  const wasLoaded = state.isVinylLoaded;
  activeCueToken++;
  soundEngine.stopLeadInCrackle();

  const oldVideo = getActiveVideoEl();
  if (oldVideo) {
    oldVideo.pause();
    oldVideo.playbackRate = 1.0;
    oldVideo.volume = 1.0;
  }

  state.clipIndex = ((idx % total) + total) % total;
  state.isVinylLoaded = false;
  state.isPlaying = false;
  state.cuePhase = 'idle';

  if (wasLoaded) {
    soundEngine.playNeedleLift();
    duckThemeForClipVideo(false, 1250);
  }

  updateCrateInPlace();
  syncTurntableMode();
}

function syncTurntableMode() {
  if (!wheelInstance) return;
  const activeClip = state.vinyls[state.clipIndex] || state.vinyls[0];
  wheelInstance.setMorphStage(3, {
    activeVinyl: activeClip,
    isVinylLoaded: state.isVinylLoaded,
    isPlaying: state.isPlaying,
    cuePhase: state.cuePhase
  });
}

async function transitionToSection(sectionId) {
  if (state.isTransitioning) return;
  const workspace = document.getElementById('master-workspace');
  const wheelHolder = document.getElementById('persistent-wheel-holder');
  const sectionHolder = document.getElementById('dynamic-section-holder');
  if (!workspace || !wheelHolder || !sectionHolder) return;

  const foundIdx = ROOT_MENU_ITEMS.findIndex((i) => i.id === sectionId);
  if (foundIdx !== -1) state.rootMenuIndex = foundIdx;
  state.activeSection = sectionId;
  state.isVinylLoaded = false;
  state.isPlaying = false;
  state.isTransitioning = true;

  if (sectionId === 'clips') {
    const activeClip = state.vinyls[state.clipIndex] || state.vinyls[0];

    renderSectionIntoHolder(sectionHolder, 'clips');

    // BEAT 1 (0ms -> 950ms): Stay dead center at full 440px size; slowly morph click-wheel into vinyl disc
    soundEngine.playVinylLoad(true);
    wheelInstance.setMorphStage(1, { activeVinyl: activeClip });
    await wait(950);

    // BEAT 2 (950ms -> 1750ms): Still dead center at full 440px size; slowly introduce the cue / tonearm
    soundEngine.playWheelTick(1.8);
    wheelInstance.setMorphStage(2, { activeVinyl: activeClip });
    await wait(800);

    // BEAT 3 (1750ms -> 2800ms): Smoothly shrink & glide turntable to the left while expanding the Vinyl Crate on the right
    wheelInstance.setMorphStage(3, {
      activeVinyl: activeClip,
      isVinylLoaded: false,
      isPlaying: false
    });
    workspace.classList.add('clips-stage-3-docked');
    await wait(1050);

    state.isTransitioning = false;
  } else {
    wheelHolder.classList.add('phased-out');
    await wait(340);

    renderSectionIntoHolder(sectionHolder, sectionId);
    workspace.classList.add('solo-section-open');
    await wait(550);

    state.isTransitioning = false;
  }
}

async function transitionToHomeWheel() {
  if (state.isTransitioning) return;
  const workspace = document.getElementById('master-workspace');
  const wheelHolder = document.getElementById('persistent-wheel-holder');
  const sectionHolder = document.getElementById('dynamic-section-holder');
  if (!workspace || !wheelHolder || !sectionHolder) return;

  const wasClips = state.activeSection === 'clips';
  const wasLoaded = state.isVinylLoaded;
  activeCueToken++;
  soundEngine.stopLeadInCrackle();

  state.isTransitioning = true;
  const v = getActiveVideoEl();
  if (v) {
    v.pause();
    v.playbackRate = 1.0;
    v.volume = 1.0;
  }
  state.isVinylLoaded = false;
  state.isPlaying = false;
  state.cuePhase = 'idle';

  if (wasLoaded || (themeAudio && themeAudio.paused && !state.themeUserPaused)) {
    if (wasLoaded) soundEngine.playNeedleLift();
    duckThemeForClipVideo(false, 1350);
  }

  if (wasClips && wheelInstance) {
    workspace.classList.remove('clips-stage-3-docked');
    wheelInstance.setMorphStage(2);
    await wait(950);

    wheelInstance.setMorphStage(1);
    await wait(600);

    wheelInstance.setMorphStage(0);
    sectionHolder.innerHTML = '';
    state.activeSection = null;
    await wait(700);

    state.isTransitioning = false;
  } else {
    workspace.classList.remove('solo-section-open');
    await wait(380);
    sectionHolder.innerHTML = '';
    state.activeSection = null;
    wheelHolder.classList.remove('phased-out');
    if (wheelInstance) wheelInstance.setMorphStage(0);
    await wait(350);
    state.isTransitioning = false;
  }
}

function renderSectionIntoHolder(sectionHolder, sectionId) {
  const currentMeta = ROOT_MENU_ITEMS.find((i) => i.id === sectionId) || ROOT_MENU_ITEMS[0];

  if (sectionId === 'clips') {
    sectionHolder.innerHTML = `
      <div class="clips-crate-column">
        <div class="crate-top-nav">
          <span>02 / my clips — flip crate up & down (${state.vinyls.length} vinyls)</span>
          <button class="screen-back-btn" id="screen-back-btn" type="button">‹ morph back to wheel</button>
        </div>
        <div id="clips-dynamic-mount">${buildClipsHtml()}</div>
      </div>
    `;
    bindClipsEvents(sectionHolder.querySelector('#clips-dynamic-mount'));
  } else {
    sectionHolder.innerHTML = `
      <div class="ipod-screen-container">
        <div class="ipod-screen">
          <div class="screen-titlebar">
            <span>${currentMeta.index} / ${currentMeta.label}</span>
            <button class="screen-back-btn" id="screen-back-btn" type="button">‹ wheel</button>
          </div>
          <div id="section-content-mount"></div>
        </div>
      </div>
    `;
    const contentMount = sectionHolder.querySelector('#section-content-mount');
    if (sectionId === 'about') {
      contentMount.innerHTML = buildAboutHtml();
      bindAboutEvents(contentMount);
    } else if (sectionId === 'sets') {
      contentMount.innerHTML = buildSetsHtml();
      bindSetsEvents(contentMount);
    } else if (sectionId === 'playlists') {
      renderPlaylistsInner(contentMount);
    }
  }

  sectionHolder.querySelector('#screen-back-btn')?.addEventListener('click', () => {
    soundEngine.playCuePadClick(780);
    transitionToHomeWheel();
  });
}

function enableAnalogVinylPitchMode(videoEl) {
  if (!videoEl) return;
  // Disable time-stretching pitch lock so motor spin-up & braking bend pitch + speed together like real 12" wax!
  if ('preservesPitch' in videoEl) videoEl.preservesPitch = false;
  if ('webkitPreservesPitch' in videoEl) videoEl.webkitPreservesPitch = false;
  if ('mozPreservesPitch' in videoEl) videoEl.mozPreservesPitch = false;
}

function rampVideoMotor(videoEl, { fromRate, toRate, fromVol, toVol, durationMs, token }) {
  if (!videoEl || durationMs <= 0) return Promise.resolve();
  enableAnalogVinylPitchMode(videoEl);

  const startTime = performance.now();
  const isSpinUp = toRate >= fromRate;

  return new Promise((resolve) => {
    const tick = (now) => {
      if (token !== activeCueToken) {
        resolve(false);
        return;
      }
      const p = Math.min(1, (now - startTime) / durationMs);
      // Direct-drive torque curve on spin-up; smooth electronic motor brake curve on spin-down
      const eased = isSpinUp ? 1 - Math.pow(1 - p, 2.35) : Math.pow(p, 1.45);

      const nextRate = Math.max(0.12, Math.min(2.0, fromRate + (toRate - fromRate) * eased));
      const nextVol = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * eased));

      try {
        videoEl.playbackRate = nextRate;
      } catch {
        // ignore if browser clamps extreme low rate
      }
      videoEl.volume = nextVol;

      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        resolve(true);
      }
    };
    requestAnimationFrame(tick);
  });
}

async function loadSelectedClipOntoTurntable() {
  const activeClip = state.vinyls[state.clipIndex];
  if (!activeClip) return;

  const token = ++activeCueToken;
  soundEngine.stopLeadInCrackle();

  // BEAT A (0ms): Fade Overmono smoothly out over ~1.15s while pulling 12" out of paper sleeve
  state.isVinylLoaded = true;
  state.isPlaying = false;
  state.cuePhase = 'placing';

  duckThemeForClipVideo(true, 1150);
  soundEngine.playSleeveSlide(0.38);

  const v = getActiveVideoEl();
  if (v) {
    v.pause();
    if (!v.src || !v.src.includes(activeClip.id)) {
      v.src = activeClip.localUrl;
      v.load();
    }
    enableAnalogVinylPitchMode(v);
    v.muted = state.isMuted;
    v.volume = 0;
    try {
      v.currentTime = 0;
    } catch {
      // ignore if metadata still loading
    }
  }

  updateCrateInPlace();
  syncTurntableMode();

  // BEAT B (460ms): Heavy 180g wax settles onto the rubber slipmat & brass center spindle
  await wait(460);
  if (token !== activeCueToken) return;
  soundEngine.playPlatterSettle();

  // BEAT C (860ms): Swing tonearm out over the outer lead-in rim while Overmono melts into silence
  await wait(400);
  if (token !== activeCueToken) return;
  state.cuePhase = 'cueing';
  soundEngine.playTonearmCueLever(true);
  updateCrateInPlace();
  syncTurntableMode();

  // BEAT D (1240ms): Overmono is out — lower stylus into the lead-in groove (cartridge thump + warm crackle)
  await wait(380);
  if (token !== activeCueToken) return;
  state.cuePhase = 'lead-in';
  soundEngine.playNeedleDropAndLeadIn(0.86);
  updateCrateInPlace();
  syncTurntableMode();

  // Let the stylus & warm vinyl dust crackle breathe for a natural beat before engaging platter torque
  await wait(380);
  if (token !== activeCueToken) return;

  // BEAT E (1620ms -> 2160ms): Engage direct-drive motor START — pitch & platter accelerate 0 -> 33⅓ RPM!
  state.cuePhase = 'spinning-up';
  state.isPlaying = true;
  soundEngine.playStartStopButton();
  updateCrateInPlace();
  syncTurntableMode();

  const liveVideo = getActiveVideoEl();
  if (liveVideo) {
    enableAnalogVinylPitchMode(liveVideo);
    liveVideo.muted = state.isMuted;
    try {
      liveVideo.playbackRate = 0.26;
    } catch {
      // ignore
    }
    liveVideo.volume = 0.18;

    await liveVideo.play().catch(() => {
      liveVideo.muted = true;
      state.isMuted = true;
      return liveVideo.play().catch(() => {});
    });

    if (token !== activeCueToken) return;

    await rampVideoMotor(liveVideo, {
      fromRate: 0.26,
      toRate: 1.0,
      fromVol: 0.18,
      toVol: 1.0,
      durationMs: 540,
      token
    });
    if (token !== activeCueToken) return;

    liveVideo.playbackRate = 1.0;
    liveVideo.volume = 1.0;
  }

  state.cuePhase = 'playing';
  updateCrateInPlace();
  syncTurntableMode();
}

async function unloadClipFromTurntable() {
  const token = ++activeCueToken;
  soundEngine.stopLeadInCrackle();

  const v = getActiveVideoEl();
  if (v && !v.paused) {
    state.isPlaying = false;
    state.cuePhase = 'lifting';
    soundEngine.playStartStopButton();
    updateCrateInPlace();
    syncTurntableMode();

    await rampVideoMotor(v, {
      fromRate: v.playbackRate || 1.0,
      toRate: 0.24,
      fromVol: v.volume ?? 1.0,
      toVol: 0.06,
      durationMs: 240,
      token
    });
    if (token !== activeCueToken) return;
  }

  if (v) {
    v.pause();
    v.playbackRate = 1.0;
    v.volume = 1.0;
  }

  soundEngine.playNeedleLift();
  state.isVinylLoaded = false;
  state.isPlaying = false;
  state.cuePhase = 'idle';
  updateCrateInPlace();
  syncTurntableMode();

  // Brief room breath after returning record to crate, then fade Overmono smoothly back in
  await wait(280);
  if (token !== activeCueToken) return;
  duckThemeForClipVideo(false, 1350);
}

function scrubClipVideo(secondsDelta) {
  const v = getActiveVideoEl();
  if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return;
  v.currentTime = Math.max(0, Math.min(v.duration - 0.05, v.currentTime + secondsDelta));
}

async function handlePlayPause() {
  // Ignore accidental second clicks while record is mid-placement / mid-cueing
  if (['placing', 'cueing', 'lead-in', 'lifting'].includes(state.cuePhase)) {
    return;
  }

  const v = getActiveVideoEl();
  if (!v) return;

  const token = ++activeCueToken;
  soundEngine.stopLeadInCrackle();

  if (v.paused || !state.isPlaying) {
    // Technics START: brief groove crackle + direct-drive motor torque spin-up
    soundEngine.playStartStopButton();
    soundEngine.playNeedleDropAndLeadIn(0.35);
    state.isPlaying = true;
    state.cuePhase = 'spinning-up';
    updateCrateInPlace();
    syncTurntableMode();

    enableAnalogVinylPitchMode(v);
    try {
      v.playbackRate = 0.28;
    } catch {
      // ignore
    }
    v.volume = 0.22;
    await v.play().catch(() => {});
    if (token !== activeCueToken) return;

    await rampVideoMotor(v, {
      fromRate: 0.28,
      toRate: 1.0,
      fromVol: 0.22,
      toVol: 1.0,
      durationMs: 440,
      token
    });
    if (token !== activeCueToken) return;

    v.playbackRate = 1.0;
    v.volume = 1.0;
    state.cuePhase = 'playing';
    updateCrateInPlace();
    syncTurntableMode();
  } else {
    // Technics STOP: electronic motor brake spin-down
    soundEngine.playStartStopButton();
    state.isPlaying = false;
    state.cuePhase = 'braking';
    updateCrateInPlace();
    syncTurntableMode();

    await rampVideoMotor(v, {
      fromRate: v.playbackRate || 1.0,
      toRate: 0.24,
      fromVol: v.volume ?? 1.0,
      toVol: 0.05,
      durationMs: 310,
      token
    });
    if (token !== activeCueToken) return;

    v.pause();
    v.playbackRate = 1.0;
    v.volume = 1.0;
    state.cuePhase = 'paused';
    updateCrateInPlace();
    syncTurntableMode();
  }
}

/* ==========================================================================
   SECTION 02: UP-TO-DOWN 3D CRATE OF ACTUAL ROUND 12" VINYL DISCS
   ========================================================================== */
function computeCrateOffset(idx, activeIdx, total) {
  let diff = idx - activeIdx;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  if (diff < -2 || diff > 5) return 'hidden';
  return String(diff);
}

function getFillerMeaningText(clip) {
  return (
    clip.story +
    ' [Filler note: Placeholder text for what this specific gig moment meant to me — how the floor reacted, why this blend mattered in that room, and the energy in the booth.]'
  );
}

function buildClipsHtml() {
  const total = state.vinyls.length;
  const activeClip = state.vinyls[state.clipIndex] || state.vinyls[0];
  if (!activeClip) {
    return `<div class="section-body">Syncing vinyl crate from Google Drive...</div>`;
  }

  // Render all 21 pure round 12" Vinyl Discs (zero rectangular boxes on the discs!)
  const allDiscsHtml = state.vinyls
    .map((item, idx) => {
      const offsetStr = computeCrateOffset(idx, state.clipIndex, total);
      const isFront = idx === state.clipIndex;
      const isLoaded = isFront && state.isVinylLoaded;

      return `
        <div
          class="vinyl-record-unit ${isLoaded ? 'is-loaded-on-turntable' : ''}"
          data-offset="${offsetStr}"
          data-vinyl-idx="${idx}"
        >
          <div class="crate-vinyl-disc-body">
            <div class="disc-wax-sheen"></div>
            <span class="disc-top-rim-tag">${item.catalogNo} • ${item.bpm} BPM</span>

            <div class="disc-center-label-window">
              <video
                src="${item.localUrl}#t=0.5"
                playsinline
                loop
                muted
                preload="metadata"
              ></video>
              <span class="disc-spindle-hole"></span>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="clips-crate-wrapper ${state.isVinylLoaded ? 'is-vinyl-pulled' : ''}" id="clips-crate-wrapper">
      <!-- 1A. Big Pulled-Up Video Stage (Expands when any Vinyl is Pulled Up from the Crate!) -->
      <div class="pulled-vinyl-video-stage" id="pulled-vinyl-video-stage" data-cue-state="playing">
        <div class="pulled-video-topbar">
          <span id="pulled-video-title">
            ● playing vinyl ${String(state.clipIndex + 1).padStart(2, '0')} // ${activeClip.blendSub} (${activeClip.bpm} BPM)
          </span>
          <button class="screen-back-btn" id="btn-put-back-crate" type="button">
            ▾ put vinyl back in crate
          </button>
        </div>
        <div class="pulled-video-viewport">
          <video
            id="active-pulled-video"
            src="${activeClip.localUrl}"
            playsinline
            loop
            ${state.isMuted ? 'muted' : ''}
            preload="metadata"
          ></video>
        </div>
      </div>

      <!-- 1B. Up-to-Down 3D Crate of Pure Round 12" Vinyl Discs + Plain Side Text -->
      <div class="vinyl-crate-bin" id="vinyl-crate-bin" title="Scroll up & down or drag vertically to flip through vinyls">
        <div class="crate-3d-stack" id="crate-3d-stack">
          ${allDiscsHtml}
        </div>
        <aside class="crate-side-note">
          <strong id="crate-counter-text">vinyl ${String(state.clipIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}</strong>
          <span id="crate-side-clip-name" style="color:var(--fg)">${activeClip.blendSub}</span>
          <span>scroll up / down to flip crate ↕</span>
          <span style="color:var(--fg-dim)">click front vinyl to pull up video ▲</span>
        </aside>
      </div>

      <!-- Crate Flipping & Quick Record Number Bar -->
      <div class="crate-controls-strip">
        <div style="display:flex;gap:10px;align-items:center">
          <button class="text-link-btn" id="btn-crate-prev" type="button">↑ prev vinyl</button>
          <button class="text-link-btn active" id="btn-crate-load" type="button">
            ${state.isVinylLoaded ? '▾ put vinyl back in crate' : 'pull up vinyl & play video ▲'}
          </button>
          <button class="text-link-btn" id="btn-crate-next" type="button">↓ next vinyl</button>
        </div>

        <div class="crate-index-pills" id="crate-index-pills">
          ${state.vinyls
            .map(
              (v, idx) => `
            <button
              class="crate-idx-pill ${idx === state.clipIndex ? 'active' : ''}"
              data-jump-idx="${idx}"
              type="button"
              title="${v.blendSub}"
            >
              ${String(idx + 1).padStart(2, '0')}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <!-- 2. Below the Crate / Video: What This Clip Means to Me (Filler Text for Now) -->
      <div class="crate-meaning-below">
        <div class="meaning-below-header">
          <span id="meaning-kicker-left">what this clip means to me // ${activeClip.catalogNo}</span>
          <span id="meaning-kicker-right">${activeClip.blendSub} (${activeClip.bpm} BPM)</span>
        </div>

        <h3 class="meaning-below-title" id="meaning-below-title">“${activeClip.meaningTitle}”</h3>
        <p class="meaning-below-body" id="meaning-below-body">${getFillerMeaningText(activeClip)}</p>

        <div class="thin-progress-track" id="clip-progress-track" title="Click to seek or spin the left turntable to scratch">
          <div class="thin-progress-fill" id="clip-progress-fill"></div>
        </div>

        <div class="meaning-transport-row">
          <span id="clip-time-readout">
            ${
              state.isVinylLoaded
                ? '00:00 / 00:00 — spin left turntable to scratch fwd / back'
                : 'scroll crate up/down to browse — click front vinyl to pull up big video'
            }
          </span>
          <div style="display:flex;gap:12px">
            <button class="text-link-btn" id="btn-clip-rew" type="button">‹‹ scratch back</button>
            <button class="text-link-btn active" id="btn-clip-play" type="button">
              ${state.isVinylLoaded ? (state.isPlaying ? 'pause' : 'play') : 'pull up & play'}
            </button>
            <button class="text-link-btn" id="btn-clip-fwd" type="button">scratch fwd ››</button>
            <button class="text-link-btn" id="btn-clip-mute" type="button">
              ${state.isMuted ? 'unmute' : 'mute'}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Updates `data-offset`, pulled-up video state, and below-crate meaning text in-place
 * without destroying the DOM, so both the 3D up-to-down flip and the big video pull-up animate at 60fps!
 */
function updateCrateInPlace() {
  const total = state.vinyls.length;
  const activeClip = state.vinyls[state.clipIndex];
  if (!activeClip) return;

  const wrapper = document.getElementById('clips-crate-wrapper');
  if (wrapper) {
    wrapper.classList.toggle('is-vinyl-pulled', state.isVinylLoaded);
  }

  const stageEl = document.getElementById('pulled-vinyl-video-stage');
  if (stageEl) {
    if (state.cuePhase === 'placing' || state.cuePhase === 'cueing') {
      stageEl.dataset.cueState = 'cueing';
    } else if (state.cuePhase === 'lead-in') {
      stageEl.dataset.cueState = 'lead-in';
    } else {
      stageEl.dataset.cueState = 'playing';
    }
  }

  const vinylNum = String(state.clipIndex + 1).padStart(2, '0');
  const pulledTitle = document.getElementById('pulled-video-title');
  if (pulledTitle) {
    let statusPrefix = state.isPlaying ? '● playing' : 'paused';
    if (state.cuePhase === 'placing') statusPrefix = '◌ placing on platter';
    else if (state.cuePhase === 'cueing') statusPrefix = '◌ cueing tonearm';
    else if (state.cuePhase === 'lead-in') statusPrefix = '◌ dropping stylus';
    else if (state.cuePhase === 'spinning-up') statusPrefix = '◐ spinning up 33⅓ rpm';
    else if (state.cuePhase === 'braking') statusPrefix = '◑ motor braking';
    pulledTitle.textContent = `${statusPrefix} — vinyl ${vinylNum} // ${activeClip.blendSub} (${activeClip.bpm} BPM)`;
  }

  document.querySelectorAll('.vinyl-record-unit').forEach((unit) => {
    const idx = parseInt(unit.dataset.vinylIdx, 10);
    const offsetStr = computeCrateOffset(idx, state.clipIndex, total);
    unit.dataset.offset = offsetStr;
    const isFront = idx === state.clipIndex;
    const isLoaded = isFront && state.isVinylLoaded;
    unit.classList.toggle('is-loaded-on-turntable', isLoaded);

    const lipAction = unit.querySelector('[data-lip-action]');
    if (lipAction) {
      lipAction.textContent = isLoaded
        ? state.isPlaying
          ? '● playing on platter'
          : 'paused on platter'
        : 'click disc to pull up video ▲';
    }
  });

  const counterEl = document.getElementById('crate-counter-text');
  if (counterEl) {
    counterEl.textContent = `vinyl ${String(state.clipIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }
  const sideNameEl = document.getElementById('crate-side-clip-name');
  if (sideNameEl) {
    sideNameEl.textContent = activeClip.blendSub;
  }

  document.querySelectorAll('.crate-idx-pill').forEach((pill) => {
    const idx = parseInt(pill.dataset.jumpIdx, 10);
    pill.classList.toggle('active', idx === state.clipIndex);
  });

  const loadBtn = document.getElementById('btn-crate-load');
  if (loadBtn) {
    loadBtn.textContent = state.isVinylLoaded ? '▾ put vinyl back in crate' : 'pull up vinyl & play video ▲';
  }

  const playBtn = document.getElementById('btn-clip-play');
  if (playBtn) {
    playBtn.textContent = state.isVinylLoaded ? (state.isPlaying ? 'pause' : 'play') : 'pull up & play';
  }

  const kLeft = document.getElementById('meaning-kicker-left');
  const kRight = document.getElementById('meaning-kicker-right');
  const titleEl = document.getElementById('meaning-below-title');
  const bodyEl = document.getElementById('meaning-below-body');
  const timeEl = document.getElementById('clip-time-readout');
  const fillEl = document.getElementById('clip-progress-fill');

  if (kLeft) kLeft.textContent = `what this clip means to me // ${activeClip.catalogNo}`;
  if (kRight) kRight.textContent = `${activeClip.blendSub} (${activeClip.bpm} BPM)`;
  if (titleEl) titleEl.textContent = `“${activeClip.meaningTitle}”`;
  if (bodyEl) bodyEl.textContent = getFillerMeaningText(activeClip);
  if (!state.isVinylLoaded) {
    if (timeEl) timeEl.textContent = 'scroll crate up/down to browse — click front vinyl to pull up big video';
    if (fillEl) fillEl.style.width = '0%';
  } else if (timeEl) {
    if (state.cuePhase === 'placing') {
      timeEl.textContent = 'fading overmono — settling 12" vinyl onto slipmat...';
    } else if (state.cuePhase === 'cueing') {
      timeEl.textContent = 'swinging tonearm over outer lead-in groove...';
    } else if (state.cuePhase === 'lead-in') {
      timeEl.textContent = 'stylus down in lead-in groove — warm surface crackle...';
    } else if (state.cuePhase === 'spinning-up') {
      timeEl.textContent = 'engaging direct-drive motor — catching 33⅓ rpm quartz lock...';
    }
  }
}

function bindClipsEvents(scope) {
  if (!scope) return;
  const crateBin = scope.querySelector('#vinyl-crate-bin');
  const fill = scope.querySelector('#clip-progress-fill');
  const timeEl = scope.querySelector('#clip-time-readout');
  const pulledVideo = scope.querySelector('#active-pulled-video');

  if (pulledVideo) {
    pulledVideo.addEventListener('timeupdate', () => {
      if (!state.isVinylLoaded) return;
      if (fill && Number.isFinite(pulledVideo.duration) && pulledVideo.duration > 0) {
        fill.style.width = `${((pulledVideo.currentTime / pulledVideo.duration) * 100).toFixed(1)}%`;
      }
      if (timeEl && Number.isFinite(pulledVideo.duration)) {
        timeEl.textContent = `${formatTime(pulledVideo.currentTime)} / ${formatTime(pulledVideo.duration)} — spin left turntable to scratch`;
      }
    });
  }

  scope.querySelector('#btn-put-back-crate')?.addEventListener('click', () => {
    unloadClipFromTurntable();
  });

  scope.querySelectorAll('.vinyl-record-unit').forEach((unit) => {
    const idx = parseInt(unit.dataset.vinylIdx, 10);
    unit.addEventListener('click', () => {
      if (idx === state.clipIndex) {
        if (!state.isVinylLoaded) {
          loadSelectedClipOntoTurntable();
        } else {
          handlePlayPause();
        }
      } else {
        soundEngine.playWheelTick(1.4);
        jumpToCrateIndex(idx);
      }
    });
  });

  // Up-to-Down Mouse Wheel / Trackpad Scrolling on the Crate
  if (crateBin) {
    let wheelAccum = 0;
    crateBin.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        wheelAccum += e.deltaY;
        const THRESHOLD = 36;
        while (Math.abs(wheelAccum) >= THRESHOLD) {
          const dir = wheelAccum > 0 ? 1 : -1;
          wheelAccum -= dir * THRESHOLD;
          soundEngine.playWheelTick(1.3);
          stepCrateSelection(dir);
        }
      },
      { passive: false }
    );

    // Up-to-Down Vertical Dragging (like pulling records forward/down with your fingers)
    let isDraggingCrate = false;
    let dragStartY = 0;
    crateBin.addEventListener('pointerdown', (e) => {
      isDraggingCrate = true;
      dragStartY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!isDraggingCrate) return;
      const dy = e.clientY - dragStartY;
      if (Math.abs(dy) >= 34) {
        const dir = dy > 0 ? 1 : -1;
        dragStartY = e.clientY;
        soundEngine.playWheelTick(1.3);
        stepCrateSelection(dir);
      }
    });
    window.addEventListener('pointerup', () => {
      isDraggingCrate = false;
    });
  }

  scope.querySelector('#btn-crate-prev')?.addEventListener('click', () => {
    soundEngine.playWheelTick(1.2);
    stepCrateSelection(-1);
  });

  scope.querySelector('#btn-crate-next')?.addEventListener('click', () => {
    soundEngine.playWheelTick(1.2);
    stepCrateSelection(1);
  });

  scope.querySelector('#btn-crate-load')?.addEventListener('click', () => {
    if (state.isVinylLoaded) {
      unloadClipFromTurntable();
    } else {
      loadSelectedClipOntoTurntable();
    }
  });

  scope.querySelectorAll('[data-jump-idx]').forEach((pill) => {
    pill.addEventListener('click', () => {
      const idx = parseInt(pill.dataset.jumpIdx, 10);
      soundEngine.playWheelTick(1.2);
      jumpToCrateIndex(idx);
    });
  });

  scope.querySelector('#btn-clip-play')?.addEventListener('click', () => {
    if (!state.isVinylLoaded) {
      loadSelectedClipOntoTurntable();
    } else {
      handlePlayPause();
    }
  });

  scope.querySelector('#btn-clip-rew')?.addEventListener('click', () => {
    soundEngine.playVinylScrubGrain(-18);
    scrubClipVideo(-3.0);
  });

  scope.querySelector('#btn-clip-fwd')?.addEventListener('click', () => {
    soundEngine.playVinylScrubGrain(18);
    scrubClipVideo(3.0);
  });

  scope.querySelector('#btn-clip-mute')?.addEventListener('click', (e) => {
    state.isMuted = !state.isMuted;
    const v = getActiveVideoEl();
    if (v) v.muted = state.isMuted;
    e.currentTarget.textContent = state.isMuted ? 'unmute' : 'mute';
  });

  const track = scope.querySelector('#clip-progress-track');
  if (track) {
    track.addEventListener('pointerdown', (e) => {
      const v = getActiveVideoEl();
      if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      v.currentTime = ratio * v.duration;
    });
  }
}

/* ==========================================================================
   SECTION 01, 03, 04 BUILDERS
   ========================================================================== */
function buildAboutHtml() {
  const photo = state.photos[state.photoIndex] || state.photos[0];
  const photoSrc = photo ? (photo.hasLocalPhoto ? photo.localUrl : photo.driveThumbUrl) : '';

  return `
    <div class="section-body">
      <h1 class="about-lead">
        Fast-paced, spunky, absolutely given to the rhythm — energetic without needing drugs.
      </h1>
      ${ARTIST_PROFILE.manifesto.map((p) => `<p class="about-copy">${p}</p>`).join('')}

      <div class="hairline-grid">
        ${ARTIST_PROFILE.stats
          .map(
            (s) => `
          <div class="hairline-cell">
            <div class="cell-kicker">${s.label}</div>
            <div class="cell-val">${s.value}</div>
          </div>
        `
          )
          .join('')}
      </div>

      ${
        photo
          ? `
        <div class="press-stills-strip">
          <div class="still-viewer">
            <img src="${photoSrc}" alt="${photo.caption}" />
          </div>
          <div class="still-meta-bar">
            <span>still ${state.photoIndex + 1} / ${state.photos.length} — ${photo.caption}</span>
            <div style="display:flex;gap:14px">
              <button class="text-link-btn" data-still-step="-1" type="button">‹ prev</button>
              <button class="text-link-btn" data-still-step="1" type="button">next ›</button>
              <a class="text-link-btn" href="${photo.driveDownloadUrl}" target="_blank" rel="noopener">download ↗</a>
            </div>
          </div>
        </div>
      `
          : ''
      }

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;padding-top:8px;border-top:1px solid var(--line);font-size:0.78rem">
        <span style="color:var(--fg-muted)">rider: ${ARTIST_PROFILE.techRider.decks} + ${ARTIST_PROFILE.techRider.mixer}</span>
        <div style="display:flex;gap:16px">
          <a class="text-link-btn active" href="${ARTIST_PROFILE.socials.bookingEmail}">book easymanie ↗</a>
          <a class="text-link-btn" href="${ARTIST_PROFILE.socials.instagram}" target="_blank" rel="noopener">instagram ↗</a>
        </div>
      </div>
    </div>
  `;
}

function bindAboutEvents(scope) {
  scope.querySelectorAll('[data-still-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = parseInt(btn.dataset.stillStep, 10);
      state.photoIndex = (state.photoIndex + step + state.photos.length) % state.photos.length;
      scope.innerHTML = buildAboutHtml();
      bindAboutEvents(scope);
    });
  });
}

function buildSetsHtml() {
  const activeSet = state.sets[state.setIndex] || state.sets[0];
  if (!activeSet) return `<div class="section-body">No sets available.</div>`;

  return `
    <div class="sets-layout">
      <div class="set-selector-tabs">
        ${state.sets
          .map(
            (s, idx) => `
          <button class="set-tab ${idx === state.setIndex ? 'active' : ''}" data-set-idx="${idx}" type="button">
            ${s.index} — ${s.title}
          </button>
        `
          )
          .join('')}
      </div>

      <div class="set-content-grid">
        <div class="set-main-col">
          ${
            activeSet.clip
              ? `
            <div class="set-video-box">
              <video src="${activeSet.clip.localUrl}" controls playsinline preload="metadata"></video>
            </div>
          `
              : ''
          }
          <div style="font-size:0.76rem;color:var(--fg-muted)">
            ${activeSet.venue} • ${activeSet.date}
          </div>
          <h3 class="set-story-title">why I loved this gig</h3>
          <p class="set-story-text">${activeSet.story}</p>
        </div>

        <div class="set-tracklist-col">
          <div class="tracklist-heading">side tracklist (${activeSet.tracklist.length} selections)</div>
          <div>
            ${activeSet.tracklist
              .map(
                (t) => `
              <div class="mono-track-row">
                <div>
                  <div>${t.title}</div>
                  <div style="font-size:0.74rem;color:var(--fg-muted)">${t.artist}</div>
                </div>
                <span style="font-size:0.74rem;color:var(--fg-muted)">${t.bpm}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindSetsEvents(scope) {
  const setVid = scope.querySelector('.set-video-box video');
  if (setVid) {
    setVid.addEventListener('play', () => duckThemeForClipVideo(true, 950));
    setVid.addEventListener('pause', () => {
      if (!setVid.seeking) duckThemeForClipVideo(false, 1200);
    });
    setVid.addEventListener('ended', () => duckThemeForClipVideo(false, 1200));
  }

  scope.querySelectorAll('[data-set-idx]').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.setIndex = parseInt(tab.dataset.setIdx, 10);
      soundEngine.playWheelTick(1.2);
      scope.innerHTML = buildSetsHtml();
      bindSetsEvents(scope);
    });
  });
}

async function renderPlaylistsInner(container) {
  if (!container) return;
  if (!state.spotifyData) {
    state.spotifyData = await getSpotifyTelemetry();
  }
  if (!state.recommendation) {
    state.recommendation = await askTheSelector({ query: '', genreId: 'all' });
  }

  const sp = state.spotifyData;
  const publicPlaylists = (sp.playlists || []).filter((pl) => pl.public !== false);
  const tracksToList = sp.recentTracks?.length ? sp.recentTracks : SELECTOR_CRATE;

  if (!state.activeSpotifyTrack) {
    state.activeSpotifyTrack = sp.nowPlaying || tracksToList[0] || SELECTOR_CRATE[0];
  }
  if (!state.activeSpotifyPlaylistId && publicPlaylists.length > 0) {
    state.activeSpotifyPlaylistId = publicPlaylists[0].id;
  }

  const activeTrack = state.activeSpotifyTrack;
  const activePlaylistId = state.activeSpotifyPlaylistId;
  const rec = state.recommendation;

  const usePlaylistEmbed = state.spotifyEmbedType === 'playlist' && Boolean(activePlaylistId);
  const embedUrl = usePlaylistEmbed
    ? `https://open.spotify.com/embed/playlist/${activePlaylistId}?utm_source=generator&theme=0`
    : `https://open.spotify.com/embed/track/${activeTrack.spotifyTrackId || activeTrack.id}?utm_source=generator&theme=0`;

  const isMixerTab = state.playlistViewTab === 'mixer';

  container.innerHTML = `
    <div class="playlist-mode-tabs">
      <button
        class="playlist-mode-tab ${!isMixerTab ? 'active' : ''}"
        data-pl-tab="library"
        type="button"
      >
        <span>01 // spotify library & selector</span>
        <span style="font-size:0.7rem;opacity:0.75">primary view</span>
      </button>
      <button
        class="playlist-mode-tab ${isMixerTab ? 'active' : ''}"
        data-pl-tab="mixer"
        type="button"
      >
        <span>02 // club mixer console (mix my playlists)</span>
        <span style="font-size:0.7rem;opacity:0.75">2-deck web audio ↗</span>
      </button>
    </div>
    <div id="playlist-tab-body"></div>
  `;

  container.querySelectorAll('[data-pl-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const nextTab = tabBtn.dataset.plTab;
      if (state.playlistViewTab === nextTab) return;
      soundEngine.playCuePadClick(740);
      state.playlistViewTab = nextTab;
      renderPlaylistsInner(container);
    });
  });

  const tabBody = container.querySelector('#playlist-tab-body');
  if (isMixerTab) {
    renderPlaylistClubMixer(tabBody, {
      playlists: publicPlaylists,
      fallbackTracks: tracksToList,
      onAudioStart: () => duckThemeForClipVideo(true)
    });
    return;
  }

  tabBody.innerHTML = `
    <div class="playlists-grid">
      <div class="playlist-col">
        <div class="tracklist-heading" style="display:flex;justify-content:space-between;align-items:center">
          <span>spotify — ${sp.status === 'CONNECTED' ? 'live library connected' : 'rotation & setup'}</span>
          ${
            sp.status === 'CONNECTED'
              ? `<a class="text-link-btn" href="https://open.spotify.com" target="_blank" rel="noopener">Spotify ↗</a>`
              : `<a class="text-link-btn active" href="${sp.loginUrl}">connect spotify ↗</a>`
          }
        </div>

        ${
          sp.status !== 'CONNECTED' && sp.message
            ? `
          <div style="border:1px solid var(--line-strong);padding:10px 12px;font-size:0.74rem;color:var(--fg-muted);line-height:1.5">
            ${sp.message}
          </div>
        `
            : ''
        }

        <div style="border:1px solid var(--line);overflow:hidden;background:#000">
          <iframe
            src="${embedUrl}"
            width="100%"
            height="152"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          ></iframe>
        </div>

        ${
          publicPlaylists.length > 0
            ? `
          <div class="tracklist-heading" style="margin-top:4px">my spotify playlists (${publicPlaylists.length})</div>
          <div style="max-height:165px;overflow-y:auto">
            ${publicPlaylists
              .map(
                (pl) => `
              <div
                class="clip-row ${usePlaylistEmbed && activePlaylistId === pl.id ? 'selected' : ''}"
                data-playlist-id="${pl.id}"
              >
                <span class="clip-title">${pl.name}</span>
                <span class="clip-meta">${pl.totalItems} tracks</span>
              </div>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }

        <div class="tracklist-heading" style="margin-top:4px">
          ${sp.status === 'CONNECTED' ? 'recently played on spotify' : 'selector rotation'}
        </div>
        <div style="max-height:185px;overflow-y:auto">
          ${tracksToList
            .map(
              (item) => `
            <div
              class="clip-row ${!usePlaylistEmbed && item.id === activeTrack.id ? 'selected' : ''}"
              data-spotify-id="${item.id}"
            >
              <span class="clip-title">${item.title} — ${item.artist}</span>
              <span class="clip-meta">${item.bpm || 'Spotify'}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="playlist-col">
        <div class="tracklist-heading">ask the selector — genre & randomizer</div>
        <div class="genre-pills-wrap">
          ${GENRE_PADS.map(
            (g) => `
            <button
              class="mono-pill ${state.selectedGenreId === g.id ? 'active' : ''}"
              data-genre-id="${g.id}"
              data-genre-prompt="${g.prompt}"
              type="button"
            >
              ${g.id === 'all' ? 'surprise me' : g.id}
            </button>
          `
          ).join('')}
        </div>

        <form class="mono-prompt-row" id="mono-selector-form">
          <input
            class="mono-prompt-input"
            id="mono-selector-input"
            type="text"
            placeholder="Describe a vibe, tempo, or genre..."
            value="${state.promptQuery}"
          />
          <button class="mono-prompt-submit" type="submit">recommend</button>
        </form>

        ${
          rec
            ? `
          <div class="rec-card-mono">
            <div style="font-size:0.74rem;color:var(--fg-muted)">
              recommended pull • ${rec.track.bpm} BPM • ${rec.track.genre}
            </div>
            <div style="font-size:1rem">
              ${rec.track.title} — ${rec.track.artist}
            </div>
            <p style="font-size:0.84rem;line-height:1.55;color:var(--fg-muted)">
              ${rec.pitch}
            </p>
            <div style="margin-top:4px;display:flex;gap:10px;flex-wrap:wrap">
              <button class="text-link-btn active" id="btn-load-rec-track" type="button">
                load in player ›
              </button>
              <button class="text-link-btn" id="btn-send-rec-deck-a" type="button">
                send to mixer deck A ↗
              </button>
              <button class="text-link-btn" id="btn-send-rec-deck-b" type="button">
                send to mixer deck B ↗
              </button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    </div>
  `;

  container.querySelectorAll('[data-playlist-id]').forEach((row) => {
    row.addEventListener('click', () => {
      state.spotifyEmbedType = 'playlist';
      state.activeSpotifyPlaylistId = row.dataset.playlistId;
      renderPlaylistsInner(container);
    });
  });

  container.querySelectorAll('[data-spotify-id]').forEach((row) => {
    row.addEventListener('click', () => {
      const found = tracksToList.find((t) => t.id === row.dataset.spotifyId);
      if (found) {
        state.spotifyEmbedType = 'track';
        state.activeSpotifyTrack = found;
        renderPlaylistsInner(container);
      }
    });
  });

  container.querySelectorAll('[data-genre-id]').forEach((pill) => {
    pill.addEventListener('click', async () => {
      state.selectedGenreId = pill.dataset.genreId;
      state.promptQuery = pill.dataset.genrePrompt;
      state.recommendation = await askTheSelector({
        query: state.promptQuery,
        genreId: state.selectedGenreId,
        previousTrackId: state.recommendation?.track?.id
      });
      state.spotifyEmbedType = 'track';
      state.activeSpotifyTrack = state.recommendation.track;
      renderPlaylistsInner(container);
    });
  });

  container.querySelector('#mono-selector-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = container.querySelector('#mono-selector-input')?.value || '';
    state.promptQuery = val;
    state.recommendation = await askTheSelector({
      query: val,
      genreId: state.selectedGenreId,
      previousTrackId: state.recommendation?.track?.id
    });
    state.spotifyEmbedType = 'track';
    state.activeSpotifyTrack = state.recommendation.track;
    renderPlaylistsInner(container);
  });

  container.querySelector('#btn-load-rec-track')?.addEventListener('click', () => {
    if (state.recommendation?.track) {
      state.spotifyEmbedType = 'track';
      state.activeSpotifyTrack = state.recommendation.track;
      renderPlaylistsInner(container);
    }
  });

  container.querySelector('#btn-send-rec-deck-a')?.addEventListener('click', () => {
    if (state.recommendation?.track) {
      soundEngine.playVinylLoad(true);
      mixerEngine.loadTrackToDeck('A', state.recommendation.track, true);
      state.playlistViewTab = 'mixer';
      renderPlaylistsInner(container);
    }
  });

  container.querySelector('#btn-send-rec-deck-b')?.addEventListener('click', () => {
    if (state.recommendation?.track) {
      soundEngine.playVinylLoad(true);
      mixerEngine.loadTrackToDeck('B', state.recommendation.track, true);
      state.playlistViewTab = 'mixer';
      renderPlaylistsInner(container);
    }
  });
}

/* ==========================================================================
   FULL ORDERED VIEW ("ALL VIEW" — CHECK ALL 4 SECTIONS IN ORDER)
   ========================================================================== */
function renderFullOrderedView(container) {
  container.innerHTML = `
    <div class="full-ordered-view">
      <section class="ordered-section-block">
        <div class="ordered-section-label">
          01
          <strong>about me</strong>
        </div>
        <div class="ipod-screen" id="ordered-about-mount">${buildAboutHtml()}</div>
      </section>

      <section class="ordered-section-block">
        <div class="ordered-section-label">
          02
          <strong>my clips</strong>
        </div>
        <div id="ordered-clips-mount">${buildClipsHtml()}</div>
      </section>

      <section class="ordered-section-block">
        <div class="ordered-section-label">
          03
          <strong>my sets</strong>
        </div>
        <div class="ipod-screen" id="ordered-sets-mount">${buildSetsHtml()}</div>
      </section>

      <section class="ordered-section-block">
        <div class="ordered-section-label">
          04
          <strong>my playlists</strong>
        </div>
        <div class="ipod-screen" id="ordered-playlists-mount"></div>
      </section>
    </div>
  `;

  bindAboutEvents(document.getElementById('ordered-about-mount'));
  bindClipsEvents(document.getElementById('ordered-clips-mount'));
  bindSetsEvents(document.getElementById('ordered-sets-mount'));
  renderPlaylistsInner(document.getElementById('ordered-playlists-mount'));
}

// Global Keyboard Navigation
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (state.viewMode !== 'wheel' || state.isTransitioning) return;

  if (state.activeSection === null && wheelInstance) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      soundEngine.playWheelTick(1.2);
      const next = (state.rootMenuIndex + 1) % ROOT_MENU_ITEMS.length;
      state.rootMenuIndex = next;
      wheelInstance.setIndexAndSnap(next);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      soundEngine.playWheelTick(1.2);
      const prev = (state.rootMenuIndex - 1 + ROOT_MENU_ITEMS.length) % ROOT_MENU_ITEMS.length;
      state.rootMenuIndex = prev;
      wheelInstance.setIndexAndSnap(prev);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      soundEngine.playCuePadClick(740);
      const chosen = ROOT_MENU_ITEMS[state.rootMenuIndex];
      transitionToSection(chosen.id);
    }
  } else if (state.activeSection !== null) {
    if (e.key === 'Escape') {
      e.preventDefault();
      soundEngine.playCuePadClick(780);
      transitionToHomeWheel();
    } else if (e.key === 'Backspace' && state.activeSection === 'clips' && state.isVinylLoaded) {
      e.preventDefault();
      unloadClipFromTurntable();
    } else if (e.key === 'ArrowDown' && state.activeSection === 'clips') {
      e.preventDefault();
      soundEngine.playWheelTick(1.2);
      stepCrateSelection(1);
    } else if (e.key === 'ArrowUp' && state.activeSection === 'clips') {
      e.preventDefault();
      soundEngine.playWheelTick(1.2);
      stepCrateSelection(-1);
    } else if (e.key === 'ArrowRight' && state.activeSection === 'clips' && state.isVinylLoaded) {
      e.preventDefault();
      soundEngine.playVinylScrubGrain(16);
      scrubClipVideo(2.5);
    } else if (e.key === 'ArrowLeft' && state.activeSection === 'clips' && state.isVinylLoaded) {
      e.preventDefault();
      soundEngine.playVinylScrubGrain(-16);
      scrubClipVideo(-2.5);
    } else if (e.key === ' ' && state.activeSection === 'clips' && state.isVinylLoaded) {
      e.preventDefault();
      handlePlayPause();
    }
  }
});

async function init() {
  // Start Overmono - Welcome to Leonida synchronously at t=0ms on page load!
  initOpeningThemeAudio();
  await loadManifest();
  renderApp();
  updateThemeButtonText();
}

init();
