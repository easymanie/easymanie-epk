#!/usr/bin/env node
/**
 * Dynamic Google Drive Source-of-Truth Crawler & Fast-Scrub Media Optimizer
 * Crawls https://drive.google.com/drive/folders/1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW
 * and all subfolders, minting a Vinyl Record in `src/data/driveManifest.json`
 * for every video clip found and indexing every photo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT_FOLDER_ID = process.env.VITE_DRIVE_FOLDER_ID || '1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW';
const MANIFEST_PATH = path.resolve('src/data/driveManifest.json');
const PUBLIC_VIDEOS_DIR = path.resolve('public/media/videos');
const PUBLIC_PHOTOS_DIR = path.resolve('public/media/photos');

const shouldDownload = process.argv.includes('--download');

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

async function fetchDriveFolderItems(folderId) {
  const url = `https://drive.google.com/drive/folders/${folderId}?usp=sharing`;
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    }
  });
  const html = decodeHtmlEntities(await res.text());
  const regex = /data-id="([a-zA-Z0-9_-]{25,45})".*?data-tooltip="([^"]+)"/g;
  const seen = new Map();
  let match;
  while ((match = regex.exec(html)) !== null) {
    const id = match[1];
    const tooltip = match[2].trim();
    if (id !== folderId && !seen.has(id)) {
      seen.set(id, tooltip);
    }
  }
  return Array.from(seen.entries()).map(([id, tooltip]) => {
    const isFolder = /Shared folder|Folder/i.test(tooltip) && !/\.(mp4|mov|jpg|jpeg|png|webp)/i.test(tooltip);
    const cleanName = tooltip
      .replace(/\s+(Shared folder|Video|Image|Audio|PDF)$/i, '')
      .trim();
    return { id, name: cleanName, rawTooltip: tooltip, isFolder };
  });
}

function inferVinylMetadata(file, index, parentFolderName) {
  const rawBase = file.name.replace(/\.(mp4|mov|m4v|webm)$/i, '').trim();
  const isCameraClip = /^(5K0A\d+|C\d+|IMG_\d+|DSC\d+|MVI_\d+)$/i.test(rawBase);

  let category = 'blend';
  let gigGroup = 'Signature Blends & Edits';
  let displayTitle = rawBase;
  let subtitle = 'LIVE CROWD / BLEND DUBPLATE';
  let bpm = 132;
  let labelColor = '#FF3B00';

  if (isCameraClip) {
    category = 'gig';
    const numMatch = rawBase.match(/5K0A(\d{4})/i);
    const num = numMatch ? parseInt(numMatch[1], 10) : 0;
    if (num >= 1500 && num < 2000) {
      gigGroup = 'BLRMassive / Peak-Time Basement Session I';
      displayTitle = `BLR Basement Rush // Take ${rawBase}`;
      subtitle = 'LIVE CAM ROLL A • PEAK-TIME ENERGY';
      bpm = 138;
      labelColor = '#FF3B00';
    } else if (num >= 3900 && num < 4500) {
      gigGroup = 'MassiveWeekender // Warehouse Session II';
      displayTitle = `Warehouse Pressure // Take ${rawBase}`;
      subtitle = 'LIVE CAM ROLL B • BREAKS & BASSLINE';
      bpm = 140;
      labelColor = '#00FF66';
    } else if (num >= 7200) {
      gigGroup = 'Late Night Boiler // Session III';
      displayTitle = `Sweatbox Reload // Take ${rawBase}`;
      subtitle = 'LIVE CAM ROLL C • HANDS-IN-THE-AIR DROP';
      bpm = 134;
      labelColor = '#FFB800';
    } else {
      gigGroup = 'Bangalore Club Cut // Session IV';
      displayTitle = `Booth Cam Dubplate // ${rawBase}`;
      subtitle = 'DIRECT BOOTH CAPTURE • RAW RHYTHM';
      bpm = 130;
      labelColor = '#00E5FF';
    }
  } else {
    // Named blend/edit video
    const lower = rawBase.toLowerCase();
    const clean = rawBase.replace(/^Copy of\s+/i, '');
    if (lower.includes('benga') && lower.includes('fred')) {
      displayTitle = 'Benga × Fred Again..';
      subtitle = 'UK DUBSTEP × GARAGE PRESSURE BLEND';
      bpm = 140;
      labelColor = '#FF3B00';
    } else if (lower.includes('harder better')) {
      displayTitle = 'Harder Better × Ghode Chitte × Kudiyan Brown';
      subtitle = 'THREE-WAY FRENCH TOUCH × DESI CLUB FLIP';
      bpm = 128;
      labelColor = '#FFB800';
    } else if (lower.includes('gxdswork') || lower.includes('eastern jam')) {
      displayTitle = 'Gxdswork × Eastern Jam';
      subtitle = 'CHASE & STATUS RELOAD × HEAVYWEIGHT BASS';
      bpm = 145;
      labelColor = '#00FF66';
    } else if (lower.includes('woman') && lower.includes('masakali')) {
      displayTitle = 'Woman × Masakali (Amapiano Flip)';
      subtitle = 'DOJA CAT × A.R. RAHMAN LOG-DRUM EDIT';
      bpm = 114;
      labelColor = '#FF0055';
    } else if (lower.includes('nasty girl') || lower.includes('smooth')) {
      displayTitle = 'Nasty Girl × Smooth Operator';
      subtitle = 'SADE × CLUB GROOVE TRANSITION';
      bpm = 124;
      labelColor = '#00E5FF';
    } else if (lower.includes('nosleepbuddy') || lower.includes('kholkar')) {
      displayTitle = 'nosleepbuddy × Sir Kholkar';
      subtitle = 'HOMEGROWN UNDERGROUND SELECTOR BLEND';
      bpm = 136;
      labelColor = '#B400FF';
    } else if (lower.includes('kendrick')) {
      displayTitle = 'Kendrick Lamar // Club Dubplate';
      subtitle = 'WEST COAST RHYTHM × PEAK-TIME REFIX';
      bpm = 130;
      labelColor = '#FF3B00';
    } else if (lower.includes('hush')) {
      displayTitle = 'Hush // Late-Night Dubplate';
      subtitle = 'HYPNOTIC PERCUSSIVE CLUB ROLLER';
      bpm = 133;
      labelColor = '#00FF66';
    } else {
      displayTitle = clean;
      subtitle = parentFolderName && parentFolderName !== 'Videos'
        ? `${parentFolderName.toUpperCase()} DUBPLATE`
        : 'SIGNATURE SELECTOR DUBPLATE';
      bpm = 132;
      labelColor = '#FF3B00';
    }
  }

  const catalogNo = `EM-${String(index + 1).padStart(3, '0')}`;
  const localVideoRel = `/media/videos/${file.id}.mp4`;
  const hasLocalVideo = fs.existsSync(path.resolve('public', `media/videos/${file.id}.mp4`));

  return {
    id: file.id,
    catalogNo,
    fileName: file.name,
    parentFolder: parentFolderName || 'Videos',
    category,
    gigGroup,
    title: displayTitle,
    subtitle,
    bpm,
    labelColor,
    hasLocalVideo,
    localUrl: localVideoRel,
    driveDownloadUrl: `https://drive.usercontent.google.com/download?id=${file.id}&export=download&confirm=t`,
    drivePreviewUrl: `https://drive.google.com/file/d/${file.id}/preview`
  };
}

function downloadAndOptimizeVideo(fileId, fileName) {
  fs.mkdirSync(PUBLIC_VIDEOS_DIR, { recursive: true });
  const targetMp4 = path.join(PUBLIC_VIDEOS_DIR, `${fileId}.mp4`);
  if (fs.existsSync(targetMp4) && fs.statSync(targetMp4).size > 50000) {
    console.log(`  [cached] Video ${fileName} (${fileId}.mp4)`);
    return true;
  }
  const tmpRaw = path.join(PUBLIC_VIDEOS_DIR, `${fileId}.raw.mp4`);
  const dlUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`;
  console.log(`  [downloading] ${fileName} -> ${targetMp4} ...`);
  try {
    execFileSync('curl', ['-sL', '--fail', '--max-time', '90', '-o', tmpRaw, dlUrl]);
    if (!fs.existsSync(tmpRaw) || fs.statSync(tmpRaw).size < 10000) {
      if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
      return false;
    }
    // Optimize with ffmpeg for ultra-fast backward/forward vinyl scrubbing (-g 12 keyframe interval, 720p max)
    try {
      execFileSync('ffmpeg', [
        '-y',
        '-i', tmpRaw,
        '-vf', "scale='min(1080,iw)':-2",
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-crf', '25',
        '-g', '12',
        '-keyint_min', '12',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-movflags', '+faststart',
        targetMp4
      ], { stdio: 'ignore' });
      fs.unlinkSync(tmpRaw);
    } catch {
      // If ffmpeg fails or isn't present, keep raw file
      fs.renameSync(tmpRaw, targetMp4);
    }
    return fs.existsSync(targetMp4);
  } catch (err) {
    console.warn(`  [warn] Could not download ${fileName}: ${err.message}`);
    if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
    return false;
  }
}

function downloadPhoto(fileId, fileName) {
  fs.mkdirSync(PUBLIC_PHOTOS_DIR, { recursive: true });
  const targetJpg = path.join(PUBLIC_PHOTOS_DIR, `${fileId}.jpg`);
  if (fs.existsSync(targetJpg) && fs.statSync(targetJpg).size > 5000) {
    return true;
  }
  // Use Google Drive high-res thumbnail endpoint first (fast & reliable)
  const thumbUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
  try {
    execFileSync('curl', ['-sL', '--fail', '--max-time', '45', '-o', targetJpg, thumbUrl]);
    return fs.existsSync(targetJpg) && fs.statSync(targetJpg).size > 5000;
  } catch {
    return false;
  }
}

async function main() {
  console.log(`[sync-drive] Crawling Google Drive folder: ${ROOT_FOLDER_ID} ...`);
  const rootItems = await fetchDriveFolderItems(ROOT_FOLDER_ID);

  const videos = [];
  const photos = [];

  async function processItems(items, parentName) {
    for (const item of items) {
      if (item.isFolder) {
        console.log(`[sync-drive] Entering subfolder: ${item.name} (${item.id})`);
        const subItems = await fetchDriveFolderItems(item.id);
        await processItems(subItems, item.name);
      } else if (/\.(mp4|mov|m4v|webm)$/i.test(item.name) || /Video$/i.test(item.rawTooltip)) {
        videos.push({ ...item, parentFolder: parentName });
      } else if (/\.(jpg|jpeg|png|webp|heic)$/i.test(item.name) || /Image$/i.test(item.rawTooltip)) {
        photos.push({ ...item, parentFolder: parentName });
      }
    }
  }

  await processItems(rootItems, 'Root');

  // Sort videos so Named Signature Blends appear first in the crate, followed by Live Gig Camera Rolls
  videos.sort((a, b) => {
    const aCam = /^(5K0A\d+|C\d+)/i.test(a.name) ? 1 : 0;
    const bCam = /^(5K0A\d+|C\d+)/i.test(b.name) ? 1 : 0;
    if (aCam !== bCam) return aCam - bCam;
    return a.name.localeCompare(b.name);
  });

  if (shouldDownload) {
    console.log(`[sync-drive] Downloading & fast-scrub encoding ${videos.length} videos and ${photos.length} photos...`);
    for (const p of photos) {
      downloadPhoto(p.id, p.name);
    }
    for (const v of videos) {
      downloadAndOptimizeVideo(v.id, v.name);
    }
  }

  const vinyls = videos.map((v, idx) => inferVinylMetadata(v, idx, v.parentFolder));
  const photoRecords = photos.map((p, idx) => {
    const hasLocal = fs.existsSync(path.resolve('public', `media/photos/${p.id}.jpg`));
    const isMassiveWeekender = /MassiveWeekender/i.test(p.name);
    const isBlrMassive = /BLRMassive/i.test(p.name);
    const isAaronDawn = /aarondawn|AARON DAWN/i.test(p.name);
    return {
      id: p.id,
      index: idx + 1,
      fileName: p.name,
      caption: isMassiveWeekender
        ? "DnBIndia × MassiveWeekender '26 Day 3"
        : isBlrMassive
        ? 'DnBIndia × BLRMassive 052 (Bangalore)'
        : isAaronDawn
        ? 'easymanie — Booth & Press Portrait (Shot by Aaron Dawn)'
        : 'easymanie — Live Club Session [BLR]',
      credit: isAaronDawn ? '@_aarondawn_' : 'easymanie archive',
      hasLocalPhoto: hasLocal,
      localUrl: `/media/photos/${p.id}.jpg`,
      driveThumbUrl: `https://drive.google.com/thumbnail?id=${p.id}&sz=w1600`,
      driveDownloadUrl: `https://drive.usercontent.google.com/download?id=${p.id}&export=download&confirm=t`
    };
  });

  const manifest = {
    sourceFolderId: ROOT_FOLDER_ID,
    sourceUrl: `https://drive.google.com/drive/folders/${ROOT_FOLDER_ID}`,
    syncedAt: new Date().toISOString(),
    totalVinyls: vinyls.length,
    totalPhotos: photoRecords.length,
    vinyls,
    photos: photoRecords
  };

  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log(`[sync-drive] Wrote ${vinyls.length} vinyl videos & ${photoRecords.length} photos to src/data/driveManifest.json`);
}

main().catch((err) => {
  console.error('[sync-drive] Error:', err);
  process.exit(1);
});
