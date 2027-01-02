#!/usr/bin/env python3
"""
Local Development & Production-Ready Static + Range + Live Drive Sync + Spotify Web API Server
Follows Spotify's official 'Build with Agents' (Personal Tier) guidelines:
- Uses loopback Redirect URI: http://127.0.0.1:5173/callback (never localhost)
- Keeps SPOTIFY_CLIENT_SECRET strictly server-side in `.env`
- Refreshes access tokens with EXPIRY_MARGIN_MS = 60s
- Handles 429 (QUOTA_EXCEEDED vs Retry-After) and 403 (Premium / Allowlist / Scopes)
- Caches Spotify responses for 60s and never feeds Spotify content into any AI/LLM model.
"""
import base64
import json
import os
import re
import secrets
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import HTTPServer, SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT_DIR = Path(__file__).resolve().parent
ENV_PATH = ROOT_DIR / ".env"
sys.path.insert(0, str(ROOT_DIR / "scripts"))
from sync_drive import sync_drive  # noqa: E402

PORT = int(os.environ.get("PORT", "5173"))
# This machine only by default. Use HOST=0.0.0.0 to open the site on other devices on your network.
HOST = os.environ.get("HOST", "127.0.0.1")
SPOTIFY_REDIRECT_URI = f"http://127.0.0.1:{PORT}/callback"
SPOTIFY_AUTHORIZE_URL = "https://accounts.spotify.com/authorize"
SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token"
SPOTIFY_SCOPES = "playlist-read-private user-read-currently-playing user-read-recently-played"
EXPIRY_MARGIN_SEC = 60

SSL_CTX = ssl._create_unverified_context()

# Server-side token & response cache
SPOTIFY_STATE = {
    "oauth_state": None,
    "access_token": None,
    "expires_at": 0,
    "quota_exceeded_until": 0,
    "retry_after_until": 0,
    "cached_overview": None,
    "cached_at": 0,
    "playlist_tracks_cache": {},
}


def load_dotenv_dict() -> dict:
    env = {}
    if ENV_PATH.exists():
        for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def get_spotify_config():
    env = load_dotenv_dict()
    client_id = env.get("SPOTIFY_CLIENT_ID") or env.get("VITE_SPOTIFY_CLIENT_ID") or os.environ.get("SPOTIFY_CLIENT_ID", "")
    client_secret = env.get("SPOTIFY_CLIENT_SECRET") or env.get("VITE_SPOTIFY_CLIENT_SECRET") or os.environ.get("SPOTIFY_CLIENT_SECRET", "")
    refresh_token = env.get("SPOTIFY_REFRESH_TOKEN") or env.get("VITE_SPOTIFY_REFRESH_TOKEN") or os.environ.get("SPOTIFY_REFRESH_TOKEN", "")
    if client_id in {"", "your-client-id-here"}:
        client_id = ""
    if client_secret in {"", "your-client-secret-here"}:
        client_secret = ""
    return client_id, client_secret, refresh_token


def save_refresh_token_to_dotenv(new_refresh_token: str):
    if not new_refresh_token:
        return
    if not ENV_PATH.exists():
        ENV_PATH.write_text(f"SPOTIFY_REFRESH_TOKEN={new_refresh_token}\n", encoding="utf-8")
        return
    lines = ENV_PATH.read_text(encoding="utf-8").splitlines()
    updated = False
    out = []
    for line in lines:
        if line.strip().startswith("SPOTIFY_REFRESH_TOKEN="):
            out.append(f"SPOTIFY_REFRESH_TOKEN={new_refresh_token}")
            updated = True
        else:
            out.append(line)
    if not updated:
        out.append(f"SPOTIFY_REFRESH_TOKEN={new_refresh_token}")
    ENV_PATH.write_text("\n".join(out) + "\n", encoding="utf-8")


