/**
 * EASYMANIE // MONOCHROME 2-DECK CLUB MIXER CONSOLE (SECTION 04 SECONDARY TAB)
 *
 * Connects the user's live Spotify Playlists to a real 2-Deck Web Audio API DJ mixer:
 * - Fetches live playlist tracks via `/api/spotify/playlist-tracks?id=...`
 * - Resolves & streams local CORS-safe audio via `/api/mixer/stream?id=...&title=...&artist=...`
 * - Web Audio DSP per deck:
 *     MediaElementAudioSourceNode -> LOW Shelf (250Hz) -> MID Peaking (1kHz) -> HI Shelf (3.2kHz)
 *     -> Color Sweep Filter (LPF/HPF) -> Channel Fader -> Crossfader (Equal-Power) -> AnalyserNode -> Destination
 */
import { soundEngine } from '../audio/clickSoundEngine.js';

function estimateTrackBpm(title = '', artist = '', playlistName = '', idx = 0) {
  const combined = `${title} ${artist} ${playlistName}`.toLowerCase();
  if (combined.includes('140')) return 140;
  if (combined.includes('dnb') || combined.includes('jungle') || combined.includes('drum')) return 174;
  if (combined.includes('amapiano')) return 113;
  if (combined.includes('techno') || combined.includes('tenet')) return 134;
  if (combined.includes('house') || combined.includes('bongo')) return 126;
  const pool = [124, 128, 130, 134, 140, 160, 174];
  return pool[idx % pool.length];
}

