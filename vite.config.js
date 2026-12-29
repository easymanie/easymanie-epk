import { defineConfig } from 'vite';
import { execFile } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

function driveSyncMiddlewarePlugin() {
  return {
    name: 'vite-plugin-drive-sync',
    configureServer(server) {
      server.middlewares.use('/api/drive-sync', (req, res) => {
        if (req.method !== 'POST' && req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        const urlObj = new URL(req.url, 'http://localhost');
        const download = urlObj.searchParams.get('download') === '1';
        const args = [path.resolve('scripts/sync-drive.mjs')];
        if (download) args.push('--download');

        execFile('node', args, { cwd: process.cwd(), timeout: 180000 }, (err, stdout, stderr) => {
          res.setHeader('Content-Type', 'application/json');
          if (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: err.message, stderr }));
            return;
          }
          try {
            const manifestPath = path.resolve('src/data/driveManifest.json');
            const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, manifest, log: stdout }));
          } catch (readErr) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: readErr.message }));
          }
        });
      });
    }
  };
}

export default defineConfig({
  plugins: [driveSyncMiddlewarePlugin()],
  server: {
    port: 5173,
    host: true
  }
});
