import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const ROOT = 'C:/Users/yigit/.gemini/antigravity/scratch/kettlebell-anatomy-atlas';
const DIST_DIR = path.join(ROOT, 'dist');
const PORT = 5186;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.md': 'text/markdown; charset=utf-8',
};

function getLanUrls() {
  const ifaces = os.networkInterfaces();
  const candidates = [];
  for (const [name, entries] of Object.entries(ifaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        const lower = name.toLowerCase();
        const priority =
          lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('wlan')
            ? 0
            : lower.includes('ethernet')
              ? 1
              : lower.includes('vethernet') || lower.includes('wsl') || lower.includes('vmware')
                ? 9
                : 2;
        candidates.push({ url: `http://${info.address}:${PORT}`, priority, name });
      }
    }
  }
  candidates.sort((a, b) => a.priority - b.priority);
  return candidates;
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(reqUrl.pathname);

  if (pathname === '/api/lan-info') {
    const list = getLanUrls();
    const urls = list.map((c) => c.url);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(
      JSON.stringify({
        port: PORT,
        urls,
        primaryUrl: urls[0] ?? `http://localhost:${PORT}`,
      })
    );
    return;
  }

  let relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  let filePath = path.resolve(DIST_DIR, relPath);

  if (!filePath.startsWith(path.resolve(DIST_DIR))) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl =
    ext === '.html' || path.basename(filePath) === 'sw.js'
      ? 'no-cache'
      : 'public, max-age=86400';

  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': cacheControl,
    'Access-Control-Allow-Origin': '*',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  const lan = getLanUrls();
  console.log('====================================================================');
  console.log('  IRON ATLAS 3D - iPhone Wi-Fi Kurulum & Tam Ekran Sunucusu');
  console.log(`  Bilgisayarda QR Ekrani : http://localhost:${PORT}/?iphone=1`);
  if (lan.length > 0) {
    console.log(`  iPhone Safari Adresi   : ${lan[0].url}  (${lan[0].name})`);
  } else {
    console.log(`  Yerel Adres            : http://localhost:${PORT}`);
  }
  console.log('====================================================================');
});
