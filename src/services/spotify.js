/**
 * Spotify Telemetry Service (`Currently Playing` + `Recently Played`)
 * Uses VITE_SPOTIFY_CLIENT_ID, VITE_SPOTIFY_CLIENT_SECRET, and VITE_SPOTIFY_REFRESH_TOKEN
 * when configured in `.env` (or entered via the deck UI settings modal),
 * and seamlessly falls back to `SELECTOR_CRATE` rotation when offline or unconfigured.
 */
import { SELECTOR_CRATE } from '../data/epkOverrides.js';

function getEnv(key) {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      return import.meta.env[key];
    }
  } catch {
    // ignore
  }
  return localStorage.getItem(`easymanie_${key}`) || '';
}

export function hasSpotifyCredentials() {
  return Boolean(
    getEnv('VITE_SPOTIFY_CLIENT_ID') &&
      getEnv('VITE_SPOTIFY_CLIENT_SECRET') &&
      getEnv('VITE_SPOTIFY_REFRESH_TOKEN')
  );
}

export function saveRuntimeSpotifyCredentials({ clientId, clientSecret, refreshToken }) {
  if (clientId !== undefined) localStorage.setItem('easymanie_VITE_SPOTIFY_CLIENT_ID', clientId.trim());
  if (clientSecret !== undefined) localStorage.setItem('easymanie_VITE_SPOTIFY_CLIENT_SECRET', clientSecret.trim());
  if (refreshToken !== undefined) localStorage.setItem('easymanie_VITE_SPOTIFY_REFRESH_TOKEN', refreshToken.trim());
}

async function fetchAccessToken() {
  const clientId = getEnv('VITE_SPOTIFY_CLIENT_ID');
  const clientSecret = getEnv('VITE_SPOTIFY_CLIENT_SECRET');
  const refreshToken = getEnv('VITE_SPOTIFY_REFRESH_TOKEN');
  if (!clientId || !clientSecret || !refreshToken) return null;

  const basic = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    })
  });
  if (!res.ok) throw new Error(`Spotify token exchange failed (${res.status})`);
  const data = await res.json();
  return data.access_token;
}

export async function getSpotifyTelemetry() {
  if (!hasSpotifyCredentials()) {
    return {
      source: 'CRATE_ROTATION',
      isPlaying: true,
      nowPlaying: SELECTOR_CRATE[0],
      recentTracks: SELECTOR_CRATE.slice(0, 6)
    };
  }

  try {
    const token = await fetchAccessToken();
    const [nowRes, recentRes] = await Promise.all([
      fetch('https://api.spotify.com/v1/me/player/currently-playing', {
        headers: { Authorization: `Bearer ${token}` }
      }),
      fetch('https://api.spotify.com/v1/me/player/recently-played?limit=6', {
        headers: { Authorization: `Bearer ${token}` }
      })
    ]);

    let nowPlaying = null;
    let isPlaying = false;

    if (nowRes.status === 200) {
      const nowData = await nowRes.json();
      if (nowData && nowData.item) {
        isPlaying = Boolean(nowData.is_playing);
        nowPlaying = {
          id: nowData.item.id,
          title: nowData.item.name,
          artist: nowData.item.artists.map((a) => a.name).join(', '),
          albumArt: nowData.item.album?.images?.[0]?.url || '',
          spotifyTrackId: nowData.item.id,
          externalUrl: nowData.item.external_urls?.spotify || 'https://open.spotify.com',
          genre: 'LIVE SPOTIFY TELEMETRY',
          bpm: 'LIVE',
          selectorNote: 'Streaming live from easymanie’s personal Spotify rotation.'
        };
      }
    }

    let recentTracks = [];
    if (recentRes.ok) {
      const recentData = await recentRes.json();
      recentTracks = (recentData.items || []).map((entry, idx) => ({
        id: `${entry.track.id}-${idx}`,
        title: entry.track.name,
        artist: entry.track.artists.map((a) => a.name).join(', '),
        albumArt: entry.track.album?.images?.[0]?.url || '',
        spotifyTrackId: entry.track.id,
        externalUrl: entry.track.external_urls?.spotify || 'https://open.spotify.com',
        genre: 'RECENT SPIN',
        bpm: 'ROTATION',
        selectorNote: `Spun at ${new Date(entry.played_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      }));
    }

    if (!nowPlaying && recentTracks.length > 0) {
      nowPlaying = recentTracks[0];
    }

    return {
      source: 'SPOTIFY_LIVE_API',
      isPlaying,
      nowPlaying: nowPlaying || SELECTOR_CRATE[0],
      recentTracks: recentTracks.length ? recentTracks : SELECTOR_CRATE.slice(0, 6)
    };
  } catch (err) {
    console.warn('[spotify] Live fetch fell back to curated crate:', err.message);
    return {
      source: 'CRATE_FALLBACK',
      isPlaying: false,
      nowPlaying: SELECTOR_CRATE[0],
      recentTracks: SELECTOR_CRATE.slice(0, 6)
    };
  }
}
