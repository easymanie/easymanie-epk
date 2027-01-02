#!/usr/bin/env python3
"""
Reads exact user-defined Cue A (`cueIn`), Cue B (`cueOut`), and `keep` flags from
`src/data/clipCues.json`, renders the trimmed playback cuts to:
  public/media/cuts/{id}.mp4
and builds the matching 1:1 mono scratch audio stems in:
  public/media/scratch-audio/{id}.m4a
"""
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
VIDEOS_DIR = ROOT_DIR / "public" / "media" / "videos"
CUTS_DIR = ROOT_DIR / "public" / "media" / "cuts"
SCRATCH_DIR = ROOT_DIR / "public" / "media" / "scratch-audio"
CUES_PATH = ROOT_DIR / "src" / "data" / "clipCues.json"
MANIFEST_PATH = ROOT_DIR / "src" / "data" / "driveManifest.json"


def get_duration(mp4_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(mp4_path),
        ]
    ).decode().strip()
    return float(out)


def process_clip(item):
    vid_id, file_name, cue_in, cue_out = item
    src = VIDEOS_DIR / f"{vid_id}.mp4"
    if not src.exists():
        return f"  [skip] {vid_id} ({file_name}) source missing"

    full_dur = get_duration(src)
    start_s = float(cue_in) if cue_in is not None else 0.0
    end_s = float(cue_out) if cue_out is not None else full_dur
    start_s = max(0.0, min(start_s, full_dur - 0.5))
    end_s = max(start_s + 0.5, min(end_s, full_dur))
    dur = round(end_s - start_s, 2)

    out_cut = CUTS_DIR / f"{vid_id}.mp4"
    out_scratch = SCRATCH_DIR / f"{vid_id}.m4a"
    tmp_cut = out_cut.with_name(f"tmp-{out_cut.name}")

    fade_out_st = max(0.3, round(dur - 0.25, 2))
    af_filter = f"afade=t=in:st=0:d=0.15,afade=t=out:st={fade_out_st}:d=0.25"
    vf_filter = "scale='min(1080,iw)':-2"

    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-nostdin",
            "-y",
            "-ss",
            str(start_s),
            "-t",
            str(dur),
            "-i",
            str(src),
            "-vf",
            vf_filter,
            "-af",
            af_filter,
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "23",
            "-g",
            "24",
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            "-movflags",
            "+faststart",
            str(tmp_cut),
        ],
        check=True,
    )
    tmp_cut.replace(out_cut)

    tmp_scratch = out_scratch.with_name(f"tmp-{out_scratch.name}")
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-nostdin",
            "-y",
            "-i",
            str(out_cut),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "22050",
            "-c:a",
            "aac",
            "-b:a",
            "48k",
            "-movflags",
            "+faststart",
            str(tmp_scratch),
        ],
        check=True,
    )
    tmp_scratch.replace(out_scratch)

    orig_mb = src.stat().st_size / (1024 * 1024)
    cut_mb = out_cut.stat().st_size / (1024 * 1024)
    return f"  [ok] {file_name} ({vid_id}): {start_s:.2f}s -> {end_s:.2f}s ({dur:.2f}s) | {orig_mb:.1f} MB -> {cut_mb:.1f} MB"


if __name__ == "__main__":
    CUTS_DIR.mkdir(parents=True, exist_ok=True)
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)
    cues = json.loads(CUES_PATH.read_text(encoding="utf-8")) if CUES_PATH.exists() else {}
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    tasks = []
    for v in manifest.get("vinyls", []):
        if v.get("mediaType") == "photo":
            continue
        vid_id = v["id"]
        c_entry = cues.get(vid_id, {})
        if c_entry.get("keep") is False:
            print(f"  [skipped by user] {v['fileName']} ({vid_id})")
            continue
        tasks.append((vid_id, v["fileName"], c_entry.get("cueIn"), c_entry.get("cueOut")))

    print(f"Rendering {len(tasks)} user-cued clips...")
    with ThreadPoolExecutor(max_workers=4) as pool:
        for line in pool.map(process_clip, tasks):
            print(line)
    print(f"Done! {len(tasks)} clips cropped to exact user cue points.")