function fmtSec(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

class ClubMixerEngine {
  constructor() {
    this.ctx = null;
    this.crossfader = 0; // -1 = full Deck A, 0 = center, +1 = full Deck B
    this.playlistTracksCache = {};
    this.activePlaylistId = '';
    this.activePlaylistName = '';
    this.currentTracklist = [];
    this.isLoadingTracks = false;
    this.onPlaybackStart = null;
    this.rafId = null;

    this.decks = {
      A: this._createDeckState('A'),
      B: this._createDeckState('B')
    };
  }

  _createDeckState(id) {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.loop = true;
    audio.preload = 'auto';
    audio.preservesPitch = false;
    audio.mozPreservesPitch = false;
    audio.webkitPreservesPitch = false;

    return {
      id,
      audio,
      track: null,
      baseBpm: id === 'A' ? 134 : 140,
      pitchPercent: 0, // -16 to +16
      volume: 0.9,
      eq: { low: 0, mid: 0, hi: 0 }, // dB (-24 to +6)
      kill: { low: false, mid: false, hi: false },
      filterVal: 0, // -100 (LPF) to +100 (HPF)
      cuePoint: 0,
      loopActive: false,
      loopStart: 0,
      loopEnd: 4,
      platterAngle: id === 'A' ? 0 : 90,
      isLoading: false,
      // Web Audio nodes (lazily wired when AudioContext unlocks)
      nodes: null
    };
  }

  ensureAudioGraph() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    ['A', 'B'].forEach((deckKey) => {
      const d = this.decks[deckKey];
      if (d.nodes) return;

      const source = this.ctx.createMediaElementSource(d.audio);

      const lowEQ = this.ctx.createBiquadFilter();
      lowEQ.type = 'lowshelf';
      lowEQ.frequency.value = 250;

      const midEQ = this.ctx.createBiquadFilter();
      midEQ.type = 'peaking';
      midEQ.frequency.value = 1000;
      midEQ.Q.value = 0.95;

      const hiEQ = this.ctx.createBiquadFilter();
      hiEQ.type = 'highshelf';
      hiEQ.frequency.value = 3200;

      const colorFilter = this.ctx.createBiquadFilter();
      colorFilter.type = 'lowpass';
      colorFilter.frequency.value = 20000;
      colorFilter.Q.value = 1.4;

      const chGain = this.ctx.createGain();
      const xfGain = this.ctx.createGain();

      const analyser = this.ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;

      source.connect(lowEQ);
      lowEQ.connect(midEQ);
      midEQ.connect(hiEQ);
      hiEQ.connect(colorFilter);
      colorFilter.connect(chGain);
      chGain.connect(xfGain);
      xfGain.connect(analyser);
      analyser.connect(this.ctx.destination);

      d.nodes = {
        source,
        lowEQ,
        midEQ,
        hiEQ,
        colorFilter,
        chGain,
        xfGain,
        analyser,
        timeData: new Uint8Array(analyser.fftSize),
        freqData: new Uint8Array(analyser.frequencyBinCount)
      };

      this.applyDeckDSP(deckKey);
    });

    this.applyCrossfader();
  }

  applyDeckDSP(deckKey) {
    const d = this.decks[deckKey];
    const rate = Math.max(0.5, Math.min(1.5, 1 + d.pitchPercent / 100));
    d.audio.playbackRate = rate;

    if (!d.nodes || !this.ctx) return;
    const now = this.ctx.currentTime;

    const lowDb = d.kill.low ? -36 : d.eq.low;
    const midDb = d.kill.mid ? -36 : d.eq.mid;
    const hiDb = d.kill.hi ? -36 : d.eq.hi;

    d.nodes.lowEQ.gain.setTargetAtTime(lowDb, now, 0.015);
    d.nodes.midEQ.gain.setTargetAtTime(midDb, now, 0.015);
    d.nodes.hiEQ.gain.setTargetAtTime(hiDb, now, 0.015);

    // Filter knob: -100..-5 = Low-Pass sweep (180Hz..18000Hz), +5..+100 = High-Pass sweep (30Hz..3200Hz)
    if (d.filterVal < -4) {
      d.nodes.colorFilter.type = 'lowpass';
      const norm = (d.filterVal + 100) / 96; // 0..1
      const freq = 160 * Math.pow(110, Math.max(0, Math.min(1, norm)));
      d.nodes.colorFilter.frequency.setTargetAtTime(freq, now, 0.02);
    } else if (d.filterVal > 4) {
      d.nodes.colorFilter.type = 'highpass';
      const norm = (d.filterVal - 4) / 96; // 0..1
      const freq = 35 * Math.pow(85, Math.max(0, Math.min(1, norm)));
      d.nodes.colorFilter.frequency.setTargetAtTime(freq, now, 0.02);
    } else {
      d.nodes.colorFilter.type = 'lowpass';
      d.nodes.colorFilter.frequency.setTargetAtTime(20000, now, 0.02);
    }

    d.nodes.chGain.gain.setTargetAtTime(d.volume, now, 0.015);
  }

  applyCrossfader() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Equal-power crossfade curve: pos in [0..1] where 0 = full A, 0.5 = center, 1 = full B
    const pos = (this.crossfader + 1) / 2;
    const gainA = Math.cos(pos * 0.5 * Math.PI);
    const gainB = Math.sin(pos * 0.5 * Math.PI);

    if (this.decks.A.nodes) {
      this.decks.A.nodes.xfGain.gain.setTargetAtTime(gainA, now, 0.015);
    }
    if (this.decks.B.nodes) {
      this.decks.B.nodes.xfGain.gain.setTargetAtTime(gainB, now, 0.015);
    }
  }

  loadTrackToDeck(deckKey, track, autoPlay = false) {
    const d = this.decks[deckKey];
    if (!d || !track) return;

    this.ensureAudioGraph();
    d.track = track;
    d.baseBpm = Number(track.bpm) || estimateTrackBpm(track.title, track.artist, this.activePlaylistName, 0);
    d.cuePoint = 0;
    d.loopActive = false;
    d.isLoading = true;

    const params = new URLSearchParams({
      id: track.id || 'track',
      title: track.title || '',
      artist: track.artist || ''
    });
    const streamUrl = `/api/mixer/stream?${params.toString()}`;

    d.audio.pause();
    d.audio.src = streamUrl;
    d.audio.currentTime = 0;
    d.audio.playbackRate = 1 + d.pitchPercent / 100;

    const onLoaded = () => {
      d.isLoading = false;
      d.audio.removeEventListener('loadeddata', onLoaded);
      if (autoPlay) {
        this.playDeck(deckKey);
      }
    };
    d.audio.addEventListener('loadeddata', onLoaded);
    d.audio.load();
  }

  playDeck(deckKey) {
    const d = this.decks[deckKey];
    if (!d || !d.track) return;
    this.ensureAudioGraph();
    if (typeof this.onPlaybackStart === 'function') {
      this.onPlaybackStart();
    }
    d.audio.play().catch(() => {});
  }

  pauseDeck(deckKey) {
    const d = this.decks[deckKey];
    if (!d) return;
    d.audio.pause();
  }

  togglePlay(deckKey) {
    const d = this.decks[deckKey];
    if (!d || !d.track) return;
    if (d.audio.paused) {
      this.playDeck(deckKey);
    } else {
      this.pauseDeck(deckKey);
    }
  }

  triggerCue(deckKey) {
    const d = this.decks[deckKey];
    if (!d || !d.track) return;
    if (d.audio.paused) {
      d.cuePoint = d.audio.currentTime || 0;
    } else {
      d.audio.pause();
      d.audio.currentTime = d.cuePoint || 0;
    }
  }

  toggleLoop(deckKey) {
    const d = this.decks[deckKey];
    if (!d || !d.track) return;
    d.loopActive = !d.loopActive;
    if (d.loopActive) {
      const effBpm = d.baseBpm * (1 + d.pitchPercent / 100);
      const fourBeatsSec = (60 / Math.max(60, effBpm)) * 4;
      d.loopStart = d.audio.currentTime || 0;
      d.loopEnd = Math.min((d.audio.duration || 30) - 0.1, d.loopStart + fourBeatsSec);
    }
  }

  syncDeckToOther(deckKey) {
    const target = this.decks[deckKey];
    const other = this.decks[deckKey === 'A' ? 'B' : 'A'];
    if (!target || !other) return;
    const otherEffectiveBpm = other.baseBpm * (1 + other.pitchPercent / 100);
    const neededRatio = otherEffectiveBpm / Math.max(60, target.baseBpm);
    const neededPct = Math.max(-16, Math.min(16, (neededRatio - 1) * 100));
    target.pitchPercent = Number(neededPct.toFixed(1));
    this.applyDeckDSP(deckKey);
  }
}

