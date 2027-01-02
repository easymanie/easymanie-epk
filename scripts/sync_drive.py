#!/usr/bin/env python3
"""
Dynamic Google Drive Source-of-Truth Crawler & Local Media Cache
Crawls https://drive.google.com/drive/folders/1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW
and all subfolders (Photos, Videos, or any newly added gig folders),
minting a 12" Vinyl Record in `src/data/driveManifest.json` for every video clip
(plus photo-fallback vinyls for gigs that only have photos/posters)
and indexing every press/gig photo & poster.
"""
import html
import json
import os
import re
import ssl
import subprocess
import sys
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
ROOT_FOLDER_ID = os.environ.get("VITE_DRIVE_FOLDER_ID", "1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW")
MANIFEST_PATH = ROOT_DIR / "src" / "data" / "driveManifest.json"
PUBLIC_VIDEOS_DIR = ROOT_DIR / "public" / "media" / "videos"
PUBLIC_PHOTOS_DIR = ROOT_DIR / "public" / "media" / "photos"
PRESS_ZIP_PATH = ROOT_DIR / "public" / "media" / "easymanie-press-photos.zip"

USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
)

# Known gig posters in Drive Photos folder (mapped to gig keys)
GIG_POSTER_IDS = {
    "redline_013_dec26": "1dDw7Itjk283xUQh7ncJBVSCH_7Suql0d",     # Redline // 013 (18 Dec '26)
    "redline_012_nov26": "1QcLWelnqXXSovnbtxQtpf4PxrGH1tWn0",     # Redline // 012 (14 Nov '26)
    "xo_night_oct26": "1n2rdxUWKpHDLkA-GBD5G1B81maRK_N76",        # Swing Lounge XO 2.0 (09 Oct '26)
    "blrmassive_may26": "1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI",      # #BangaloreMassive 052 (29 May '26)
    "aqua_sunday_may26": "1gzHMK1v-t5q1GZoAg-gkpp_GNecSnulg",     # Aqua Sunday Sundowner (24 May '26)
    "weekender_mar26": "1ICmVQVzeUbt7RjfndEtQt99JtGR8i6WC",       # Massive Weekender 2026 (08 Mar '26)
    "bass_essence_oct25": "1cYyBAzkUILKaK7FsuuXLIcicdvZduTqd",    # Bass Essence v4 Contest Winner (Oct '25)
    "besharam_apr25": "1trV3dvfW0NwMeyC92-TlsVOK7hb-5-zW",        # Besharam (Apr '25 marigold photo)
    "backdoor_nov24": "1u-3NBHq8j1iXclvWeduZYS61eH72KJoa",        # Backdoor Parade @ Summer House (Nov '24)
}

# Photo-only gigs (gigs from Press Kit / Drive that have a photo/poster in Drive but no video clip yet)
PHOTO_ONLY_GIG_DEFS = [
    {
        "photoId": "1gzHMK1v-t5q1GZoAg-gkpp_GNecSnulg",
        "gigKey": "aqua_sunday_may26",
        "gigGroup": "May '26 // Aqua Sunday Sundowner (The Park, BLR)",
        "title": "Aqua Sunday Sundowner (B2B Shor Bagh)",
        "subtitle": "MAY '26 • THE PARK, BENGALURU (PHOTO ARCHIVE)",
        "bpm": 120,
        "labelColor": "#00FF66",
    },
    {
        "photoId": "1cYyBAzkUILKaK7FsuuXLIcicdvZduTqd",
        "gigKey": "bass_essence_oct25",
        "gigGroup": "Oct '25 // Bass Essence v4 (Contest Winner)",
        "title": "Bass Essence v4 // Contest Winner Set",
        "subtitle": "OCT '25 • OPENED FOR THE NIGHT (PHOTO ARCHIVE)",
        "bpm": 140,
        "labelColor": "#FF3B00",
    },
    {
        "photoId": "1u-3NBHq8j1iXclvWeduZYS61eH72KJoa",
        "gigKey": "backdoor_nov24",
        "gigGroup": "Nov '24 // Backdoor Parade @ Summer House",
        "title": "Backdoor Parade // Summer House Opener",
        "subtitle": "NOV '24 • SUMMER HOUSE (PHOTO ARCHIVE)",
        "bpm": 128,
        "labelColor": "#00E5FF",
    },
]