def exchange_or_refresh_token(grant_payload: dict) -> dict:
    client_id, client_secret, _ = get_spotify_config()
    basic = base64.b64encode(f"{client_id}:{client_secret}".encode("utf-8")).decode("ascii")
    body = urllib.parse.urlencode(grant_payload).encode("utf-8")
    req = urllib.request.Request(
        SPOTIFY_TOKEN_URL,
        data=body,
        method="POST",
        headers={
            "Authorization": f"Basic {basic}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
    )
    with urllib.request.urlopen(req, context=SSL_CTX, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    SPOTIFY_STATE["access_token"] = data["access_token"]
    SPOTIFY_STATE["expires_at"] = time.time() + int(data.get("expires_in", 3600))
    if data.get("refresh_token"):
        save_refresh_token_to_dotenv(data["refresh_token"])
    return data


def get_valid_access_token() -> str:
    client_id, client_secret, refresh_token = get_spotify_config()
    if not client_id or not client_secret or not refresh_token:
        return ""
    if SPOTIFY_STATE["access_token"] and time.time() < SPOTIFY_STATE["expires_at"] - EXPIRY_MARGIN_SEC:
        return SPOTIFY_STATE["access_token"]

    data = exchange_or_refresh_token({
        "grant_type": "refresh_token",
        "refresh_token": refresh_token,
    })
    return data.get("access_token", "")


def spotify_api_get(url: str, access_token: str):
    now = time.time()
    if now < SPOTIFY_STATE["quota_exceeded_until"]:
        raise RuntimeError("QUOTA_EXCEEDED: Spotify Personal app quota reached; automatic calls paused.")
    if now < SPOTIFY_STATE["retry_after_until"]:
        wait_s = int(SPOTIFY_STATE["retry_after_until"] - now)
        raise RuntimeError(f"RATE_LIMITED: Waiting {wait_s}s per Retry-After header.")

    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {access_token}",
            "Accept": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, context=SSL_CTX, timeout=12) as resp:
            if resp.status == 204:
                return None
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raw_body = e.read().decode("utf-8", errors="ignore")
        if e.code == 429:
            retry_after = int(e.headers.get("Retry-After", "30"))
            if "QUOTA_EXCEEDED" in raw_body:
                SPOTIFY_STATE["quota_exceeded_until"] = time.time() + 900
                raise RuntimeError(
                    "429 QUOTA_EXCEEDED: Personal app request quota exceeded. Stopping automatic retries."
                )
            SPOTIFY_STATE["retry_after_until"] = time.time() + retry_after
            raise RuntimeError(f"429 Rate Limited by Spotify. Retry-After: {retry_after}s.")
        if e.code == 403:
            raise RuntimeError(
                "403 Forbidden from Spotify: Likely causes on a Personal app — (1) app owner needs Spotify Premium, "
                "(2) signed-in user isn't on the 5-user allowlist in Developer Dashboard -> User Management, "
                "or (3) missing playlist-read-private scope (re-authorize via Connect Spotify)."
            )
        if e.code == 401:
            SPOTIFY_STATE["access_token"] = None
        raise RuntimeError(f"Spotify HTTP {e.code}: {raw_body[:180]}")


class RangeAndSyncHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def translate_path(self, path):
        """Serve only the site itself, never .env, server code or scripts."""
        resolved = Path(super().translate_path(path)).resolve()
        if resolved == ROOT_DIR:
            return str(ROOT_DIR / "index.html")
        try:
            parts = resolved.relative_to(ROOT_DIR).parts
        except ValueError:
            parts = ()
        allowed = parts == ("index.html",) or (parts and parts[0] in {"src", "public"})
        if not allowed or any(p.startswith(".") for p in parts):
            return str(ROOT_DIR / "public" / "__not_served__")
        return str(resolved)

    def list_directory(self, path):
        self.send_error(404, "File not found")
        return None

    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Permissions-Policy", 'autoplay=(self "*")')
        clean_path = urlparse(self.path).path.lower()
        if clean_path.endswith((".mp4", ".m4a", ".woff2", ".ttf", ".jpg", ".zip")):
            self.send_header("Cache-Control", "public, max-age=3600")
        else:
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        super().end_headers()

    def _send_json(self, status_code: int, data: dict):
        payload = json.dumps(data).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/drive-sync":
            self._handle_drive_sync(parsed)
        elif parsed.path == "/api/clip-cues":
            self._handle_save_clip_cues()
        else:
            self.send_error(404, "Endpoint not found")

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/drive-sync":
            self._handle_drive_sync(parsed)
            return
        if parsed.path == "/api/clip-cues":
            self._handle_get_clip_cues()
            return
        if parsed.path == "/api/spotify/login":
            self._handle_spotify_login()
            return
        if parsed.path == "/callback":
            self._handle_spotify_callback(parsed)
            return
        if parsed.path == "/api/spotify/overview":
            self._handle_spotify_overview()
            return
        if parsed.path == "/api/spotify/playlist-tracks":
            self._handle_spotify_playlist_tracks(parsed)
            return
        if parsed.path == "/api/mixer/stream":
            self._handle_mixer_stream(parsed)
            return

        if parsed.path.startswith("/media/"):
            self.path = "/public" + parsed.path

        range_header = self.headers.get("Range")
        if range_header:
            self._serve_byte_range(range_header)
        else:
            super().do_GET()

    def _handle_spotify_login(self):
        client_id, client_secret, _ = get_spotify_config()
        if not client_id or not client_secret:
            self._send_json(
                400,
                {
                    "ok": False,
                    "error": "Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in /home/pranav.manie/Downloads/easymanie-epk/.env first.",
                    "redirectUriRequired": SPOTIFY_REDIRECT_URI,
                },
            )
            return

        state_token = secrets.token_hex(16)
        SPOTIFY_STATE["oauth_state"] = state_token
        params = urllib.parse.urlencode({
            "response_type": "code",
            "client_id": client_id,
            "scope": SPOTIFY_SCOPES,
            "redirect_uri": SPOTIFY_REDIRECT_URI,
            "state": state_token,
        })
        self.send_response(302)
        self.send_header("Location", f"{SPOTIFY_AUTHORIZE_URL}?{params}")
        self.end_headers()

    def _handle_spotify_callback(self, parsed):
        qs = parse_qs(parsed.query)
        err = qs.get("error", [None])[0]
        code = qs.get("code", [None])[0]
        if err or not code:
            self._send_json(400, {"ok": False, "error": err or "Missing code parameter from Spotify."})
            return

        try:
            exchange_or_refresh_token({
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": SPOTIFY_REDIRECT_URI,
            })
            SPOTIFY_STATE["cached_overview"] = None
            self.send_response(302)
            self.send_header("Location", f"http://127.0.0.1:{PORT}/?spotify=connected")
            self.end_headers()
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": f"Token exchange failed: {exc}"})

    def _handle_spotify_overview(self):
        client_id, client_secret, refresh_token = get_spotify_config()
        if not client_id or not client_secret:
            self._send_json(
                200,
                {
                    "ok": True,
                    "status": "NEEDS_ENV_CREDENTIALS",
                    "redirectUri": SPOTIFY_REDIRECT_URI,
                    "loginUrl": f"http://127.0.0.1:{PORT}/api/spotify/login",
                    "message": "Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env, and register http://127.0.0.1:5173/callback in Spotify Developer Dashboard.",
                },
            )
            return

        if not refresh_token:
            self._send_json(
                200,
                {
                    "ok": True,
                    "status": "NEEDS_USER_AUTH",
                    "redirectUri": SPOTIFY_REDIRECT_URI,
                    "loginUrl": f"http://127.0.0.1:{PORT}/api/spotify/login",
                    "message": "Credentials found in .env! Click 'connect spotify' to authorize via http://127.0.0.1:5173/callback.",
                },
            )
            return

        # Serve 60s cached response to respect Personal app rate limits/quotas
        if SPOTIFY_STATE["cached_overview"] and (time.time() - SPOTIFY_STATE["cached_at"] < 60):
            self._send_json(200, SPOTIFY_STATE["cached_overview"])
            return

        try:
            token = get_valid_access_token()
            playlists_page = spotify_api_get("https://api.spotify.com/v1/me/playlists?limit=20", token) or {}
            now_data = spotify_api_get("https://api.spotify.com/v1/me/player/currently-playing", token)
            recent_data = spotify_api_get("https://api.spotify.com/v1/me/player/recently-played?limit=6", token) or {}

            playlists = []
            for pl in playlists_page.get("items") or []:
                if not pl:
                    continue
                images = pl.get("images") or []
                playlists.append({
                    "id": pl.get("id"),
                    "name": pl.get("name"),
                    "public": pl.get("public"),
                    "imageUrl": images[0].get("url") if images else "",
                    "totalItems": (pl.get("items") or pl.get("tracks") or {}).get("total", 0),
                    "ownerName": (pl.get("owner") or {}).get("display_name") or "easymanie",
                    "spotifyUrl": (pl.get("external_urls") or {}).get("spotify", "https://open.spotify.com"),
                })

            now_playing = None
            if now_data and now_data.get("item"):
                item = now_data["item"]
                now_playing = {
                    "id": item.get("id"),
                    "title": item.get("name"),
                    "artist": ", ".join(a.get("name", "") for a in (item.get("artists") or [])),
                    "isPlaying": bool(now_data.get("is_playing")),
                    "spotifyTrackId": item.get("id"),
                    "spotifyUrl": (item.get("external_urls") or {}).get("spotify", "https://open.spotify.com"),
                }

            recent_tracks = []
            for entry in recent_data.get("items") or []:
                tr = entry.get("track") or {}
                if not tr.get("id"):
                    continue
                recent_tracks.append({
                    "id": tr.get("id"),
                    "title": tr.get("name"),
                    "artist": ", ".join(a.get("name", "") for a in (tr.get("artists") or [])),
                    "spotifyTrackId": tr.get("id"),
                    "spotifyUrl": (tr.get("external_urls") or {}).get("spotify", "https://open.spotify.com"),
                })

            overview = {
                "ok": True,
                "status": "CONNECTED",
                "redirectUri": SPOTIFY_REDIRECT_URI,
                "playlists": playlists,
                "nowPlaying": now_playing,
                "recentTracks": recent_tracks,
            }
            SPOTIFY_STATE["cached_overview"] = overview
            SPOTIFY_STATE["cached_at"] = time.time()
            self._send_json(200, overview)
        except Exception as exc:
            self._send_json(
                200,
                {
                    "ok": False,
                    "status": "API_ERROR",
                    "redirectUri": SPOTIFY_REDIRECT_URI,
                    "loginUrl": f"http://127.0.0.1:{PORT}/api/spotify/login",
                    "error": str(exc),
                },
            )

    def _handle_spotify_playlist_tracks(self, parsed):
        qs = parse_qs(parsed.query)
        pl_id = (qs.get("id", [""])[0] or "").strip()
        if not pl_id:
            self._send_json(400, {"ok": False, "error": "Missing playlist id"})
            return

        cache_entry = SPOTIFY_STATE["playlist_tracks_cache"].get(pl_id)
        if cache_entry and (time.time() - cache_entry["at"] < 300):
            self._send_json(200, cache_entry["payload"])
            return

        try:
            token = get_valid_access_token()
            if not token:
                self._send_json(200, {"ok": False, "tracks": [], "error": "Spotify token not configured"})
                return

            try:
                data = spotify_api_get(f"https://api.spotify.com/v1/playlists/{pl_id}/items?limit=40", token) or {}
            except Exception:
                data = spotify_api_get(f"https://api.spotify.com/v1/playlists/{pl_id}/tracks?limit=40", token) or {}

            tracks = []
            for row in data.get("items") or []:
                if not row:
                    continue
                tr = row.get("item") or row.get("track") or {}
                tid = tr.get("id")
                title = tr.get("name")
                if not tid or not title:
                    continue
                artists = ", ".join(a.get("name", "") for a in (tr.get("artists") or []) if a.get("name"))
                dur_ms = int(tr.get("duration_ms") or 180000)
                tracks.append({
                    "id": tid,
                    "title": title,
                    "artist": artists or "Unknown Artist",
                    "durationMs": dur_ms,
                    "previewUrl": tr.get("preview_url") or "",
                    "spotifyUrl": (tr.get("external_urls") or {}).get("spotify", f"https://open.spotify.com/track/{tid}"),
                })

            payload = {"ok": True, "playlistId": pl_id, "tracks": tracks}
            SPOTIFY_STATE["playlist_tracks_cache"][pl_id] = {"at": time.time(), "payload": payload}
            self._send_json(200, payload)
        except Exception as exc:
            self._send_json(200, {"ok": False, "playlistId": pl_id, "tracks": [], "error": str(exc)})

    def _handle_mixer_stream(self, parsed):
        qs = parse_qs(parsed.query)
        raw_id = (qs.get("id", ["track"])[0] or "track").strip()
        title = (qs.get("title", [""])[0] or "").strip()
        artist = (qs.get("artist", [""])[0] or "").strip()

        safe_id = re.sub(r"[^a-zA-Z0-9_-]", "", raw_id)[:48] or "default"
        cache_dir = ROOT_DIR / "public" / "media" / "mixer-cache"
        cache_dir.mkdir(parents=True, exist_ok=True)
        cached_file = cache_dir / f"{safe_id}.m4a"

        if not cached_file.exists() or cached_file.stat().st_size < 4096:
            queries = []
            if title and artist:
                queries.append(f"{title} {artist}")
            if title:
                queries.append(title)
            if artist:
                queries.append(artist)

            preview_url = ""
            for q_str in queries:
                try:
                    encoded_q = urllib.parse.quote(q_str)
                    it_url = f"https://itunes.apple.com/search?term={encoded_q}&media=music&limit=3"
                    req = urllib.request.Request(it_url, headers={"User-Agent": "Mozilla/5.0"})
                    with urllib.request.urlopen(req, context=SSL_CTX, timeout=10) as resp:
                        it_data = json.loads(resp.read().decode("utf-8"))
                        results = it_data.get("results") or []
                        for r in results:
                            if r.get("previewUrl"):
                                preview_url = r["previewUrl"]
                                break
                    if preview_url:
                        break
                except Exception:
                    continue

            if preview_url:
                try:
                    areq = urllib.request.Request(preview_url, headers={"User-Agent": "Mozilla/5.0"})
                    with urllib.request.urlopen(areq, context=SSL_CTX, timeout=15) as aresp:
                        audio_bytes = aresp.read()
                        if len(audio_bytes) >= 4096:
                            cached_file.write_bytes(audio_bytes)
                except Exception:
                    pass

        if cached_file.exists() and cached_file.stat().st_size >= 4096:
            self.path = f"/public/media/mixer-cache/{safe_id}.m4a"
        else:
            self.path = "/public/media/welcome-to-leonida.m4a"

        range_header = self.headers.get("Range")
        if range_header:
            self._serve_byte_range(range_header)
        else:
            super().do_GET()

    def _handle_drive_sync(self, parsed):
        qs = parse_qs(parsed.query)
        download = qs.get("download", ["0"])[0] == "1"
        try:
            manifest = sync_drive(download_media=download)
            self._send_json(200, {"ok": True, "manifest": manifest})
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": str(exc)})

    def _handle_get_clip_cues(self):
        cues_path = ROOT_DIR / "src" / "data" / "clipCues.json"
        if cues_path.exists():
            try:
                data = json.loads(cues_path.read_text(encoding="utf-8"))
                self._send_json(200, {"ok": True, "cues": data})
                return
            except Exception:
                pass
        self._send_json(200, {"ok": True, "cues": {}})

    def _handle_save_clip_cues(self):
        cues_path = ROOT_DIR / "src" / "data" / "clipCues.json"
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            incoming = json.loads(raw)
            existing = {}
            if cues_path.exists():
                try:
                    existing = json.loads(cues_path.read_text(encoding="utf-8"))
                except Exception:
                    existing = {}
            if "cues" in incoming and isinstance(incoming["cues"], dict):
                existing.update(incoming["cues"])
            elif "id" in incoming:
                existing[incoming["id"]] = incoming
            cues_path.parent.mkdir(parents=True, exist_ok=True)
            cues_path.write_text(json.dumps(existing, indent=2), encoding="utf-8")
            self._send_json(200, {"ok": True, "cues": existing})
        except Exception as exc:
            self._send_json(500, {"ok": False, "error": str(exc)})

    def _serve_byte_range(self, range_header: str):
        path = self.translate_path(self.path)
        if not os.path.isfile(path):
            self.send_error(404, "File not found")
            return

        file_size = os.path.getsize(path)
        match = re.match(r"bytes=(\d+)-(\d*)", range_header)
        if not match:
            super().do_GET()
            return

        start = int(match.group(1))
        end = int(match.group(2)) if match.group(2) else file_size - 1
        end = min(end, file_size - 1)
        if start > end or start >= file_size:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{file_size}")
            self.end_headers()
            return

        length = end - start + 1
        ctype = self.guess_type(path)
        self.send_response(206)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
        self.send_header("Content-Length", str(length))
        self.end_headers()

        with open(path, "rb") as f:
            f.seek(start)
            remaining = length
            while remaining > 0:
                chunk = f.read(min(65536, remaining))
                if not chunk:
                    break
                try:
                    self.wfile.write(chunk)
                except (BrokenPipeError, ConnectionResetError):
                    break
                remaining -= len(chunk)


if __name__ == "__main__":
    print(f"\n========================================================")
    print(f" EASYMANIE // EPK-01 SERVER (SPOTIFY + DRIVE + RANGE)")
    print(f" Local URL:        http://127.0.0.1:{PORT}")
    print(f" Spotify Callback: {SPOTIFY_REDIRECT_URI}")
    print(f"========================================================\n")
    ThreadingHTTPServer.daemon_threads = True
    server = ThreadingHTTPServer((HOST, PORT), RangeAndSyncHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
        server.server_close()
