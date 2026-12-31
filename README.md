# `easymanie` — Minimalist Monochrome iPod Wheel & Single-Vinyl DJ Press Kit (EPK)

Interactive Electronic Press Kit (EPK) and personal website for **easymanie** (Pranav Manie — Bangalore-based DJ & selector).

Built with a **strictly monochrome** design system (`#0A0A0A` matte black, `#F2F0EB` warm off-white, `1px` hairline dividers), authentic locally-bundled **Apple iPod Classic (`ChicagoFLF` / `ChiKareGo2`)** typography, and **zero npm/node build requirements** so it runs out of the box on any machine with Python 3 (and also supports Vite/Vercel/Cloudflare Pages on your personal machine).

---

## 1. Quick Start (Any Machine)

### Option A: Zero-Dependency Python 3 Server (Recommended — Works Everywhere)
```bash
cd easymanie-epk
python3 server.py
```
Open **`http://localhost:5173`** in your browser.
- Supports **HTTP 206 Byte-Range streaming** (`Accept-Ranges: bytes`) for instant backward/forward vinyl video wheeling.
- Exposes **`GET/POST /api/drive-sync`** to re-crawl your live Google Drive folder on demand.

### Option B: Vite Dev Server (Optional on Personal Machine with Node.js)
```bash
npm install
npm run dev
```

---

## 2. Syncing Media from Google Drive (`Easymanie media`)

Your shared Google Drive folder (`https://drive.google.com/drive/folders/1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW`) is the **live source of truth**.

### Pull Latest Metadata & Download All Videos/Photos Locally
When you clone this repo onto your personal laptop (or after uploading new clips to Drive), run:
```bash
python3 scripts/sync_drive.py --download
```
This will:
1. Crawl `1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW` and all subfolders (`Photos`, `Videos`, or any new gig folders you create).
2. Update [`src/data/driveManifest.json`](./src/data/driveManifest.json) with all discovered videos (`EM-001` through `EM-021+`) and press photos.
3. Download the `.mp4` videos into `public/media/videos/` and `.jpg` photos into `public/media/photos/` (which are git-ignored so your GitHub repository stays under `200 KB`).

### Build Clip Previews (Run After Downloading New Clips)
```bash
python3 scripts/build_clip_previews.py
```
Uses `ffmpeg` to make the small label stills and scratch audio Section 2 loads instead of the full-size videos. Without it, the vinyl labels are blank and scratching falls back to a synthetic sound.

### Optimize Video Keyframes with `ffmpeg` (For Ultra-Smooth Backward Spinbacks)
Once `ffmpeg` is installed on your machine, run:
```bash
python3 scripts/sync_drive.py --optimize
```
This re-encodes cached `.mp4` files with a dense keyframe interval (`-g 12 -movflags +faststart`) so wheeling gig clips backward is frame-instant.

---

## 3. Connecting Spotify Live Telemetry & Open-Source LLM (Personal Laptop)

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### A. Generate Your Permanent Spotify Refresh Token (Pure Python 3)
```bash
SPOTIFY_CLIENT_ID=your_id SPOTIFY_CLIENT_SECRET=your_secret python3 scripts/get_spotify_token.py
```
Paste the printed `VITE_SPOTIFY_CLIENT_ID`, `VITE_SPOTIFY_CLIENT_SECRET`, and `VITE_SPOTIFY_REFRESH_TOKEN` into `.env`.

### B. Connect an Open-Source LLM ("Ask the Selector" in `04 / my playlists`)
Set `VITE_LLM_API_KEY` in `.env` (supports Groq's free `llama-3.3-70b-versatile`, OpenRouter, or local Ollama at `http://localhost:11434/v1`). When no key is present, the site automatically uses the built-in offline **Local Crate-Digger Engine** in [`src/services/selectorAi.js`](./src/services/selectorAi.js).

---

## 4. Uploading to GitHub (Even Without `git` CLI Installed)

If `git` is installed on your machine:
```bash
git init
git add .
git commit -m "Initial commit: easymanie monochrome iPod wheel EPK"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

If `git` is **not** installed (e.g., on this work laptop), you can either:
1. **Drag-and-drop `/home/pranav.manie/Downloads/easymanie-epk-git-ready.zip`** directly into GitHub's web uploader (`Add file -> Upload files`).
2. **Or run the zero-git Python uploader**:
   ```bash
   GITHUB_TOKEN=ghp_xxx GITHUB_REPO=your_username/easymanie-epk python3 scripts/push_to_github.py
   ```

---

## 5. Deep-Dive Architecture & Handoff Guide

See **[`docs/ARCHITECTURE_AND_HANDOFF.md`](./docs/ARCHITECTURE_AND_HANDOFF.md)** for a complete technical walkthrough of every module, mathematical formula, and the roadmap for our next phase (refining the content and layout inside each of the 4 sections).
