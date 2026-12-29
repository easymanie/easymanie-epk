/**
 * Compliant Spotify Web API Client (`04 / my playlists`)
 * Calls `/api/spotify/overview` on `server.py` so `SPOTIFY_CLIENT_SECRET` remains
 * strictly server-side in `.env`, using loopback Redirect URI `http://127.0.0.1:5173/callback`.
 * Never feeds Spotify Web API responses into any AI or LLM model.
 */
import { SELECTOR_CRATE } from '../data/epkOverrides.js';

export async function getSpotifyTelemetry() {
  try {
    const res = await fetch(`/api/spotify/overview?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (data.status === 'CONNECTED') {
      return {
        status: 'CONNECTED',
        source: 'SPOTIFY_WEB_API',
        redirectUri: data.redirectUri,
        loginUrl: data.loginUrl || 'http://127.0.0.1:5173/api/spotify/login',
        playlists: data.playlists || [],
        nowPlaying: data.nowPlaying || (data.recentTracks && data.recentTracks[0]) || SELECTOR_CRATE[0],
        recentTracks: data.recentTracks?.length ? data.recentTracks : SELECTOR_CRATE.slice(0, 6)
      };
    }

    return {
      status: data.status || 'FALLBACK',
      source: 'CRATE_ROTATION',
      message: data.message || data.error || '',
      redirectUri: data.redirectUri || 'http://127.0.0.1:5173/callback',
      loginUrl: data.loginUrl || 'http://127.0.0.1:5173/api/spotify/login',
      playlists: [],
      nowPlaying: SELECTOR_CRATE[0],
      recentTracks: SELECTOR_CRATE.slice(0, 6)
    };
  } catch (err) {
    return {
      status: 'OFFLINE_FALLBACK',
      source: 'CRATE_ROTATION',
      message: err.message,
      redirectUri: 'http://127.0.0.1:5173/callback',
      loginUrl: 'http://127.0.0.1:5173/api/spotify/login',
      playlists: [],
      nowPlaying: SELECTOR_CRATE[0],
      recentTracks: SELECTOR_CRATE.slice(0, 6)
    };
  }
}
