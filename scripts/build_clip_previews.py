#!/usr/bin/env python3
"""
Builds the lightweight files Section 2 uses instead of the full-size clips:
  public/media/posters/{id}.jpg        400x400 still for the vinyl centre label
  public/media/scratch-audio/{id}.m4a  mono audio for the scratch effect

Needs ffmpeg. Originals are only read, and files that already exist are skipped,
so re-run it after syncing new clips from Drive:
  python3 scripts/build_clip_previews.py
"""
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

MEDIA = Path(__file__).resolve().parent.parent / "public" / "media"
POSTERS = MEDIA / "posters"
SCRATCH = MEDIA / "scratch-audio"


def run_ffmpeg(args, out: Path):
    # Write to a temp name first so an interrupted run never leaves a half-written file.
    tmp = out.with_name(f"tmp-{out.name}")
    subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", *args, str(tmp)], check=True)
    tmp.replace(out)


def build(video: Path) -> str:
    poster = POSTERS / f"{video.stem}.jpg"
    audio = SCRATCH / f"{video.stem}.m4a"
    if not poster.exists():
        crop = "crop='min(iw,ih)':'min(iw,ih)',scale=400:400"
        run_ffmpeg(["-ss", "0.5", "-i", str(video), "-frames:v", "1", "-vf", crop, "-q:v", "4"], poster)
    if not audio.exists():
        run_ffmpeg(["-i", str(video), "-vn", "-ac", "1", "-ar", "22050", "-c:a", "aac", "-b:a", "48k",
                    "-movflags", "+faststart"], audio)
    return f"  [ok] {video.stem}: {poster.stat().st_size // 1024} KB still, {audio.stat().st_size // 1024} KB audio"


def build_photo_poster(photo: Path) -> str:
    poster = POSTERS / f"{photo.stem}.jpg"
    if not poster.exists():
        crop = "crop='min(iw,ih)':'min(iw,ih)',scale=400:400"
        run_ffmpeg(["-i", str(photo), "-frames:v", "1", "-vf", crop, "-q:v", "4"], poster)
    return f"  [ok] photo label {photo.stem}: {poster.stat().st_size // 1024} KB still"


if __name__ == "__main__":
    POSTERS.mkdir(parents=True, exist_ok=True)
    SCRATCH.mkdir(parents=True, exist_ok=True)
    videos = sorted((MEDIA / "videos").glob("*.mp4"))
    photos = sorted((MEDIA / "photos").glob("*.jpg"))
    with ThreadPoolExecutor(max_workers=4) as pool:
        for line in pool.map(build, videos):
            print(line)
        for line in pool.map(build_photo_poster, photos):
            print(line)
    print(f"Done: {len(videos)} clips and {len(photos)} photo/poster labels.")
