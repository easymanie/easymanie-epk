# `easymanie` EPK — Architecture, Design Decisions & Handoff Guide

This document records every architectural decision, interaction mechanic, and file responsibility built so far so you can seamlessly pick up development on your personal machine at any time.

---

## 1. Core Vision & Aesthetic Direction

- **Identity**: Electronic Press Kit (EPK) for **easymanie** (Pranav Manie), a Bangalore-based DJ and selector whose sets are *fast-paced, spunky, absolutely given to the rhythm, and energetic without needing drugs*.
- **Hardware Inspiration**: A minimalist synthesis of **Apple's 2004 Click-Wheel iPod** and **Pioneer's CDJ Jog Platter / Direct-Drive 12" Vinyl Turntable**.
- **Strictly Monochrome Restraint**:
  - Matte carbon black canvas (`#0A0A0A`), elevated dark surface (`#111111`), warm off-white foreground (`#F2F0EB`), muted stone grey (`#8E8C85`), and `1px` hairline dividers (`rgba(242, 240, 235, 0.14)`).
  - **Zero** neon colors, **zero** fake screws, **zero** SaaS cards or maximalist dashboard chrome.
- **Authentic iPod Classic Typography**:
  - Bundled locally in `public/fonts/`:
    - `ChicagoFLF.woff2` & `ChicagoFLF.ttf` (Susan Kare's classic Apple Chicago typeface used on monochrome iPods)
    - `ChiKareGo2.woff2` (pixel-faithful Chicago revival)
    - `Geneva.ttf` (classic Apple secondary UI font)

---

## 2. Opening Page & Wheel Mechanics

### A. Slow `2.4s` Staged Opening Reveal + *Welcome to Leonida* by Overmono
- On initial page load, the interface emerges slowly from pitch black over **`2.4 seconds`**:
  1. Outer monochrome wheel ring fades and scales in (`slowRevealWheelRing`).
  2. Clockwise numbers (`01`, `02`, `03`, `04`) fade in sequentially (`12h → 3h → 6h → 9h`).
  3. Center circle (`01 / about me`) and quiet top bar fade in.
- **Audio Track — Overmono — *Welcome to Leonida* (`0:00`)**:
  - `public/media/welcome-to-leonida.m4a` is remuxed as a standard non-fragmented `.m4a` (`180.00s` exact duration) and played from `0:00.00` via a `240x160` `<video id="theme-audio" autoplay>` element (for Chromium Media Engagement) with cosine S-curve fades (`fadeThemeVolumeTo`).
  - Automatically ducks/pauses whenever a gig video clip is pulled up in `02 / my clips`.

### B. Exact $45^\circ$ Halfway Quadrant Threshold Math & Magnetic Detent (`src/components/VinylTurntableDeck.js`)
- Ring numbers sit at exact $90^\circ$ intervals: `01` ($0^\circ$), `02` ($90^\circ$), `03` ($180^\circ$), `04` ($270^\circ$).
- Selection only switches once the wheel rotates **past the halfway mark ($45^\circ, 135^\circ, 225^\circ, 315^\circ$)**:
  ```js
  const nextIndex = Math.floor(((this.angle + 45) % 360) / 90);
  ```
- When released, a smooth **magnetic detent** settles the wheel notch onto the active number's $90^\circ$ mark.

---

## 3. Section 2 (`02 / my clips`): 3-Beat Turntable Morph & Up-to-Down 3D Vinyl Crate

### A. Slow 3-Beat Click-Wheel → 12" Vinyl Turntable Morph
When you choose `02 / my clips` on the opening wheel:
1. **Beat 1 (`0ms – 950ms`)**: Stays dead-center at full `440px` size while `01`–`04` slowly dissolve and concentric 12" vinyl grooves, wax sheen, strobe dots, and spindle materialize.
2. **Beat 2 (`950ms – 1750ms`)**: Still centered at full `440px` size, the **cue / tonearm assembly** and turntable plinth slowly fade and pivot into place.
3. **Beat 3 (`1750ms – 2800ms`)**: Smoothly shrinks from `440px → 336px` and glides to the left side while the **3D Vinyl Crate** expands in on the right (with zero layout jump).

### B. Real-Life Up-to-Down 3D Crate of Round 12" Vinyl Discs & Big Pulled-Up Video Stage
- All 21 clips from Google Drive are rendered as **actual round `308px` 12" grooved vinyl discs** stacked **front-to-back / vertically (`translateY` + `translateZ`)**.
- Scrolling up/down (or dragging vertically on the crate) updates `data-offset` in place at 60fps so the front vinyl disc pivots forward and down toward you (`rotateX(-68deg)`) while the record behind it steps forward.
- Clicking the front vinyl disc **pulls it up into a big `460px`-tall full-width video stage** alongside the turntable, drops the tonearm onto the spinning record, and lets you **scratch the video backwards and forwards** by rotating the turntable platter (with Web Audio vinyl scratch synthesis in `src/audio/clickSoundEngine.js`).
- Directly below the crate / video sits the **`what this clip means to me`** editorial block (editable in `src/data/epkOverrides.js`).

### C. 5-Beat Analog Vinyl Cue Ritual & Direct-Drive Motor Physics
- **Analog Vinyl Foley Synthesis (`src/audio/clickSoundEngine.js`)**: Synthesizes paper inner-sleeve friction slide, heavy 180g platter settle + brass spindle clink, damped tonearm cue-lever tick, stylus needle drop + warm analog lead-in groove crackle (`crackleBuffer`), Technics start/stop switch clicks, and needle lift.
- **Turntable State Machine & Motor Torque (`src/components/VinylTurntableDeck.js`)**: `cuePhase` (`idle` → `placing` → `cueing` → `lead-in` → `spinning-up` → `playing` → `braking` / `paused` → `lifting`), `platterRpm` (`0.0 → 1.0`) direct-drive torque acceleration and electronic braking, and intermediate outer-rim tonearm hover (`.tonearm-hover-rim`) before dropping into the groove (`.tonearm-engaged`).
- **Pitch-Unlocked Motor Ramping & Cue Visuals (`src/main.js`, `src/styles/hardware.css`)**: `rampVideoMotor()` with `preservesPitch = false` accelerates/brakes video speed and pitch together like real 12" wax (`0.26x → 1.0x`), while `[data-cue-state]` dims `.pulled-vinyl-video-stage` during `cueing` and `lead-in` until the needle drops and the motor spins up.

---

## 4. Section 4 (`04 / my playlists`): Live Spotify Library + Secondary 2-Deck Web Audio Club Mixer

- **Primary Tab (`01 // spotify library & selector` — default on open)**:
  - Implemented in [`server.py`](../server.py) and [`src/services/spotify.js`](../src/services/spotify.js) following Spotify's official *Build with Agents (Personal Tier)* guidelines:
    - Uses loopback Redirect URI **`http://127.0.0.1:5173/callback`**.
    - Keeps `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REFRESH_TOKEN` strictly server-side in `.env` (git-ignored).
    - Exposes `/api/spotify/login`, `/callback`, and `/api/spotify/overview` (fetching `/v1/me/playlists`, `/v1/me/player/currently-playing`, and `/v1/me/player/recently-played` with 60s token expiry margin, 60s caching, and `429` / `403` diagnostics).
    - Never feeds Spotify Web API responses into any AI or LLM model.
- **Secondary Tab (`02 // club mixer console (mix my playlists)`)**:
  - Implemented in [`src/components/PlaylistClubMixer.js`](../src/components/PlaylistClubMixer.js) + `server.py` endpoints `/api/spotify/playlist-tracks` and `/api/mixer/stream`.
  - Lets visitors browse tracks inside any of your live Spotify playlists and load them into **Deck A** and **Deck B**.
  - Full Web Audio API DSP graph per deck: `MediaElementAudioSourceNode` → 3-Band Isolator EQ (`LOW` 250Hz, `MID` 1kHz, `HI` 3.2kHz with instant `KILL` switches) → Sweep Filter (`LPF ↔ HPF`) → Channel Volume Fader → Equal-Power Crossfader (`◄ CUT A | A + B MIX | CUT B ►`) → `AnalyserNode` (live monochrome waveforms & 8-segment peak VU meters).
  - Includes spinning monochrome mini jog platters (drag to scratch/nudge), `PLAY`, `CUE`, `LOOP 4B`, `SYNC`, and `±16%` pitch/tempo sliders.