def fetch_drive_folder_items(folder_id: str):
    url = f"https://drive.google.com/drive/folders/{folder_id}?usp=sharing"
    ctx = ssl._create_unverified_context()
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    raw_html = urllib.request.urlopen(req, context=ctx, timeout=20).read().decode("utf-8", errors="ignore")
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
            and not re.search(r"\.(mp4|mov|jpg|jpeg|png|webp|heic|m4v|webm|pdf)", tooltip, re.I)
        )
        clean_name = re.sub(r"\s+(Shared folder|Video|Image|Audio|PDF)$", "", tooltip, flags=re.I).strip()
        items.append({
            "id": fid,
            "name": clean_name,
            "rawTooltip": tooltip,
            "isFolder": is_folder,
        })
    return items


def classify_video_gig(raw_base: str):
    lower = raw_base.lower()
    if lower.startswith("redline dec '26") or "redline dec" in lower:
        return (
            "redline_013_dec26",
            "Dec '26 // Redline #013 (Indiranagar Social)",
            GIG_POSTER_IDS["redline_013_dec26"],
            1,
        )
    if lower.startswith("redline 012 nov '26") or "redline 012" in lower:
        return (
            "redline_012_nov26",
            "Nov '26 // Redline #012 (Svysh × easymanie)",
            GIG_POSTER_IDS["redline_012_nov26"],
            2,
        )
    if "the weeknd" in lower or "hyd" in lower:
        return (
            "xo_night_oct26",
            "Oct '26 // XO Night 2.0 @ Swing Lounge, HYD",
            GIG_POSTER_IDS["xo_night_oct26"],
            3,
        )
    if lower.startswith("redline jul") or "redline july '26" in lower:
        return (
            "redline_010_jul26",
            "Jul '26 // Redline #010 (Indiranagar Social)",
            None,
            4,
        )
    if "dnbindia massive june" in lower or "dnbindia massive may" in lower:
        return (
            "blrmassive_may26",
            "May '26 // DnB India Bangalore Massive #052",
            GIG_POSTER_IDS["blrmassive_may26"],
            5,
        )
    if "massive weekender" in lower:
        return (
            "weekender_mar26",
            "Mar '26 // DnB India Massive Weekender, Day 3",
            GIG_POSTER_IDS["weekender_mar26"],
            7,
        )
    if "open decks" in lower or "redline march '26" in lower:
        return (
            "redline_005_feb26",
            "Feb '26 // Redline #005 Open Decks",
            None,
            8,
        )
    if lower.startswith("besharam"):
        return (
            "besharam_apr25",
            "Apr '25 // Besharam (boh!b Desi IP)",
            GIG_POSTER_IDS["besharam_apr25"],
            10,
        )
    if lower.startswith("flipside"):
        return (
            "flipside_sep24",
            "Sep '24 // Flipside Vol 1 @ Nehru Place Social",
            None,
            12,
        )
    return (
        "signature_blends",
        "Signature Blends & Dubplates",
        None,
        13,
    )


