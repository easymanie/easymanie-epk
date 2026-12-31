#!/usr/bin/env python3
"""
Dynamic Google Drive Source-of-Truth Crawler & Local Media Cache
Crawls https://drive.google.com/drive/folders/1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW
and all subfolders (Photos, Videos, or any newly added gig folders),
minting a 12" Vinyl Record in `src/data/driveManifest.json` for every video clip
and indexing every press/gig photo.
"""
import html
import json
import os
import re
import subprocess
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
ROOT_FOLDER_ID = os.environ.get("VITE_DRIVE_FOLDER_ID", "1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW")
MANIFEST_PATH = ROOT_DIR / "src" / "data" / "driveManifest.json"
PUBLIC_VIDEOS_DIR = ROOT_DIR / "public" / "media" / "videos"
PUBLIC_PHOTOS_DIR = ROOT_DIR / "public" / "media" / "photos"

USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
)


def fetch_drive_folder_items(folder_id: str):
    url = f"https://drive.google.com/drive/folders/{folder_id}?usp=sharing"
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    raw_html = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", errors="ignore")
    body = html.unescape(raw_html)

    pattern = re.compile(r'data-id="([a-zA-Z0-9_-]{25,45})".*?data-tooltip="([^"]+)"')
    seen = {}
    for match in pattern.finditer(body):
        fid, tooltip = match.group(1), match.group(2).strip()
        if fid != folder_id and fid not in seen:
            seen[fid] = tooltip

    items = []
    for fid, tooltip in seen.items():
        is_folder = bool(
            re.search(r"Shared folder|Folder", tooltip, re.I)
            and not re.search(r"\.(mp4|mov|jpg|jpeg|png|webp|heic|m4v|webm)", tooltip, re.I)
        )
        clean_name = re.sub(r"\s+(Shared folder|Video|Image|Audio|PDF)$", "", tooltip, flags=re.I).strip()
        items.append({
            "id": fid,
            "name": clean_name,
            "rawTooltip": tooltip,
            "isFolder": is_folder,
        })
    return items


def infer_vinyl_metadata(file_item: dict, index: int, parent_folder: str):
    raw_base = re.sub(r"\.(mp4|mov|m4v|webm)$", "", file_item["name"], flags=re.I).strip()
    is_camera_clip = bool(re.match(r"^(5K0A\d+|C\d+|IMG_\d+|DSC\d+|MVI_\d+)$", raw_base, re.I))

    category = "blend"
    gig_group = "Signature Blends & Edits"
    display_title = raw_base
    subtitle = "LIVE CROWD // BLEND DUBPLATE"
    bpm = 132
    label_color = "#FF3B00"

    if is_camera_clip:
        category = "gig"
        num_match = re.search(r"5K0A(\d{4})", raw_base, re.I)
        num = int(num_match.group(1)) if num_match else 0
        if 1500 <= num < 2000:
            gig_group = "BLRMassive // Peak-Time Basement Session I"
            display_title = f"BLR Basement Rush // Take {raw_base}"
            subtitle = "CAM ROLL A • PEAK-TIME CROWD RELOAD"
            bpm = 138
            label_color = "#FF3B00"
        elif 3900 <= num < 4500:
            gig_group = "MassiveWeekender // Warehouse Session II"
            display_title = f"Warehouse Pressure // Take {raw_base}"
            subtitle = "CAM ROLL B • BREAKS & BASSLINE"
            bpm = 140
            label_color = "#00FF66"
        elif num >= 7200:
            gig_group = "Late Night Sweatbox // Session III"
            display_title = f"Sweatbox Reload // Take {raw_base}"
            subtitle = "CAM ROLL C • HANDS-IN-THE-AIR DROP"
            bpm = 134
            label_color = "#FFB800"
        else:
            gig_group = "Bangalore Club Cut // Session IV"
            display_title = f"Direct Booth Cut // {raw_base}"
            subtitle = "BOOTH CAPTURE • PURE RHYTHM"
            bpm = 130
            label_color = "#00E5FF"
    else:
        lower = raw_base.lower()
        clean = re.sub(r"^Copy of\s+", "", raw_base, flags=re.I)
        if "benga" in lower and "fred" in lower:
            display_title = "Benga × Fred Again.."
            subtitle = "UK DUBSTEP × GARAGE PRESSURE BLEND"
            bpm = 140
            label_color = "#FF3B00"
        elif "harder better" in lower:
            display_title = "Harder Better × Ghode Chitte × Kudiyan Brown"
            subtitle = "THREE-WAY FRENCH TOUCH × DESI CLUB FLIP"
            bpm = 128
            label_color = "#FFB800"
        elif "gxdswork" in lower or "eastern jam" in lower:
            display_title = "Gxdswork × Eastern Jam"
            subtitle = "CHASE & STATUS RELOAD × HEAVYWEIGHT BASS"
            bpm = 145
            label_color = "#00FF66"
        elif "woman" in lower and "masakali" in lower:
            display_title = "Woman × Masakali (Amapiano Flip)"
            subtitle = "DOJA CAT × A.R. RAHMAN LOG-DRUM EDIT"
            bpm = 114
            label_color = "#FF0055"
        elif "nasty girl" in lower or "smooth" in lower:
            display_title = "Nasty Girl × Smooth Operator"
            subtitle = "SADE × CLUB GROOVE TRANSITION"
            bpm = 124
            label_color = "#00E5FF"
        elif "nosleepbuddy" in lower or "kholkar" in lower:
            display_title = "nosleepbuddy × Sir Kholkar"
            subtitle = "HOMEGROWN UNDERGROUND SELECTOR BLEND"
            bpm = 136
            label_color = "#B400FF"
        elif "kendrick" in lower:
            display_title = "Kendrick Lamar // Club Dubplate"
            subtitle = "WEST COAST RHYTHM × PEAK-TIME REFIX"
            bpm = 130
            label_color = "#FF3B00"
        elif "hush" in lower:
            display_title = "Hush // Late-Night Dubplate"
            subtitle = "HYPNOTIC PERCUSSIVE CLUB ROLLER"
            bpm = 133
            label_color = "#00FF66"
        else:
            display_title = clean
            subtitle = (
                f"{parent_folder.upper()} DUBPLATE"
                if parent_folder and parent_folder != "Videos"
                else "SIGNATURE SELECTOR DUBPLATE"
            )
            bpm = 132
            label_color = "#FF3B00"

    catalog_no = f"EM-{index + 1:03d}"
    local_file = PUBLIC_VIDEOS_DIR / f"{file_item['id']}.mp4"
    has_local = local_file.exists() and local_file.stat().st_size > 20000

    return {
        "id": file_item["id"],
        "catalogNo": catalog_no,
        "fileName": file_item["name"],
        "parentFolder": parent_folder or "Videos",
        "category": category,
        "gigGroup": gig_group,
        "title": display_title,
        "subtitle": subtitle,
        "bpm": bpm,
        "labelColor": label_color,
        "hasLocalVideo": has_local,
        "localUrl": f"./public/media/videos/{file_item['id']}.mp4",
        "driveDownloadUrl": f"https://drive.usercontent.google.com/download?id={file_item['id']}&export=download&confirm=t",
        "drivePreviewUrl": f"https://drive.google.com/file/d/{file_item['id']}/preview",
        "driveThumbUrl": f"https://drive.google.com/thumbnail?id={file_item['id']}&sz=w800",
    }