export const mixerEngine = new ClubMixerEngine();

/**
 * Renders and binds the Monochrome 2-Deck DJ Club Mixer inside a container element.
 */
export async function renderPlaylistClubMixer(container, { playlists = [], fallbackTracks = [], onAudioStart }) {
  if (!container) return;
  mixerEngine.onPlaybackStart = onAudioStart;

  if (!mixerEngine.activePlaylistId && playlists.length > 0) {
    mixerEngine.activePlaylistId = playlists[0].id;
    mixerEngine.activePlaylistName = playlists[0].name;
  }

  // Load tracks for active playlist if not cached
  if (mixerEngine.activePlaylistId) {
    if (mixerEngine.playlistTracksCache[mixerEngine.activePlaylistId]) {
      mixerEngine.currentTracklist = mixerEngine.playlistTracksCache[mixerEngine.activePlaylistId];
    } else {
      mixerEngine.isLoadingTracks = true;
      renderMixerDOM(container, playlists, fallbackTracks);
      try {
        const res = await fetch(
          `/api/spotify/playlist-tracks?id=${encodeURIComponent(mixerEngine.activePlaylistId)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        const resolved = (data.tracks || []).map((t, idx) => ({
          ...t,
          bpm: estimateTrackBpm(t.title, t.artist, mixerEngine.activePlaylistName, idx)
        }));
        mixerEngine.playlistTracksCache[mixerEngine.activePlaylistId] =
          resolved.length > 0 ? resolved : fallbackTracks;
        mixerEngine.currentTracklist = mixerEngine.playlistTracksCache[mixerEngine.activePlaylistId];
      } catch (_e) {
        mixerEngine.currentTracklist = fallbackTracks;
      }
      mixerEngine.isLoadingTracks = false;
    }
  } else {
    mixerEngine.currentTracklist = fallbackTracks;
  }

  // Pre-populate Deck A & Deck B with the first 2 tracks if empty so the console is immediately playable
  const list = mixerEngine.currentTracklist.length ? mixerEngine.currentTracklist : fallbackTracks;
  if (!mixerEngine.decks.A.track && list[0]) {
    mixerEngine.loadTrackToDeck('A', list[0], false);
  }
  if (!mixerEngine.decks.B.track && (list[1] || list[0])) {
    mixerEngine.loadTrackToDeck('B', list[1] || list[0], false);
  }

  renderMixerDOM(container, playlists, fallbackTracks);
  bindMixerDOM(container, playlists, fallbackTracks, onAudioStart);
  startMixerVisualLoop(container);
}

function buildDeckColumnHtml(deckKey) {
  const d = mixerEngine.decks[deckKey];
  const t = d.track;
  const effBpm = (d.baseBpm * (1 + d.pitchPercent / 100)).toFixed(1);
  const isPlaying = t && !d.audio.paused;

  return `
    <div class="dj-deck-unit" data-deck="${deckKey}">
      <div class="dj-deck-header">
        <span class="dj-deck-tag">DECK ${deckKey} // CH 0${deckKey === 'A' ? '1' : '2'}</span>
        <span class="dj-deck-bpm" id="deck-bpm-${deckKey}">${effBpm} BPM (${d.pitchPercent >= 0 ? '+' : ''}${d.pitchPercent.toFixed(1)}%)</span>
      </div>

      <div class="dj-deck-track-box">
        <div class="dj-track-title" id="deck-title-${deckKey}">
          ${t ? t.title : 'No track loaded'}
        </div>
        <div class="dj-track-meta">
          <span id="deck-artist-${deckKey}">${t ? t.artist : 'Select a track above'}</span>
          <span id="deck-time-${deckKey}">00:00 / 00:30</span>
        </div>
      </div>

      <!-- Waveform + Playhead Strip -->
      <div class="dj-waveform-wrap" data-waveform-seek="${deckKey}" title="Click to seek playhead">
        <canvas class="dj-waveform-canvas" id="deck-wave-${deckKey}" width="260" height="44"></canvas>
      </div>

      <!-- Mini Monochrome Jog Platter + Pitch Slider Row -->
      <div class="dj-platter-pitch-row">
        <div class="dj-mini-jog-wrap">
          <div
            class="dj-mini-jog ${isPlaying ? 'is-spinning' : ''}"
            id="deck-jog-${deckKey}"
            data-jog-deck="${deckKey}"
            title="Drag clockwise or counter-clockwise to nudge / scratch"
          >
            <div class="dj-jog-grooves"></div>
            <div class="dj-jog-marker"></div>
            <div class="dj-jog-center">
              <span>DECK ${deckKey}</span>
              <small id="deck-state-${deckKey}">${d.isLoading ? 'LOAD' : isPlaying ? 'PLAY' : 'CUE'}</small>
            </div>
          </div>
        </div>

        <div class="dj-pitch-fader-col">
          <div class="dj-pitch-label-row">
            <span>TEMPO</span>
            <button class="dj-micro-btn" data-pitch-reset="${deckKey}" type="button" title="Reset to 0.0%">0%</button>
          </div>
          <input
            class="dj-pitch-slider"
            data-pitch-deck="${deckKey}"
            type="range"
            min="-16"
            max="16"
            step="0.2"
            value="${d.pitchPercent}"
          />
          <div class="dj-pitch-scale">
            <span>-16%</span>
            <span>+16%</span>
          </div>
        </div>
      </div>

      <!-- Transport & Loop Pad Strip -->
      <div class="dj-transport-pads">
        <button
          class="dj-pad-btn ${isPlaying ? 'active' : ''}"
          data-action="play"
          data-deck="${deckKey}"
          type="button"
        >
          ${isPlaying ? 'PAUSE' : 'PLAY ►'}
        </button>
        <button class="dj-pad-btn" data-action="cue" data-deck="${deckKey}" type="button">
          CUE
        </button>
        <button
          class="dj-pad-btn ${d.loopActive ? 'active' : ''}"
          data-action="loop"
          data-deck="${deckKey}"
          type="button"
        >
          LOOP 4B
        </button>
        <button class="dj-pad-btn" data-action="sync" data-deck="${deckKey}" type="button">
          SYNC
        </button>
      </div>
    </div>
  `;
}

function buildChannelEQStripHtml(deckKey) {
  const d = mixerEngine.decks[deckKey];
  return `
    <div class="dj-channel-strip" data-ch="${deckKey}">
      <div class="dj-ch-header">CH ${deckKey}</div>

      <!-- HI / MID / LOW Isolator EQ + Instant Kill Buttons -->
      ${['hi', 'mid', 'low']
        .map((band) => {
          const val = d.eq[band];
          const isKilled = d.kill[band];
          return `
            <div class="dj-eq-band-block">
              <div class="dj-eq-top">
                <button
                  class="dj-kill-btn ${isKilled ? 'active' : ''}"
                  data-kill-deck="${deckKey}"
                  data-kill-band="${band}"
                  type="button"
                  title="Instant ${band.toUpperCase()} isolator kill"
                >
                  ${band.toUpperCase()}
                </button>
                <span class="dj-eq-val" id="eq-val-${deckKey}-${band}">
                  ${isKilled ? 'KILL' : `${val > 0 ? '+' : ''}${val}dB`}
                </span>
              </div>
              <input
                class="dj-eq-slider"
                data-eq-deck="${deckKey}"
                data-eq-band="${band}"
                type="range"
                min="-24"
                max="6"
                step="1"
                value="${val}"
                title="Double-click to center at 0dB"
              />
            </div>
          `;
        })
        .join('')}

      <!-- Sweep Filter (LPF <-> HPF) -->
      <div class="dj-eq-band-block">
        <div class="dj-eq-top">
          <span>FLTR</span>
          <span class="dj-eq-val" id="fltr-val-${deckKey}">
            ${d.filterVal < -4 ? 'LPF' : d.filterVal > 4 ? 'HPF' : 'BYP'}
          </span>
        </div>
        <input
          class="dj-eq-slider"
          data-filter-deck="${deckKey}"
          type="range"
          min="-100"
          max="100"
          step="2"
          value="${d.filterVal}"
          title="Left = Low-Pass Filter, Center = Bypass, Right = High-Pass Filter (Double-click to center)"
        />
      </div>

      <!-- Channel Volume + Peak VU Meter -->
      <div class="dj-vol-vu-row">
        <div class="dj-vol-col">
          <span class="dj-vol-label">VOL</span>
          <input
            class="dj-vol-slider"
            data-vol-deck="${deckKey}"
            type="range"
            min="0"
            max="1"
            step="0.02"
            value="${d.volume}"
          />
        </div>
        <div class="dj-vu-meter" id="vu-meter-${deckKey}">
          ${Array.from({ length: 8 })
            .map((_, idx) => `<span class="dj-vu-seg" data-seg="${7 - idx}"></span>`)
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderMixerDOM(container, playlists, fallbackTracks) {
  const tracks = mixerEngine.currentTracklist.length ? mixerEngine.currentTracklist : fallbackTracks;
  const deckAId = mixerEngine.decks.A.track?.id;
  const deckBId = mixerEngine.decks.B.track?.id;

  container.innerHTML = `
    <div class="dj-console-shell">
      <!-- 1. Top Playlist Selector + Track Crate -->
      <div class="dj-crate-browser">
        <div class="dj-crate-topbar">
          <span class="tracklist-heading" style="border:none;padding:0">
            choose playlist crate to mix (${playlists.length || 1} sources)
          </span>
          <span style="font-size:0.72rem;color:var(--fg-muted)">
            load any two tracks into deck A & deck B and blend with the crossfader
          </span>
        </div>

        <div class="dj-playlist-pills">
          ${playlists
            .map(
              (pl) => `
            <button
              class="mono-pill ${mixerEngine.activePlaylistId === pl.id ? 'active' : ''}"
              data-mixer-pl-id="${pl.id}"
              data-mixer-pl-name="${pl.name}"
              type="button"
            >
              ${pl.name} (${pl.totalItems})
            </button>
          `
            )
            .join('')}
        </div>

        <div class="dj-crate-tracklist">
          ${
            mixerEngine.isLoadingTracks
              ? `<div style="padding:14px;font-size:0.78rem;color:var(--fg-muted)">Fetching live tracks from Spotify playlist...</div>`
              : tracks
                  .map((tr, idx) => {
                    const onA = deckAId === tr.id;
                    const onB = deckBId === tr.id;
                    return `
                      <div class="dj-crate-row ${onA || onB ? 'is-loaded' : ''}">
                        <div class="dj-crate-track-info">
                          <span class="dj-crate-idx">${String(idx + 1).padStart(2, '0')}</span>
                          <span class="dj-crate-title">${tr.title}</span>
                          <span class="dj-crate-artist">— ${tr.artist}</span>
                        </div>
                        <div class="dj-crate-actions">
                          <span class="dj-crate-bpm">${tr.bpm || 134} BPM</span>
                          <button
                            class="dj-load-btn ${onA ? 'active' : ''}"
                            data-load-deck="A"
                            data-track-idx="${idx}"
                            type="button"
                          >
                            ${onA ? '● ON A' : 'LOAD A'}
                          </button>
                          <button
                            class="dj-load-btn ${onB ? 'active' : ''}"
                            data-load-deck="B"
                            data-track-idx="${idx}"
                            type="button"
                          >
                            ${onB ? '● ON B' : 'LOAD B'}
                          </button>
                        </div>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>

      <!-- 2. 2-Deck Club Hardware Console (DECK A | 2-CH MIXER | DECK B) -->
      <div class="dj-decks-grid">
        ${buildDeckColumnHtml('A')}

        <!-- Center 2-Channel Club Mixer -->
        <div class="dj-center-mixer">
          <div class="dj-mixer-title">2-CH ISOLATOR MIXER</div>
          <div class="dj-channels-pair">
            ${buildChannelEQStripHtml('A')}
            ${buildChannelEQStripHtml('B')}
          </div>

          <!-- Horizontal Equal-Power Crossfader -->
          <div class="dj-crossfader-box">
            <div class="dj-xf-labels">
              <button class="dj-micro-btn" data-xf-snap="-1" type="button">◄ CUT A</button>
              <button class="dj-micro-btn" data-xf-snap="0" type="button">A + B MIX</button>
              <button class="dj-micro-btn" data-xf-snap="1" type="button">CUT B ►</button>
            </div>
            <input
              class="dj-crossfader-slider"
              id="dj-crossfader-slider"
              type="range"
              min="-1"
              max="1"
              step="0.02"
              value="${mixerEngine.crossfader}"
            />
          </div>
        </div>

        ${buildDeckColumnHtml('B')}
      </div>
    </div>
  `;
}

function bindMixerDOM(container, playlists, fallbackTracks, onAudioStart) {
  const tracks = mixerEngine.currentTracklist.length ? mixerEngine.currentTracklist : fallbackTracks;

  // Playlist selection pills
  container.querySelectorAll('[data-mixer-pl-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundEngine.playWheelTick(1.2);
      mixerEngine.activePlaylistId = btn.dataset.mixerPlId;
      mixerEngine.activePlaylistName = btn.dataset.mixerPlName || '';
      renderPlaylistClubMixer(container, { playlists, fallbackTracks, onAudioStart });
    });
  });

  // Load Track into Deck A or Deck B
  container.querySelectorAll('[data-load-deck]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deckKey = btn.dataset.loadDeck;
      const idx = parseInt(btn.dataset.trackIdx, 10);
      const track = tracks[idx];
      if (!track) return;
      soundEngine.playVinylLoad(true);
      mixerEngine.loadTrackToDeck(deckKey, track, true);
      renderMixerDOM(container, playlists, fallbackTracks);
      bindMixerDOM(container, playlists, fallbackTracks, onAudioStart);
    });
  });

  // Transport Pads (PLAY, CUE, LOOP, SYNC)
  container.querySelectorAll('.dj-pad-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deckKey = btn.dataset.deck;
      const action = btn.dataset.action;
      soundEngine.playCuePadClick(action === 'play' ? 760 : 620);

      if (action === 'play') {
        mixerEngine.togglePlay(deckKey);
      } else if (action === 'cue') {
        mixerEngine.triggerCue(deckKey);
      } else if (action === 'loop') {
        mixerEngine.toggleLoop(deckKey);
      } else if (action === 'sync') {
        mixerEngine.syncDeckToOther(deckKey);
      }

      renderMixerDOM(container, playlists, fallbackTracks);
      bindMixerDOM(container, playlists, fallbackTracks, onAudioStart);
    });
  });

  // Waveform click-to-seek
  container.querySelectorAll('[data-waveform-seek]').forEach((wrap) => {
    wrap.addEventListener('pointerdown', (e) => {
      const deckKey = wrap.dataset.waveformSeek;
      const d = mixerEngine.decks[deckKey];
      if (!d || !Number.isFinite(d.audio.duration) || d.audio.duration <= 0) return;
      const rect = wrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      d.audio.currentTime = ratio * d.audio.duration;
    });
  });

  // Mini Jog Platter Drag (Scratch / Nudge)
  container.querySelectorAll('[data-jog-deck]').forEach((jogEl) => {
    const deckKey = jogEl.dataset.jogDeck;
    const d = mixerEngine.decks[deckKey];
    let dragging = false;
    let prevAngle = 0;

    const getAngle = (e) => {
      const rect = jogEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      return Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    };

    jogEl.addEventListener('pointerdown', (e) => {
      dragging = true;
      prevAngle = getAngle(e);
      jogEl.setPointerCapture?.(e.pointerId);
    });

    jogEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const curAngle = getAngle(e);
      let delta = curAngle - prevAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      prevAngle = curAngle;

      d.platterAngle = (d.platterAngle + delta) % 360;
      jogEl.style.transform = `rotate(${d.platterAngle.toFixed(1)}deg)`;

      if (Number.isFinite(d.audio.duration) && d.audio.duration > 0) {
        d.audio.currentTime = Math.max(
          0,
          Math.min(d.audio.duration - 0.05, d.audio.currentTime + delta * 0.012)
        );
      }
      if (Math.abs(delta) > 3) {
        soundEngine.playVinylScrubGrain(delta);
      }
    });

    const endDrag = () => {
      dragging = false;
    };
    jogEl.addEventListener('pointerup', endDrag);
    jogEl.addEventListener('pointercancel', endDrag);
  });

  // Pitch / Tempo Sliders
  container.querySelectorAll('[data-pitch-deck]').forEach((slider) => {
    slider.addEventListener('input', (e) => {
      const deckKey = slider.dataset.pitchDeck;
      const d = mixerEngine.decks[deckKey];
      d.pitchPercent = parseFloat(e.target.value) || 0;
      mixerEngine.applyDeckDSP(deckKey);
      const bpmEl = container.querySelector(`#deck-bpm-${deckKey}`);
      if (bpmEl) {
        const effBpm = (d.baseBpm * (1 + d.pitchPercent / 100)).toFixed(1);
        bpmEl.textContent = `${effBpm} BPM (${d.pitchPercent >= 0 ? '+' : ''}${d.pitchPercent.toFixed(1)}%)`;
      }
    });
  });

  container.querySelectorAll('[data-pitch-reset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deckKey = btn.dataset.pitchReset;
      const d = mixerEngine.decks[deckKey];
      d.pitchPercent = 0;
      mixerEngine.applyDeckDSP(deckKey);
      renderMixerDOM(container, playlists, fallbackTracks);
      bindMixerDOM(container, playlists, fallbackTracks, onAudioStart);
    });
  });

  // 3-Band EQ Sliders & Kill Buttons
  container.querySelectorAll('[data-eq-deck]').forEach((slider) => {
    const deckKey = slider.dataset.eqDeck;
    const band = slider.dataset.eqBand;
    slider.addEventListener('input', (e) => {
      const d = mixerEngine.decks[deckKey];
      d.eq[band] = parseInt(e.target.value, 10) || 0;
      d.kill[band] = false;
      mixerEngine.applyDeckDSP(deckKey);
      const label = container.querySelector(`#eq-val-${deckKey}-${band}`);
      if (label) {
        label.textContent = `${d.eq[band] > 0 ? '+' : ''}${d.eq[band]}dB`;
      }
    });
    slider.addEventListener('dblclick', () => {
      const d = mixerEngine.decks[deckKey];
      d.eq[band] = 0;
      d.kill[band] = false;
      slider.value = '0';
      mixerEngine.applyDeckDSP(deckKey);
      const label = container.querySelector(`#eq-val-${deckKey}-${band}`);
      if (label) label.textContent = '0dB';
    });
  });

  container.querySelectorAll('[data-kill-deck]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const deckKey = btn.dataset.killDeck;
      const band = btn.dataset.killBand;
      const d = mixerEngine.decks[deckKey];
      d.kill[band] = !d.kill[band];
      soundEngine.playCuePadClick(520);
      mixerEngine.applyDeckDSP(deckKey);
      btn.classList.toggle('active', d.kill[band]);
      const label = container.querySelector(`#eq-val-${deckKey}-${band}`);
      if (label) {
        label.textContent = d.kill[band] ? 'KILL' : `${d.eq[band] > 0 ? '+' : ''}${d.eq[band]}dB`;
      }
    });
  });

  // Sweep Filter Sliders
  container.querySelectorAll('[data-filter-deck]').forEach((slider) => {
    const deckKey = slider.dataset.filterDeck;
    slider.addEventListener('input', (e) => {
      const d = mixerEngine.decks[deckKey];
      d.filterVal = parseInt(e.target.value, 10) || 0;
      mixerEngine.applyDeckDSP(deckKey);
      const label = container.querySelector(`#fltr-val-${deckKey}`);
      if (label) {
        label.textContent = d.filterVal < -4 ? 'LPF' : d.filterVal > 4 ? 'HPF' : 'BYP';
      }
    });
    slider.addEventListener('dblclick', () => {
      const d = mixerEngine.decks[deckKey];
      d.filterVal = 0;
      slider.value = '0';
      mixerEngine.applyDeckDSP(deckKey);
      const label = container.querySelector(`#fltr-val-${deckKey}`);
      if (label) label.textContent = 'BYP';
    });
  });

  // Channel Volume Sliders
  container.querySelectorAll('[data-vol-deck]').forEach((slider) => {
    slider.addEventListener('input', (e) => {
      const deckKey = slider.dataset.volDeck;
      const d = mixerEngine.decks[deckKey];
      d.volume = parseFloat(e.target.value) || 0;
      mixerEngine.applyDeckDSP(deckKey);
    });
  });

  // Crossfader Slider & Cut Snaps
  const xfSlider = container.querySelector('#dj-crossfader-slider');
  if (xfSlider) {
    xfSlider.addEventListener('input', (e) => {
      mixerEngine.crossfader = parseFloat(e.target.value) || 0;
      mixerEngine.applyCrossfader();
    });
  }

  container.querySelectorAll('[data-xf-snap]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mixerEngine.crossfader = parseFloat(btn.dataset.xfSnap) || 0;
      if (xfSlider) xfSlider.value = String(mixerEngine.crossfader);
      soundEngine.playWheelTick(1.3);
      mixerEngine.applyCrossfader();
    });
  });
}

