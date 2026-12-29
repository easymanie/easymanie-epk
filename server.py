#!/usr/bin/env python3
"""
Local Development & Production-Ready Static + Range + Live Drive Sync Server
Supports:
- Byte-Range (`Range: bytes=start-end`) video streaming for instant 60fps vinyl wheel scrubbing
- `GET/POST /api/drive-sync` to re-crawl the live Google Drive folder on demand
"""
import json
import mimetypes
import os
import re
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT_DIR / "scripts"))
from sync_drive import sync_drive  # noqa: E402


class RangeAndSyncHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/drive-sync":
            self._handle_drive_sync(parsed)
        else:
            self.send_error(404, "Endpoint not found")

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/drive-sync":
            self._handle_drive_sync(parsed)
            return

        # Support clean public/ paths whether requested as `/media/...` or `/public/media/...`
        if parsed.path.startswith("/media/"):
            self.path = "/public" + parsed.path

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
            payload = json.dumps({"ok": True, "manifest": manifest}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        except Exception as exc:
            err_payload = json.dumps({"ok": False, "error": str(exc)}).encode("utf-8")
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(err_payload)))
            self.end_headers()
            self.wfile.write(err_payload)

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
    port = int(os.environ.get("PORT", "5173"))
    print(f"\n========================================================")
    print(f" EASYMANIE // EPK-01 SINGLE-VINYL DECK SERVER")
    print(f" Local URL: http://localhost:{port}")
    print(f"========================================================\n")
    server = HTTPServer(("0.0.0.0", port), RangeAndSyncHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
        server.server_close()