def download_photo(file_id: str, file_name: str) -> bool:
    PUBLIC_PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
    target = PUBLIC_PHOTOS_DIR / f"{file_id}.jpg"
    if target.exists() and target.stat().st_size > 5000:
        return True
    thumb_url = f"https://drive.google.com/thumbnail?id={file_id}&sz=w1600"
    try:
        subprocess.run(
            ["curl", "-sL", "--fail", "--max-time", "45", "-o", str(target), thumb_url],
            check=True,
        )
        return target.exists() and target.stat().st_size > 5000
    except Exception as exc:
        print(f"  [warn] Photo download failed for {file_name}: {exc}")
        return False


def download_video(file_id: str, file_name: str) -> bool:
    PUBLIC_VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    target = PUBLIC_VIDEOS_DIR / f"{file_id}.mp4"
    if target.exists() and target.stat().st_size > 50000:
        print(f"  [cached] {file_name} ({target.stat().st_size // 1024} KB)")
        return True

    dl_url = f"https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t"
    print(f"  [downloading] {file_name} ({file_id}) ...")
    try:
        subprocess.run(
            ["curl", "-sL", "--fail", "--max-time", "120", "-o", str(target), dl_url],
            check=True,
        )
        if target.exists() and target.stat().st_size > 50000:
            # Verify it's actually video binary and not an HTML virus-scan warning page
            with open(target, "rb") as f:
                head = f.read(512)
            if b"<!DOCTYPE html" in head or b"<html" in head:
                html_text = head.decode("utf-8", errors="ignore")
                # Try confirm token extraction if needed
                target.unlink(missing_ok=True)
                return False
            print(f"  [ok] Saved {file_name} ({target.stat().st_size // (1024 * 1024)} MB)")
            return True
    except Exception as exc:
        print(f"  [warn] Video download failed for {file_name}: {exc}")
    target.unlink(missing_ok=True)
    return False


