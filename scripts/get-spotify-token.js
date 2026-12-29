#!/usr/bin/env node
/**
 * One-time helper script to generate your permanent VITE_SPOTIFY_REFRESH_TOKEN.
 * Usage:
 *   SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=yyy node scripts/get-spotify-token.js
 */
import http from 'node:http';
import { URL } from 'node:url';

const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID || process.env.VITE_SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET || process.env.VITE_SPOTIFY_CLIENT_SECRET;
const PORT = 8888;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;
const SCOPES = [
  'user-read-currently-playing',
  'user-read-recently-played',
  'user-top-read'
].join(' ');

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.log('\n========================================================');
  console.log(' EASYMANIE SPOTIFY TOKEN GENERATOR');
  console.log('========================================================');
  console.log('1. Go to https://developer.spotify.com/dashboard and create an app.');
  console.log(`2. Add Redirect URI: ${REDIRECT_URI}`);
  console.log('3. Run this command with your credentials:\n');
  console.log('   SPOTIFY_CLIENT_ID=your_id SPOTIFY_CLIENT_SECRET=your_secret npm run spotify:auth\n');
  process.exit(0);
}

const authUrl =
  `https://accounts.spotify.com/authorize?response_type=code` +
  `&client_id=${encodeURIComponent(CLIENT_ID)}` +
  `&scope=${encodeURIComponent(SCOPES)}` +
  `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;

console.log('\nOpen this URL in your browser to authorize Spotify:\n');
console.log(authUrl);
console.log('\nWaiting for callback on', REDIRECT_URI, '...\n');

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
  if (reqUrl.pathname !== '/callback') {
    res.end('Waiting for /callback...');
    return;
  }
  const code = reqUrl.searchParams.get('code');
  if (!code) {
    res.end('No code parameter found.');
    return;
  }

  try {
    const basic = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI
      })
    });
    const data = await tokenRes.json();
    res.end('Success! Check your terminal for your VITE_SPOTIFY_REFRESH_TOKEN.');
    console.log('\n========================================================');
    console.log('Add these lines to your .env file:\n');
    console.log(`VITE_SPOTIFY_CLIENT_ID=${CLIENT_ID}`);
    console.log(`VITE_SPOTIFY_CLIENT_SECRET=${CLIENT_SECRET}`);
    console.log(`VITE_SPOTIFY_REFRESH_TOKEN=${data.refresh_token}`);
    console.log('========================================================\n');
  } catch (err) {
    console.error('Token exchange failed:', err);
    res.end('Failed to exchange token.');
  } finally {
    server.close();
  }
});

server.listen(PORT);