function startMixerVisualLoop(container) {
  if (mixerEngine.rafId) {
    cancelAnimationFrame(mixerEngine.rafId);
  }

  const tick = () => {
    if (!document.body.contains(container)) return;

    ['A', 'B'].forEach((deckKey) => {
      const d = mixerEngine.decks[deckKey];
      const audio = d.audio;

      // Enforce 4-beat loop if active
      if (d.loopActive && !audio.paused && audio.currentTime >= d.loopEnd) {
        audio.currentTime = d.loopStart;
      }

      // Spin mini jog platter
      if (!audio.paused) {
        const rate = 1 + d.pitchPercent / 100;
        d.platterAngle = (d.platterAngle + 1.8 * rate) % 360;
        const jogEl = container.querySelector(`#deck-jog-${deckKey}`);
        if (jogEl) {
          jogEl.style.transform = `rotate(${d.platterAngle.toFixed(1)}deg)`;
        }
      }

      // Update time readout
      const timeEl = container.querySelector(`#deck-time-${deckKey}`);
      if (timeEl) {
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
        timeEl.textContent = `${fmtSec(audio.currentTime)} / ${fmtSec(dur)}`;
      }

      // Draw Monochrome Waveform + Playhead + VU Meter
      const canvas = container.querySelector(`#deck-wave-${deckKey}`);
      const vuEl = container.querySelector(`#vu-meter-${deckKey}`);
      let peakLevel = 0;

      if (d.nodes && !audio.paused) {
        d.nodes.analyser.getByteTimeDomainData(d.nodes.timeData);
        let sumSq = 0;
        for (let i = 0; i < d.nodes.timeData.length; i++) {
          const centered = (d.nodes.timeData[i] - 128) / 128;
          sumSq += centered * centered;
        }
        peakLevel = Math.min(1, Math.sqrt(sumSq / d.nodes.timeData.length) * 3.4);
      }

      if (vuEl) {
        const litCount = Math.round(peakLevel * 8);
        vuEl.querySelectorAll('.dj-vu-seg').forEach((seg) => {
          const segIdx = parseInt(seg.dataset.seg, 10);
          seg.classList.toggle('lit', segIdx < litCount);
        });
      }

      if (canvas) {
        const ctx2d = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        ctx2d.clearRect(0, 0, w, h);

        // Background beat grid lines
        ctx2d.strokeStyle = 'rgba(242, 240, 235, 0.1)';
        ctx2d.lineWidth = 1;
        for (let x = 0; x < w; x += 26) {
          ctx2d.beginPath();
          ctx2d.moveTo(x, 0);
          ctx2d.lineTo(x, h);
          ctx2d.stroke();
        }

        // Waveform bars
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
        const progress = Math.max(0, Math.min(1, (audio.currentTime || 0) / dur));
        const barCount = 52;
        const barW = w / barCount;
        const seedStr = (d.track?.title || deckKey) + deckKey;

        for (let i = 0; i < barCount; i++) {
          const barRatio = i / barCount;
          const hash = Math.sin((i + 1) * 12.9898 + seedStr.charCodeAt(i % seedStr.length)) * 43758.5453;
          const baseAmp = 0.22 + (hash - Math.floor(hash)) * 0.65;
          const liveMod =
            !audio.paused && d.nodes
              ? ((d.nodes.timeData[i % d.nodes.timeData.length] - 128) / 128) * 0.35
              : 0;
          const amp = Math.max(0.12, Math.min(0.95, baseAmp + liveMod));
          const barH = amp * (h - 8);
          const y = (h - barH) / 2;

          ctx2d.fillStyle = barRatio <= progress ? '#F2F0EB' : 'rgba(242, 240, 235, 0.25)';
          ctx2d.fillRect(i * barW + 1, y, Math.max(2, barW - 2), barH);
        }

        // Loop window highlight if active
        if (d.loopActive && dur > 0) {
          const lx = (d.loopStart / dur) * w;
          const lw = Math.max(6, ((d.loopEnd - d.loopStart) / dur) * w);
          ctx2d.fillStyle = 'rgba(242, 240, 235, 0.16)';
          ctx2d.fillRect(lx, 0, lw, h);
        }

        // Playhead line
        const px = progress * w;
        ctx2d.fillStyle = '#F2F0EB';
        ctx2d.fillRect(Math.max(0, px - 1), 0, 2, h);
      }
    });

    mixerEngine.rafId = requestAnimationFrame(tick);
  };

  mixerEngine.rafId = requestAnimationFrame(tick);
}
