/**
 * "Ask the Selector" Recommendation Service
 * Dual-mode architecture:
 * 1. Open-Source LLM Mode (Personal PC / Production): Calls Groq (`llama-3.3-70b-versatile`),
 *    OpenRouter, or local Ollama when `VITE_LLM_API_KEY` is present in `.env` or runtime config.
 * 2. Local Crate-Digger Engine (Work Laptop / Zero-Config Fallback): Scores `SELECTOR_CRATE`
 *    by genre, BPM, mood keywords, and weighted randomness so every query returns an authentic,
 *    in-character selector recommendation with zero corporate firewall issues.
 */
import { SELECTOR_CRATE } from '../data/epkOverrides.js';

function getEnv(key, fallback = '') {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      return import.meta.env[key];
    }
  } catch {
    // ignore
  }
  return localStorage.getItem(`easymanie_${key}`) || fallback;
}

export function saveRuntimeLlmConfig({ baseUrl, apiKey, model }) {
  if (baseUrl !== undefined) localStorage.setItem('easymanie_VITE_LLM_BASE_URL', baseUrl.trim());
  if (apiKey !== undefined) localStorage.setItem('easymanie_VITE_LLM_API_KEY', apiKey.trim());
  if (model !== undefined) localStorage.setItem('easymanie_VITE_LLM_MODEL', model.trim());
}

export function hasLlmCredentials() {
  return Boolean(getEnv('VITE_LLM_API_KEY'));
}

function runLocalCrateDigger(query = '', genreFilter = 'all', previousTrackId = null) {
  const q = query.toLowerCase();
  const tokens = q.split(/[^a-z0-9]+/).filter(Boolean);

  const scored = SELECTOR_CRATE.map((track) => {
    let score = Math.random() * 2.2; // Keep recommendations fresh and varied
    if (track.id === previousTrackId) score -= 5;

    if (genreFilter && genreFilter !== 'all') {
      const gf = genreFilter.toLowerCase();
      if (track.genre.toLowerCase().includes(gf)) score += 6;
      if (track.moodTags.some((t) => gf.includes(t) || t.includes(gf))) score += 5;
    }

    for (const tok of tokens) {
      if (tok.length < 2) continue;
      if (track.title.toLowerCase().includes(tok)) score += 5;
      if (track.artist.toLowerCase().includes(tok)) score += 5;
      if (track.genre.toLowerCase().includes(tok)) score += 4;
      if (track.moodTags.some((tag) => tag.includes(tok) || tok.includes(tag))) score += 4;
      if (track.selectorNote.toLowerCase().includes(tok)) score += 2;
      const bpmNum = parseInt(tok, 10);
      if (!Number.isNaN(bpmNum) && bpmNum >= 90 && bpmNum <= 185) {
        const diff = Math.abs(track.bpm - bpmNum);
        if (diff <= 6) score += 6;
        else if (diff <= 14) score += 3;
      }
    }
    return { track, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen = scored[0].track;

  const intros = [
    `LOCKED IN AT ${chosen.bpm} BPM:`,
    `STRAIGHT FROM THE USB CRATE (${chosen.bpm} BPM):`,
    `SELECTOR PULL // ${chosen.genre.toUpperCase()}:`,
    `WHEEL THIS ONE BACK (${chosen.bpm} BPM):`
  ];
  const intro = intros[Math.floor(Math.random() * intros.length)];

  return {
    engine: 'LOCAL_CRATE_DIGGER',
    track: chosen,
    pitch: `${intro} "${chosen.title}" by ${chosen.artist}. ${chosen.selectorNote}`
  };
}

export async function askTheSelector({ query = '', genreId = 'all', previousTrackId = null }) {
  const apiKey = getEnv('VITE_LLM_API_KEY');
  const baseUrl = getEnv('VITE_LLM_BASE_URL', 'https://api.groq.com/openai/v1').replace(/\/$/, '');
  const model = getEnv('VITE_LLM_MODEL', 'llama-3.3-70b-versatile');

  if (!apiKey) {
    return runLocalCrateDigger(query, genreId, previousTrackId);
  }

  try {
    const crateSummary = SELECTOR_CRATE.map(
      (t) => `${t.id}: "${t.title}" by ${t.artist} [${t.genre}, ${t.bpm} BPM] — ${t.selectorNote}`
    ).join('\n');

    const systemPrompt = `You are easymanie, a fast-paced, spunky, rhythm-obsessed DJ and selector based in Bangalore.
Your sets collide UK Bass, 140 Dubstep, Breaks, Speed Garage, Amapiano log-drums, and Desi club flips.
Given the user's vibe request, pick ONE track from your crate below (or pair it with a wild blend idea) and respond strictly in JSON:
{"trackId": "crate-XX", "pitch": "2 punchy sentences in easymanie's voice explaining why this track rips on a club sound system."}

CRATE:
${crateSummary}`;

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        temperature: 0.85,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Genre filter: ${genreId}. Request: ${query || 'Surprise me with a peak-time club weapon!'}` }
        ]
      })
    });

    if (!res.ok) throw new Error(`LLM status ${res.status}`);
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);
    const matched =
      SELECTOR_CRATE.find((t) => t.id === parsed.trackId) ||
      runLocalCrateDigger(query, genreId, previousTrackId).track;

    return {
      engine: `OPEN_SOURCE_LLM (${model})`,
      track: matched,
      pitch: parsed.pitch || matched.selectorNote
    };
  } catch (err) {
    console.warn('[selectorAi] LLM fallback to local crate digger:', err.message);
    return runLocalCrateDigger(query, genreId, previousTrackId);
  }
}
