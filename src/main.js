/**
 * easymanie — Big Clockwise-Numbered iPod Wheel & Smooth Phase Choreography (Chicago Font)
 *
 * 1. Opening Screen:
 *    - Big clockwise-numbered wheel (01 at 12h, 02 at 3h, 03 at 6h, 04 at 9h).
 *    - Only switches from 01 -> 02 once rotated past halfway (> 45°).
 *    - Middle circle reflects "about me", "my clips", "my sets", "my playlists".
 * 2. Smooth Phase Choreography:
 *    - Choosing any option smoothly phases out the big wheel and phases in the chosen section.
 *    - Clicking "‹ wheel" (or pressing Escape) smoothly phases out the section and brings the wheel back.
 */
import {
  ARTIST_PROFILE,
  GIG_GROUP_DEFAULTS,
  SELECTOR_CRATE,
  GENRE_PADS,
  enrichVinylRecord
} from './data/epkOverrides.js';
import { VinylTurntableDeck } from './components/VinylTurntableDeck.js';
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
  activeSection: null, // null (Opening Big Wheel) | 'about' | 'clips' | 'sets' | 'playlists'
  rootMenuIndex: 0,
  isTransitioning: false,

  manifest: null,
  vinyls: [],
  photos: [],

  // 01: about me photo index
  photoIndex: 0,

  // 02: my clips (Single-Vinyl Video Player)
  clipIndex: 0,
  isVinylLoaded: false,
  isPlaying: false,
  isMuted: false,
  inlineVinylAngle: 0,

  // 03: my sets (Best Gigs + Story + Side Tracklist)
  sets: [],
  setIndex: 0,

  // 04: my playlists (Spotify + Genre Recommender)
  spotifyData: null,
  activeSpotifyTrack: SELECTOR_CRATE[0],
  selectedGenreId: 'all',
  promptQuery: '',
  recommendation: null
};

