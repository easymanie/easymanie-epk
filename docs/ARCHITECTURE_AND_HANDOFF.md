# `easymanie` EPK — Architecture, Design Decisions & Handoff Guide

This document records every architectural decision, interaction mechanic, and file responsibility built so far so you can seamlessly pick up development on your personal machine at any time.

---

## 1. Core Vision & Aesthetic Direction

- **Identity**: Electronic Press Kit (EPK) for **easymanie** (Pranav Manie), a Bangalore-based DJ and selector whose sets are *fast-paced, spunky, absolutely given to the rhythm, and energetic without needing drugs*.
- **Hardware Inspiration**: A minimalist synthesis of **Apple's 2004 Click-Wheel iPod** and **Pioneer's CDJ Jog Platter / Direct-Drive Vinyl Turntable**.
- **Strictly Monochrome Restraint**:
  - Matte carbon black canvas (`#0A0A0A`), elevated dark surface (`#111111`), warm off-white foreground (`#F2F0EB`), muted stone grey (`#8E8C85`), and `1px` hairline dividers (`rgba(242, 240, 235, 0.14)`).
  - **Zero** neon colors, **zero** fake screws, **zero** SaaS cards or maximalist dashboard chrome.
- **Authentic iPod Classic Typography**:
  - Bundled locally in `public/fonts/`:
    - `ChicagoFLF.woff2` & `ChicagoFLF.ttf` (Susan Kare's classic Apple Chicago typeface used on monochrome iPods)
    - `ChiKareGo2.woff2` (pixel-faithful Chicago revival)
    - `Geneva.ttf` (classic Apple secondary UI font)
  - No external Google Fonts dependencies.

---

## 2. Opening Wheel & Interaction Mechanics

### A. Big Clockwise-Numbered Opening Wheel (`src/components/VinylTurntableDeck.js`)
- On the opening screen (`state.activeSection === null`), there is **no separate rectangular menu list**. Instead, the sole centerpiece is a **`440px × 440px` monochrome wheel**:
  - **Clockwise Numbers on the Ring**:
    - **`01`** at **12 o'clock ($0^\circ$)** → `about me`
    - **`02`** at **3 o'clock ($90^\circ$)** → `my clips`
    - **`03`** at **6 o'clock ($180^\circ$)** → `my sets`
    - **`04`** at **9 o'clock ($270^\circ$)** → `my playlists`
  - **Dynamic Center Circle (`194px` diameter)**:
    - Displays the active index (`01`–`04`), the active option name (**`about me`**, **`my clips`**, **`my sets`**, or **`my playlists`**), and `click to enter`.

### B. Exact $45^\circ$ Halfway Quadrant Threshold Math & Magnetic Detent
- Each option owns a $90^\circ$ quadrant centered on its marker ($0^\circ, 90^\circ, 180^\circ, 270^\circ$).
- The switching thresholds sit at the **exact halfway angles** ($45^\circ, 135^\circ, 225^\circ, 315^\circ$), marked by subtle tick lines on the inner bezel:
  ```js
  const nextIndex = Math.floor(((this.angle + 45) % 360) / 90);
  ```
- When rotating clockwise from **`01` ($0^\circ$)** toward **`02` ($90^\circ$)**:
  - From $0^\circ$ to $44.9^\circ$, the wheel stays on **`01` (`about me`)**.
  - Only once the wheel rotates **beyond halfway ($> 45^\circ$)** does it switch to **`02` (`my clips`)**, firing the synthesized 1ms piezo click tick and cross-fading the center label.
- **Magnetic Detent Loop**: When the user releases the wheel (or stops scrolling for `> 220ms`), `startDetentLoop()` smoothly interpolates `this.angle` toward `this.activeIndex * 90` so the indicator notch settles cleanly on the active number.

### C. Smooth Phase-Out / Phase-In Transitions (`src/main.js` & `src/styles/hardware.css`)
- **Entering a Section (`transitionToSection`)**:
  1. Adds `.phase-out-wheel` (`320ms` cubic-bezier fade to `opacity: 0`, `scale(0.88)`, `blur(6px)`) to smoothly phase out the big wheel.
  2. Mounts the selected section with `.phase-in-start` and transitions it into center stage (`opacity: 1`, `scale(1) translateY(0)`, `blur(0)`).
- **Returning to the Wheel (`transitionToHomeWheel`)**:
  - Clicking **`‹ wheel`** (or pressing `Escape` / `Backspace` or clicking the `easymanie` wordmark) phases out the section (`300ms`) and phases the big wheel back in at the same option index.
- **`all view` Mode**:
  - Clicking **`all view`** in the top-right bar displays all 4 sections (`01 about me`, `02 my clips`, `03 my sets`, `04 my playlists`) in sequential order on one vertical monochrome page.

---

## 3. Repository Directory & File Map

```text
easymanie-epk/
├── index.html                      # Entry HTML (loads hardware.css & src/main.js natively)
├── server.py                       # Zero-npm Python 3 HTTP server (Byte-Range 206 + /api/drive-sync)
├── vite.config.js                  # Optional Vite config for personal laptop / cloud deploy
├── package.json                    # Optional npm scripts
├── .env.example                    # Template for Spotify & Open-Source LLM credentials
├── .gitignore                      # Ignores node_modules, .env, and large cached media binaries
├── public/
│   ├── fonts/                      # Bundled Apple Chicago (ChicagoFLF, ChiKareGo2) & Geneva fonts
│   └── media/
│       ├── photos/                 # Local cache of 13+ Google Drive press photos (git-ignored)
│       └── videos/                 # Local cache of 21+ Google Drive gig/blend videos (git-ignored)
├── scripts/
│   ├── sync_drive.py               # Pure Python 3 Google Drive crawler, downloader & ffmpeg optimizer
│   ├── sync-drive.mjs              # Node equivalent of the Drive crawler
│   ├── get_spotify_token.py        # Pure Python 3 OAuth helper for VITE_SPOTIFY_REFRESH_TOKEN
│   ├── get-spotify-token.js        # Node equivalent of the Spotify OAuth helper
│   └── push_to_github.py           # Zero-git Python 3 script to push source files via GitHub API
└── src/
    ├── main.js                     # App state, phase transitions, and section renderers (01–04 + all view)
    ├── audio/
    │   └── clickSoundEngine.js     # Web Audio API synthesizer (1ms iPod piezo click, vinyl thud, scrub grain)
    ├── components/
    │   └── VinylTurntableDeck.js   # Big clockwise 01–04 wheel with 45° halfway math & magnetic detent
    ├── data/
    │   ├── driveManifest.json      # Auto-generated manifest of 21 videos & 13 photos from Google Drive
    │   └── epkOverrides.js         # Human-editable bio, gig stories, side tracklists & selector crate
    ├── services/
    │   ├── spotify.js              # Spotify Refresh Token telemetry + curated crate fallback
    │   └── selectorAi.js           # Groq/OpenRouter/Ollama LLM recommender + offline Crate-Digger engine
    └── styles/
        └── hardware.css            # Strictly monochrome design system, Chicago @font-face & phase animations
```

---

## 4. Next-Phase Roadmap: Refining the 4 Inner Sections

When you pull this repo onto your personal machine (or continue in our next session), here is what we will focus on next inside each of the 4 sections:

1. **`01 / about me`**:
   - Refine your personal narrative, typography hierarchy, press photo presentation, and promoter/booking layout.
2. **`02 / my clips` (Single-Vinyl Video Turntable)**:
   - Make the single-vinyl loading, unloading, and forward/backward wheeling experience inside `my clips` feel as iconic and physical as the opening wheel, with curated clip titles and tight cuts.
3. **`03 / my sets` (Best Gigs + Stories + Side Tracklists)**:
   - Pair your specific Bangalore gigs (`BLRMassive 052`, `MassiveWeekender '26`, and the `5K0A...` / `C2564` camera rolls) with your real stories of why you loved each gig and accurate side-by-side tracklists.
4. **`04 / my playlists` (Spotify Live + Genre Recommender)**:
   - Connect your live Spotify Refresh Token + personal crate playlists and hook up the open-source LLM API on your personal machine.