def sync_drive(download_media: bool = False, max_videos: int = 25):
    print(f"[sync_drive] Crawling Google Drive folder: {ROOT_FOLDER_ID} ...")
    root_items = fetch_drive_folder_items(ROOT_FOLDER_ID)

    videos = []
    photos = []

    def walk(items, parent_name):
        for item in items:
            if item["isFolder"]:
                print(f"[sync_drive] Entering subfolder: {item['name']} ({item['id']})")
                sub_items = fetch_drive_folder_items(item["id"])
                walk(sub_items, item["name"])
            elif re.search(r"\.(mp4|mov|m4v|webm)$", item["name"], re.I) or re.search(
                r"Video$", item["rawTooltip"], re.I
            ):
                videos.append({**item, "parentFolder": parent_name})
            elif re.search(r"\.(jpg|jpeg|png|webp|heic)$", item["name"], re.I) or re.search(
                r"Image$", item["rawTooltip"], re.I
            ):
                photos.append({**item, "parentFolder": parent_name})

    walk(root_items, "Root")

    # Sort so Named Signature Blends come first, then camera rolls sorted by name
    def sort_key(v):
        is_cam = 1 if re.match(r"^(5K0A\d+|C\d+)", v["name"], re.I) else 0
        return (is_cam, v["name"].lower())

    videos.sort(key=sort_key)

    if download_media:
        print(f"[sync_drive] Caching {len(photos)} photos and up to {max_videos} videos locally...")
        for p in photos:
            download_photo(p["id"], p["name"])
        for v in videos[:max_videos]:
            download_video(v["id"], v["name"])

    vinyls = [infer_vinyl_metadata(v, idx, v["parentFolder"]) for idx, v in enumerate(videos)]
    photo_records = []
    for idx, p in enumerate(photos):
        local_photo = PUBLIC_PHOTOS_DIR / f"{p['id']}.jpg"
        has_local = local_photo.exists() and local_photo.stat().st_size > 5000
        name = p["name"]
        if re.search(r"MassiveWeekender", name, re.I):
            caption = "DnBIndia × MassiveWeekender '26 Day 3"
        elif re.search(r"BLRMassive", name, re.I):
            caption = "DnBIndia × BLRMassive 052 (Bangalore)"
        elif re.search(r"aarondawn|AARON DAWN", name, re.I):
            caption = "easymanie — Booth & Press Portrait (Shot by Aaron Dawn)"
        else:
            caption = "easymanie — Live Club Session [BLR]"

        photo_records.append({
            "id": p["id"],
            "index": idx + 1,
            "fileName": name,
            "caption": caption,
            "credit": "@_aarondawn_" if re.search(r"aaron", name, re.I) else "easymanie archive",
            "hasLocalPhoto": has_local,
            "localUrl": f"./public/media/photos/{p['id']}.jpg",
            "driveThumbUrl": f"https://drive.google.com/thumbnail?id={p['id']}&sz=w1600",
            "driveDownloadUrl": f"https://drive.usercontent.google.com/download?id={p['id']}&export=download&confirm=t",
        })

    manifest = {
        "sourceFolderId": ROOT_FOLDER_ID,
        "sourceUrl": f"https://drive.google.com/drive/folders/{ROOT_FOLDER_ID}",
        "syncedAt": datetime.now(timezone.utc).isoformat(),
        "totalVinyls": len(vinyls),
        "totalPhotos": len(photo_records),
        "vinyls": vinyls,
        "photos": photo_records,
    }

    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(
        f"[sync_drive] Done! Indexed {len(vinyls)} vinyl videos and {len(photo_records)} photos -> {MANIFEST_PATH}"
    )
    return manifest


def optimize_existing_videos_with_ffmpeg():
    """
    Once ffmpeg is installed by cybersec, running `python3 scripts/sync_drive.py --optimize`
    re-encodes cached videos in `public/media/videos/` with a dense keyframe interval (-g 12)
    so backward vinyl wheeling is buttery smooth.
    """
    import shutil
    if not shutil.which("ffmpeg"):
        print("[sync_drive] ffmpeg is not installed yet; skipping keyframe optimization.")
        return

    for mp4 in sorted(PUBLIC_VIDEOS_DIR.glob("*.mp4")):
        if mp4.name.endswith(".opt.mp4"):
            continue
        tmp_out = mp4.with_suffix(".opt.mp4")
        print(f"  [ffmpeg] Optimizing keyframes for {mp4.name} ...")
        try:
            subprocess.run(
                [
                    "ffmpeg", "-y", "-i", str(mp4),
                    "-vf", "scale='min(1080,iw)':-2",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "24",
                    "-g", "2", "-keyint_min", "1", "-bf", "0",
                    "-c:a", "aac", "-b:a", "160k",
                    "-movflags", "+faststart",
                    str(tmp_out),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            tmp_out.replace(mp4)
            print(f"  [ffmpeg] Optimized {mp4.name}")
        except Exception as exc:
            print(f"  [warn] ffmpeg failed on {mp4.name}: {exc}")
            tmp_out.unlink(missing_ok=True)


if __name__ == "__main__":
    dl = "--download" in sys.argv
    opt = "--optimize" in sys.argv
    sync_drive(download_media=dl)
    if opt:
        optimize_existing_videos_with_ffmpeg()