let wheelInstance = null;
let inlineVinylRaf = null;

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
  app.innerHTML = `
    <div class="mono-shell">
      <header class="quiet-topbar">
        <div class="brand-wordmark" id="brand-home-trigger">
          easymanie <span>BLR</span>
        </div>
        <div class="topbar-actions">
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

  document.getElementById('brand-home-trigger').addEventListener('click', () => {
    if (state.viewMode === 'wheel' && state.activeSection !== null) {
      transitionToHomeWheel();
    } else {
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
    if (state.activeSection === null) {
      mountHomeWheel(stageMount, false);
    } else {
      mountSectionStage(stageMount, state.activeSection, false);
    }
  }
}

/* ==========================================================================
   SMOOTH PHASE-OUT / PHASE-IN CHOREOGRAPHY
   ========================================================================== */
function mountHomeWheel(stageMount, animateIn = false) {
  if (wheelInstance) {
    wheelInstance.destroy();
    wheelInstance = null;
  }

  stageMount.innerHTML = `
    <div class="phase-layer ${animateIn ? 'phase-in-start' : ''}" id="active-phase-layer">
      <div id="ipod-wheel-mount"></div>
    </div>
  `;

  const layer = document.getElementById('active-phase-layer');
  wheelInstance = new VinylTurntableDeck({
    container: document.getElementById('ipod-wheel-mount'),
    items: ROOT_MENU_ITEMS,
    initialIndex: state.rootMenuIndex,
    onQuadrantChange: (idx) => {
      state.rootMenuIndex = idx;
    },
    onNumberSelect: (idx) => {
      state.rootMenuIndex = idx;
    },
    onCenterPress: (idx) => {
      state.rootMenuIndex = idx;
      const chosen = ROOT_MENU_ITEMS[idx] || ROOT_MENU_ITEMS[0];
      transitionToSection(chosen.id);
    }
  });

  if (animateIn && layer) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        layer.classList.remove('phase-in-start');
      });
    });
  }
}

function transitionToSection(sectionId) {
  if (state.isTransitioning) return;
  const stageMount = document.getElementById('stage-mount');
  const currentLayer = document.getElementById('active-phase-layer');
  if (!stageMount || !currentLayer) {
    state.activeSection = sectionId;
    mountSectionStage(stageMount, sectionId, false);
    return;
  }

  state.isTransitioning = true;
  currentLayer.classList.add('phase-out-wheel');

  setTimeout(() => {
    state.activeSection = sectionId;
    state.isVinylLoaded = false;
    state.isPlaying = false;
    mountSectionStage(stageMount, sectionId, true);
    state.isTransitioning = false;
  }, 320);
}

function transitionToHomeWheel() {
  if (state.isTransitioning) return;
  const stageMount = document.getElementById('stage-mount');
  const currentLayer = document.getElementById('active-phase-layer');
  if (!stageMount || !currentLayer) {
    state.activeSection = null;
    mountHomeWheel(stageMount, false);
    return;
  }

  state.isTransitioning = true;
  currentLayer.classList.add('phase-out-section');

  setTimeout(() => {
    state.activeSection = null;
    state.isVinylLoaded = false;
    state.isPlaying = false;
    mountHomeWheel(stageMount, true);
    state.isTransitioning = false;
  }, 300);
}

function mountSectionStage(stageMount, sectionId, animateIn = true) {
  if (wheelInstance) {
    wheelInstance.destroy();
    wheelInstance = null;
  }

  const foundIdx = ROOT_MENU_ITEMS.findIndex((i) => i.id === sectionId);
  if (foundIdx !== -1) state.rootMenuIndex = foundIdx;
  const currentMeta = ROOT_MENU_ITEMS[state.rootMenuIndex];

  stageMount.innerHTML = `
    <div class="phase-layer ${animateIn ? 'phase-in-start' : ''}" id="active-phase-layer">
      <div class="ipod-screen-container">
        <div class="ipod-screen" id="section-screen-box">
          <div class="screen-titlebar">
            <span>${currentMeta.index} / ${currentMeta.label}</span>
            <div class="screen-nav-pills">
              <button class="screen-back-btn" id="screen-back-btn" type="button">‹ wheel</button>
            </div>
          </div>
          <div id="section-content-mount"></div>
        </div>
      </div>
    </div>
  `;

  const layer = document.getElementById('active-phase-layer');
  const contentMount = document.getElementById('section-content-mount');

  document.getElementById('screen-back-btn').addEventListener('click', () => {
    soundEngine.playCuePadClick(780);
    transitionToHomeWheel();
  });

  if (sectionId === 'about') {
    contentMount.innerHTML = buildAboutHtml();
    bindAboutEvents(contentMount);
  } else if (sectionId === 'clips') {
    contentMount.innerHTML = buildClipsHtml();
    bindClipsEvents(contentMount);
  } else if (sectionId === 'sets') {
    contentMount.innerHTML = buildSetsHtml();
    bindSetsEvents(contentMount);
  } else if (sectionId === 'playlists') {
    renderPlaylistsInner(contentMount);
  }

  if (animateIn && layer) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        layer.classList.remove('phase-in-start');
      });
    });
  }
}

function scrubClipVideo(secondsDelta) {
  const v = document.getElementById('active-clip-video');
  if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return;
  v.currentTime = Math.max(0, Math.min(v.duration - 0.05, v.currentTime + secondsDelta));
}

function handlePlayPause() {
  const v = document.getElementById('active-clip-video');
  if (!v) return;
  if (v.paused) {
    v.play().catch(() => {});
    state.isPlaying = true;
  } else {
    v.pause();
    state.isPlaying = false;
  }
  const btn = document.getElementById('btn-clip-play');
  if (btn) btn.textContent = state.isPlaying ? 'pause' : 'play';
}

/* ==========================================================================
   SECTION BUILDERS (USED IN BOTH WHEEL VIEW & FULL ORDERED VIEW)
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

function buildClipsHtml() {
  const activeClip = state.vinyls[state.clipIndex] || state.vinyls[0];
  if (!activeClip) {
    return `<div class="section-body">Syncing clips from Google Drive...</div>`;
  }

  return `
    <div class="clips-split-layout">
      <div class="clips-list-pane">
        ${state.vinyls
          .map(
            (v, idx) => `
          <div class="clip-row ${idx === state.clipIndex ? 'selected' : ''}" data-clip-idx="${idx}">
            <span class="clip-title">${v.title}</span>
            <span class="clip-meta">${idx === state.clipIndex && state.isVinylLoaded ? '● on deck' : `${v.bpm}`}</span>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="clip-stage-pane">
        <div class="vinyl-video-frame">
          <video
            id="active-clip-video"
            src="${activeClip.localUrl}"
            playsinline
            loop
            ${state.isMuted ? 'muted' : ''}
            preload="metadata"
          ></video>

          <div class="vinyl-unloaded-prompt ${state.isVinylLoaded ? 'hidden' : ''}">
            <div class="minimal-vinyl-icon"></div>
            <div style="font-size:0.78rem;color:var(--fg-muted)">
              ${activeClip.catalogNo} • ${activeClip.bpm} BPM
            </div>
            <div style="font-size:1.15rem">${activeClip.title}</div>
            <p style="font-size:0.84rem;color:var(--fg-muted);max-width:34ch">
              Load this clip onto the vinyl platter to play and wheel it forward or backward.
            </p>
            <button class="mono-btn solid" id="btn-load-vinyl" type="button">
              load vinyl & play
            </button>
          </div>
        </div>

        <div class="clip-transport-footer">
          <!-- Tactile Single-Vinyl Platter right inside the player for wheeling forward & backward -->
          <div
            class="inline-vinyl-jog"
            id="inline-vinyl-jog"
            title="Drag in a circle or two-finger scroll to wheel video forward & backward"
          >
            <div class="inline-vinyl-notch"></div>
          </div>

          <div class="transport-right-stack">
            <div class="thin-progress-track" id="clip-progress-track" title="Click to scrub or spin the vinyl platter">
              <div class="thin-progress-fill" id="clip-progress-fill"></div>
            </div>
            <div class="transport-meta-row">
              <span id="clip-time-readout">00:00 / 00:00 — spin vinyl to wheel</span>
              <div class="transport-btn-group">
                <button class="text-link-btn" id="btn-clip-rew" type="button">‹‹ -3s</button>
                <button class="text-link-btn active" id="btn-clip-play" type="button">
                  ${state.isVinylLoaded && state.isPlaying ? 'pause' : 'load / play'}
                </button>
                <button class="text-link-btn" id="btn-clip-fwd" type="button">+3s ››</button>
                <button class="text-link-btn" id="btn-clip-mute" type="button">
                  ${state.isMuted ? 'unmute' : 'mute'}
                </button>
                ${
                  state.isVinylLoaded
                    ? `<button class="text-link-btn" id="btn-clip-unload" type="button">unload vinyl</button>`
                    : ''
                }
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindClipsEvents(scope) {
  const video = scope.querySelector('#active-clip-video');
  const fill = scope.querySelector('#clip-progress-fill');
  const timeEl = scope.querySelector('#clip-time-readout');
  const vinylJog = scope.querySelector('#inline-vinyl-jog');

  if (video) {
    video.addEventListener('timeupdate', () => {
      if (fill && Number.isFinite(video.duration) && video.duration > 0) {
        fill.style.width = `${((video.currentTime / video.duration) * 100).toFixed(1)}%`;
      }
      if (timeEl && Number.isFinite(video.duration)) {
        timeEl.textContent = `${formatTime(video.currentTime)} / ${formatTime(video.duration)} — spin vinyl to wheel`;
      }
    });

    if (state.isVinylLoaded && state.isPlaying) {
      video.play().catch(() => {
        video.muted = true;
        state.isMuted = true;
        video.play().catch(() => {});
      });
    }
  }

  // Spin the inline vinyl platter at 33.3 RPM when playing, and allow circular drag/wheel scrubbing!
  if (inlineVinylRaf) cancelAnimationFrame(inlineVinylRaf);
  let isDraggingVinyl = false;
  let prevJogAngle = null;
  let lastVinylTick = performance.now();

  const spinTick = (now) => {
    const dt = (now - lastVinylTick) / 1000;
    lastVinylTick = now;
    if (state.isVinylLoaded && state.isPlaying && !isDraggingVinyl && vinylJog) {
      state.inlineVinylAngle = (state.inlineVinylAngle + dt * 180) % 360;
      vinylJog.style.transform = `rotate(${state.inlineVinylAngle.toFixed(1)}deg)`;
    }
    inlineVinylRaf = requestAnimationFrame(spinTick);
  };
  inlineVinylRaf = requestAnimationFrame(spinTick);

  if (vinylJog) {
    const getJogAngle = (cx, cy) => {
      const r = vinylJog.getBoundingClientRect();
      return Math.atan2(cy - (r.top + r.height / 2), cx - (r.left + r.width / 2)) * (180 / Math.PI);
    };

    vinylJog.addEventListener('pointerdown', (e) => {
      isDraggingVinyl = true;
      prevJogAngle = getJogAngle(e.clientX, e.clientY);
      if (!state.isVinylLoaded) {
        state.isVinylLoaded = true;
        state.isPlaying = true;
        scope.querySelector('.vinyl-unloaded-prompt')?.classList.add('hidden');
        video?.play().catch(() => {});
      }
      try {
        vinylJog.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    });

    vinylJog.addEventListener('pointermove', (e) => {
      if (!isDraggingVinyl || prevJogAngle === null) return;
      const cur = getJogAngle(e.clientX, e.clientY);
      let delta = cur - prevJogAngle;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      prevJogAngle = cur;
      state.inlineVinylAngle = (state.inlineVinylAngle + delta) % 360;
      vinylJog.style.transform = `rotate(${state.inlineVinylAngle.toFixed(1)}deg)`;
      soundEngine.playVinylScrubGrain(delta);
      scrubClipVideo((delta / 360) * 5.0);
    });

    vinylJog.addEventListener('pointerup', () => {
      isDraggingVinyl = false;
      prevJogAngle = null;
    });

    vinylJog.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (!state.isVinylLoaded) {
          state.isVinylLoaded = true;
          state.isPlaying = true;
          scope.querySelector('.vinyl-unloaded-prompt')?.classList.add('hidden');
          video?.play().catch(() => {});
        }
        const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const delta = Math.max(-28, Math.min(28, raw * 0.4));
        state.inlineVinylAngle = (state.inlineVinylAngle + delta) % 360;
        vinylJog.style.transform = `rotate(${state.inlineVinylAngle.toFixed(1)}deg)`;
        soundEngine.playVinylScrubGrain(delta);
        scrubClipVideo((delta / 360) * 5.0);
      },
      { passive: false }
    );
  }

  const refreshClipsContainer = () => {
    scope.innerHTML = buildClipsHtml();
    bindClipsEvents(scope);
  };

  scope.querySelectorAll('.clip-row').forEach((row) => {
    row.addEventListener('click', () => {
      const idx = parseInt(row.dataset.clipIdx, 10);
      state.clipIndex = idx;
      state.isVinylLoaded = true;
      state.isPlaying = true;
      soundEngine.playVinylLoad(true);
      refreshClipsContainer();
    });
  });

  scope.querySelector('#btn-load-vinyl')?.addEventListener('click', () => {
    state.isVinylLoaded = true;
    state.isPlaying = true;
    soundEngine.playVinylLoad(true);
    refreshClipsContainer();
  });

  scope.querySelector('#btn-clip-play')?.addEventListener('click', () => {
    if (!state.isVinylLoaded) {
      state.isVinylLoaded = true;
      state.isPlaying = true;
      soundEngine.playVinylLoad(true);
      refreshClipsContainer();
    } else {
      handlePlayPause();
    }
  });

  scope.querySelector('#btn-clip-rew')?.addEventListener('click', () => {
    soundEngine.playVinylScrubGrain(-15);
    scrubClipVideo(-3.0);
  });

  scope.querySelector('#btn-clip-fwd')?.addEventListener('click', () => {
    soundEngine.playVinylScrubGrain(15);
    scrubClipVideo(3.0);
  });

  scope.querySelector('#btn-clip-mute')?.addEventListener('click', (e) => {
    state.isMuted = !state.isMuted;
    if (video) video.muted = state.isMuted;
    e.currentTarget.textContent = state.isMuted ? 'unmute' : 'mute';
  });

  scope.querySelector('#btn-clip-unload')?.addEventListener('click', () => {
    state.isVinylLoaded = false;
    state.isPlaying = false;
    soundEngine.playVinylLoad(false);
    refreshClipsContainer();
  });

  const track = scope.querySelector('#clip-progress-track');
  if (track && video) {
    track.addEventListener('pointerdown', (e) => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      video.currentTime = ratio * video.duration;
    });
  }

  const selectedRow = scope.querySelector('.clip-row.selected');
  if (selectedRow) selectedRow.scrollIntoView({ block: 'nearest' });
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

  const activeTrack = state.activeSpotifyTrack || SELECTOR_CRATE[0];
  const rec = state.recommendation;

  container.innerHTML = `
    <div class="playlists-grid">
      <div class="playlist-col">
        <div class="tracklist-heading">currently spinning on spotify</div>
        <div style="border:1px solid var(--line);overflow:hidden;background:#000">
          <iframe
            src="https://open.spotify.com/embed/track/${activeTrack.spotifyTrackId}?utm_source=generator&theme=0"
            width="100%"
            height="152"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          ></iframe>
        </div>

        <div class="tracklist-heading" style="margin-top:4px">selector rotation</div>
        <div style="max-height:210px;overflow-y:auto">
          ${SELECTOR_CRATE.map(
            (item) => `
            <div
              class="clip-row ${item.id === activeTrack.id ? 'selected' : ''}"
              data-spotify-id="${item.id}"
              style="padding:9px 10px"
            >
              <span class="clip-title">${item.title} — ${item.artist}</span>
              <span class="clip-meta">${item.bpm}</span>
            </div>
          `
          ).join('')}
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
            <div style="margin-top:4px">
              <button class="text-link-btn active" id="btn-load-rec-track" type="button">
                load in player ›
              </button>
            </div>
          </div>
        `
            : ''
        }
      </div>
    </div>
  `;

  container.querySelectorAll('[data-spotify-id]').forEach((row) => {
    row.addEventListener('click', () => {
      const found = SELECTOR_CRATE.find((t) => t.id === row.dataset.spotifyId);
      if (found) {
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
    state.activeSpotifyTrack = state.recommendation.track;
    renderPlaylistsInner(container);
  });

  container.querySelector('#btn-load-rec-track')?.addEventListener('click', () => {
    if (state.recommendation?.track) {
      state.activeSpotifyTrack = state.recommendation.track;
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
        <div class="ipod-screen" id="ordered-clips-mount">${buildClipsHtml()}</div>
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
  if (state.viewMode !== 'wheel') return;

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
    if (e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault();
      soundEngine.playCuePadClick(780);
      transitionToHomeWheel();
    } else if (e.key === 'ArrowRight' && state.activeSection === 'clips' && state.isVinylLoaded) {
      e.preventDefault();
      scrubClipVideo(2.0);
    } else if (e.key === 'ArrowLeft' && state.activeSection === 'clips' && state.isVinylLoaded) {
      e.preventDefault();
      scrubClipVideo(-2.0);
    } else if (e.key === ' ' && state.activeSection === 'clips' && state.isVinylLoaded) {
      e.preventDefault();
      handlePlayPause();
    }
  }
});

async function init() {
  await loadManifest();
  renderApp();
}

init();
