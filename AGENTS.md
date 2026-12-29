---
description: Architecture, choreography, and Spotify Web API (Personal Tier) rules for easymanie-epk.
---

# `easymanie-epk` Project Rules

## 1. Core UI & Interaction Invariants
- **Strictly Monochrome + Apple Chicago Font**: Keep the palette strictly monochrome (`#0A0A0A` background, `#111111` surface, `#F2F0EB` foreground, `1px` hairlines) using locally bundled `ChicagoFLF` / `ChiKareGo2` in `public/fonts/`.
- **Opening Wheel Math**: The 4 options (`01 about me`, `02 my clips`, `03 my sets`, `04 my playlists`) sit clockwise at `0°`, `90°`, `180°`, `270°`. Always preserve the exact `45°` halfway quadrant threshold (`Math.floor(((angle + 45) % 360) / 90)`) and magnetic detent loop.
- **Section 2 (`02 / my clips`)**:
  - Preserve the 3-beat morph sequence (`Stage 1: 0–950ms` centered 440px vinyl morph → `Stage 2: 950–1750ms` centered cue/tonearm intro → `Stage 3: 1750–2800ms` shrink & glide left while expanding the crate on the right).
  - Keep the crate stacked vertically/front-to-back (up-to-down `rotateX(-68deg)` flipping, never side-to-side) with pure round 12" vinyl discs (no rectangular boxes over the discs) and expand into the `460px` full-width video stage when pulled up.

## 2. Spotify Web API (Personal Tier) Compliance
- **Loopback Redirect URI**: Always use `http://127.0.0.1:5173/callback` (never `localhost`).
- **Secret Protection**: Keep `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REFRESH_TOKEN` strictly server-side in `.env` (git-ignored). Never expose secrets client-side or commit `.env`.
- **Verified Track & Playlist Embeds**: Never put fake/placeholder Spotify Track IDs in `SELECTOR_CRATE`; verify all track IDs via `/v1/search` and only embed playlists where `public !== false`.
- **AI/LLM Separation**: Never feed Spotify Web API responses into any AI or LLM model.
