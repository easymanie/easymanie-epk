#!/usr/bin/env python3
"""
Pure Python 3 Spotify Refresh Token Generator (Zero-NPM)
Usage:
  SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=yyy python3 scripts/get_spotify_token.py
"""
import base64
import json
import os
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

CLIENT_ID = os.environ.get("SPOTIFY_CLIENT_ID") or os.environ.get("VITE_SPOTIFY_CLIENT_ID")
CLIENT_SECRET = os.environ.get("SPOTIFY_CLIENT_SECRET") or os.environ.get("VITE_SPOTIFY_CLIENT_SECRET")
PORT = 8888
REDIRECT_URI = f"http://localhost:{PORT}/callback"
SCOPES = "user-read-currently-playing user-read-recently-played user-top-read"

if not CLIENT_ID or not CLIENT_SECRET:
    print("\n--- easymanie Spotify Token Generator (Python 3) ---")
    print("1. Create an app at https://developer.spotify.com/dashboard")
    print(f"2. Add Redirect URI: {REDIRECT_URI}")
    print("3. Run:")
    print("   SPOTIFY_CLIENT_ID=your_id SPOTIFY_CLIENT_SECRET=your_secret python3 scripts/get_spotify_token.py\n")
    raise SystemExit(0)

auth_url = (
    "https://accounts.spotify.com/authorize?"
    + urllib.parse.urlencode(
        {
            "response_type": "code",
            "client_id": CLIENT_ID,
            "scope": SCOPES,
            "redirect_uri": REDIRECT_URI,
        }
    )
)

print(f"\nOpen this URL in your browser:\n\n{auth_url}\n\nWaiting on {REDIRECT_URI} ...\n")


class CallbackHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/callback":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"Waiting for /callback...")
            return

        qs = urllib.parse.parse_qs(parsed.query)
        code = qs.get("code", [None])[0]
        if not code:
            self.send_response(400)
            self.end_headers()
            self.wfile.write(b"Missing code parameter.")
            return

        basic = base64.b64encode(f"{CLIENT_ID}:{CLIENT_SECRET}".encode()).decode()
        body = urllib.parse.urlencode(
            {
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": REDIRECT_URI,
            }
        ).encode()

        req = urllib.request.Request(
            "https://accounts.spotify.com/api/token",
            data=body,
            headers={
                "Authorization": f"Basic {basic}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            method="POST",
        )
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode())

        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"Success! Check your terminal for your VITE_SPOTIFY_REFRESH_TOKEN.")

        print("\nAdd these lines to your .env file:\n")
        print(f"VITE_SPOTIFY_CLIENT_ID={CLIENT_ID}")
        print(f"VITE_SPOTIFY_CLIENT_SECRET={CLIENT_SECRET}")
        print(f"VITE_SPOTIFY_REFRESH_TOKEN={data.get('refresh_token')}\n")
        raise SystemExit(0)


HTTPServer(("127.0.0.1", PORT), CallbackHandler).serve_forever()
