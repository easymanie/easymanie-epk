#!/usr/bin/env python3
"""
Zero-Git Python 3 GitHub Repository Uploader
Uploads all source, font, script, and documentation files in `easymanie-epk`
directly to your personal GitHub repository over HTTPS using only Python 3's standard library
(no `git` CLI required!).

Usage:
  GITHUB_REPO=your_username/easymanie-epk python3 scripts/push_to_github.py
  (you will be prompted for the token)
"""
import base64
import getpass
import json
import os
import ssl
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "").strip()
GITHUB_REPO = os.environ.get("GITHUB_REPO", "").strip()
BRANCH = os.environ.get("GITHUB_BRANCH", "main").strip()

SKIP_DIRS = {"node_modules", "dist", ".git", "__pycache__"}
SKIP_EXTENSIONS = {".mp4", ".mov", ".avi", ".mkv"}

# Ask for the token without echoing it, so it never lands in shell history.
if GITHUB_REPO and not GITHUB_TOKEN and sys.stdin.isatty():
    GITHUB_TOKEN = getpass.getpass("GitHub token (hidden): ").strip()

if not GITHUB_TOKEN or not GITHUB_REPO:
    print("\n========================================================")
    print(" easymanie — Zero-Git Python GitHub Uploader")
    print("========================================================")
    print("Usage:")
    print("  GITHUB_REPO=username/repo python3 scripts/push_to_github.py  (prompts for the token)\n")
    print("Or simply upload `/home/pranav.manie/Downloads/easymanie-epk-git-ready.zip`")
    print("via GitHub's web interface (Add file -> Upload files)!\n")
    raise SystemExit(0)

ctx = ssl.create_default_context()


def gh_request(method: str, path: str, payload=None):
    url = f"https://api.github.com/repos/{GITHUB_REPO}{path}"
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {GITHUB_TOKEN}",
            "Accept": "application/vnd.github+json",
            "Content-Type": "application/json",
            "User-Agent": "easymanie-epk-uploader",
        },
    )
    with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def collect_files():
    files = []
    for path in sorted(ROOT_DIR.rglob("*")):
        if path.is_dir():
            continue
        rel = path.relative_to(ROOT_DIR)
        if any(part in SKIP_DIRS for part in rel.parts):
            continue
        if rel.name in {".env", ".env.local", ".DS_Store"}:
            continue
        # Skip cached media binaries in public/media/videos and public/media/photos,
        # and the opening track (not ours to publish); include only .gitkeep
        if (
            len(rel.parts) >= 2
            and rel.parts[0] == "public"
            and rel.parts[1] == "media"
            and rel.name != ".gitkeep"
        ):
            continue
        if path.suffix.lower() in SKIP_EXTENSIONS:
            continue
        files.append((str(rel).replace("\\", "/"), path))
    return files


def upload_all():
    files = collect_files()
    print(f"Uploading {len(files)} files to https://github.com/{GITHUB_REPO} (branch: {BRANCH}) ...")
    for rel_path, full_path in files:
        content_b64 = base64.b64encode(full_path.read_bytes()).decode("ascii")
        sha = None
        try:
            existing = gh_request("GET", f"/contents/{rel_path}?ref={BRANCH}")
            sha = existing.get("sha")
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise

        body = {
            "message": f"Sync {rel_path}",
            "content": content_b64,
            "branch": BRANCH,
        }
        if sha:
            body["sha"] = sha

        gh_request("PUT", f"/contents/{rel_path}", body)
        print(f"  [ok] {rel_path}")

    print(f"\nDone! All {len(files)} files are live at https://github.com/{GITHUB_REPO}\n")


if __name__ == "__main__":
    upload_all()