def infer_vinyl_metadata(file_item: dict, index: int, parent_folder: str):
    raw_base = re.sub(r"\.(mp4|mov|m4v|webm)$", "", file_item["name"], flags=re.I).strip()
    gig_key, gig_group, poster_id, sort_rank = classify_video_gig(raw_base)

    # Extract clean track/moment suffix after `_` if present
    parts = raw_base.split("_", 1)
    clip_suffix = parts[1].strip() if len(parts) > 1 else raw_base

    category = "blend" if gig_key == "signature_blends" else "gig"
    display_title = f"{gig_group.split('//')[-1].strip()} — {clip_suffix}" if len(parts) > 1 else raw_base
    subtitle = gig_group.upper()
    bpm = 138
    label_color = "#FF3B00"

    catalog_no = f"EM-{index + 1:03d}"
    local_file = PUBLIC_VIDEOS_DIR / f"{file_item['id']}.mp4"
    has_local = local_file.exists() and local_file.stat().st_size > 20000

    poster_local_url = (
        f"./public/media/posters/{poster_id}.jpg"
        if poster_id and (ROOT_DIR / "public" / "media" / "posters" / f"{poster_id}.jpg").exists()
        else f"./public/media/posters/{file_item['id']}.jpg"
    )

    return {
        "id": file_item["id"],
        "catalogNo": catalog_no,
        "mediaType": "video",
        "fileName": file_item["name"],
        "parentFolder": parent_folder or "Videos",
        "category": category,
        "gigKey": gig_key,
        "gigGroup": gig_group,
        "sortRank": sort_rank,
        "posterPhotoId": poster_id,
        "posterUrl": poster_local_url,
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


def build_photo_only_vinyl(photo_def: dict, photo_item: dict, index: int):
    pid = photo_def["photoId"]
    sort_ranks = {
        "aqua_sunday_may26": 6,
        "bass_essence_oct25": 9,
        "backdoor_nov24": 11,
    }
    catalog_no = f"EM-{index + 1:03d}"
    local_photo = PUBLIC_PHOTOS_DIR / f"{pid}.jpg"
    has_local = local_photo.exists() and local_photo.stat().st_size > 5000
    poster_url = (
        f"./public/media/posters/{pid}.jpg"
        if (ROOT_DIR / "public" / "media" / "posters" / f"{pid}.jpg").exists()
        else f"./public/media/photos/{pid}.jpg"
    )
    return {
        "id": pid,
        "catalogNo": catalog_no,
        "mediaType": "photo",
        "fileName": photo_item["name"] if photo_item else f"{pid}.jpg",
        "parentFolder": "Photos",
        "category": "gig-photo",
        "gigKey": photo_def["gigKey"],
        "gigGroup": photo_def["gigGroup"],
        "sortRank": sort_ranks.get(photo_def["gigKey"], 11),
        "posterPhotoId": pid,
        "posterUrl": poster_url,
        "title": photo_def["title"],
        "subtitle": photo_def["subtitle"],
        "bpm": photo_def["bpm"],
        "labelColor": photo_def["labelColor"],
        "hasLocalVideo": False,
        "hasLocalPhoto": has_local,
        "localUrl": f"./public/media/photos/{pid}.jpg",
        "driveDownloadUrl": f"https://drive.usercontent.google.com/download?id={pid}&export=download&confirm=t",
        "drivePreviewUrl": f"https://drive.google.com/file/d/{pid}/preview",
        "driveThumbUrl": f"https://drive.google.com/thumbnail?id={pid}&sz=w1600",
    }


def download_photo(file_id: str, file_name: str) -> bool:
    PUBLIC_PHOTOS_DIR.mkdir(parents=True, exist_ok=True)
    target = PUBLIC_PHOTOS_DIR / f"{file_id}.jpg"
    if target.exists() and target.stat().st_size > 5000:
        return True
    thumb_url = f"https://drive.google.com/thumbnail?id={file_id}&sz=w1600"
    try:
        subprocess.run(
            ["curl", "-skL", "--fail", "--max-time", "45", "-o", str(target), thumb_url],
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
            ["curl", "-skL", "--fail", "--max-time", "180", "-o", str(target), dl_url],
            check=True,
        )
        if target.exists() and target.stat().st_size > 50000:
            with open(target, "rb") as f:
                head = f.read(512)
            if b"<!DOCTYPE html" in head or b"<html" in head:
                target.unlink(missing_ok=True)
                return False
            print(f"  [ok] Saved {file_name} ({target.stat().st_size // (1024 * 1024)} MB)")
            return True
    except Exception as exc:
        print(f"  [warn] Video download failed for {file_name}: {exc}")
    target.unlink(missing_ok=True)
    return False


def infer_photo_caption_and_role(name: str, fid: str):
    lower = name.lower()
    is_poster = fid in {
        "1dDw7Itjk283xUQh7ncJBVSCH_7Suql0d",
        "1QcLWelnqXXSovnbtxQtpf4PxrGH1tWn0",
        "1n2rdxUWKpHDLkA-GBD5G1B81maRK_N76",
        "1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI",
        "1gzHMK1v-t5q1GZoAg-gkpp_GNecSnulg",
        "1ICmVQVzeUbt7RjfndEtQt99JtGR8i6WC",
    }
    if fid == "1dDw7Itjk283xUQh7ncJBVSCH_7Suql0d":
        return "Redline // 013 — Shaik & Friends (18 Dec '26 @ Indiranagar Social)", "gig poster", is_poster
    if fid == "1QcLWelnqXXSovnbtxQtpf4PxrGH1tWn0":
        return "Redline // 012 — Svysh × easymanie (14 Nov '26 @ Indiranagar Social)", "gig poster", is_poster
    if fid == "1n2rdxUWKpHDLkA-GBD5G1B81maRK_N76":
        return "XO Night 2.0 — The Weeknd All Night Long (09 Oct '26 @ Swing Lounge, HYD)", "gig poster", is_poster
    if fid == "1chGqu8RSe3XT3Z2i0HUcxOiVn-TY6j2L":
        return "XO Night 2.0 @ Swing Lounge, Hyderabad (Oct '26)", "easymanie archive", is_poster
    if fid == "1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI":
        return "DnBIndia × #BangaloreMassive 052 (29 May '26 @ Indiranagar Social)", "gig poster", is_poster
    if fid == "1gzHMK1v-t5q1GZoAg-gkpp_GNecSnulg":
        return "Aqua Sunday Sundowner — easymanie B2B Shor Bagh (24 May '26 @ The Park, BLR)", "gig poster", is_poster
    if fid == "1ICmVQVzeUbt7RjfndEtQt99JtGR8i6WC":
        return "DnBIndia × Massive Weekender '26 Day 3 (08 Mar '26 @ Koramangala Social)", "gig poster", is_poster
    if fid == "1cYyBAzkUILKaK7FsuuXLIcicdvZduTqd":
        return "Bass Essence v4 — Contest Winner & Opening Set (Oct '25)", "@_aarondawn_", is_poster
    if fid == "1u-3NBHq8j1iXclvWeduZYS61eH72KJoa":
        return "Backdoor Parade Opener @ Summer House (Nov '24)", "easymanie archive", is_poster
    if fid in {"1trV3dvfW0NwMeyC92-TlsVOK7hb-5-zW", "1tzEoEE8xbAsvH9WLJiihCf6TGXhjvbv0"}:
        return "Besharam (boh!b Desi IP) — Opener Set (Apr '25)", "easymanie archive", is_poster
    if "massiveweekender" in lower:
        return "DnBIndia × Massive Weekender '26 Day 3", "@_aarondawn_", is_poster
    if "blrmassive" in lower:
        return "DnBIndia × BLRMassive 052 (29 May '26)", "@_aarondawn_", is_poster
    if "aaron dawn" in lower:
        return "easymanie — Live Club & Booth Portrait (Shot by Aaron Dawn)", "@_aarondawn_", is_poster
    return "easymanie — Live Club Session", "easymanie archive", is_poster


def build_press_photos_zip(photo_records: list):
    PRESS_ZIP_PATH.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(PRESS_ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for p in photo_records:
            local_p = PUBLIC_PHOTOS_DIR / f"{p['id']}.jpg"
            if local_p.exists():
                idx_str = f"{p['index']:02d}"
                safe_stem = re.sub(r"[^a-z0-9]+", "-", p["fileName"].lower()).strip("-")[:40]
                arcname = f"easymanie-press-{idx_str}-{safe_stem or p['id']}.jpg"
                zf.write(local_p, arcname=arcname)
    print(f"[sync_drive] Built press photo archive: {PRESS_ZIP_PATH} ({PRESS_ZIP_PATH.stat().st_size // 1024} KB)")


def sync_drive(download_media: bool = False, max_videos: int = 35):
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
            elif (
                re.search(r"\.(jpg|jpeg|png|webp|heic)$", item["name"], re.I)
                or re.search(r"Image$", item["rawTooltip"], re.I)
                or parent_name == "Photos"
            ):
                photos.append({**item, "parentFolder": parent_name})

    walk(root_items, "Root")

    if download_media:
        print(f"[sync_drive] Caching {len(photos)} photos and up to {max_videos} videos locally...")
        for p in photos:
            download_photo(p["id"], p["name"])
        for v in videos[:max_videos]:
            download_video(v["id"], v["name"])

    # Load user cue/keep overrides from src/data/clipCues.json so skipped clips are excluded from manifest
    cues_path = ROOT_DIR / "src" / "data" / "clipCues.json"
    clip_cues = {}
    if cues_path.exists():
        try:
            clip_cues = json.loads(cues_path.read_text(encoding="utf-8"))
        except Exception:
            clip_cues = {}

    # Build temporary video vinyls + photo-only gig vinyls, then sort so videos come first, then photos
    raw_entries = []
    for v in videos:
        if clip_cues.get(v["id"], {}).get("keep") is False:
            continue
        meta = infer_vinyl_metadata(v, 0, v["parentFolder"])
        raw_entries.append(meta)

    photo_by_id = {p["id"]: p for p in photos}
    for pdef in PHOTO_ONLY_GIG_DEFS:
        p_item = photo_by_id.get(pdef["photoId"])
        raw_entries.append(build_photo_only_vinyl(pdef, p_item, 0))

    # Sort so all Video Vinyls come first (chronologically by gig), then Photo-Only Gig Vinyls at the end
    raw_entries.sort(
        key=lambda item: (
            1 if item.get("mediaType") == "photo" else 0,
            item.get("sortRank", 99),
            item["fileName"].lower(),
        )
    )

    vinyls = []
    for idx, item in enumerate(raw_entries):
        item["catalogNo"] = f"EM-{idx + 1:03d}"
        vinyls.append(item)

    photo_records = []
    for idx, p in enumerate(photos):
        local_photo = PUBLIC_PHOTOS_DIR / f"{p['id']}.jpg"
        has_local = local_photo.exists() and local_photo.stat().st_size > 5000
        caption, credit, is_poster = infer_photo_caption_and_role(p["name"], p["id"])

        photo_records.append({
            "id": p["id"],
            "index": idx + 1,
            "fileName": p["name"],
            "caption": caption,
            "credit": credit,
            "isPoster": is_poster,
            "hasLocalPhoto": has_local,
            "localUrl": f"./public/media/photos/{p['id']}.jpg",
            "posterThumbUrl": f"./public/media/posters/{p['id']}.jpg",
            "driveThumbUrl": f"https://drive.google.com/thumbnail?id={p['id']}&sz=w1600",
            "driveDownloadUrl": f"https://drive.usercontent.google.com/download?id={p['id']}&export=download&confirm=t",
        })

    build_press_photos_zip(photo_records)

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
        f"[sync_drive] Done! Indexed {len(vinyls)} vinyl records (25 videos + 3 photo-only gigs) and {len(photo_records)} photos -> {MANIFEST_PATH}"
    )
    return manifest


if __name__ == "__main__":
    dl = "--download" in sys.argv
    sync_drive(download_media=dl)
