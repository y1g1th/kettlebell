/**
 * Pure Node.js 100%-opaque PNG generator for Apple iOS Icons
 * (apple-touch-icon.png, pwa-*.png, and Xcode AppIcon.appiconset).
 * iOS applies its own corner mask and rejects/blackens transparent corners,
 * so every pixel strictly uses alpha = 255.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = 'C:/Users/yigit/.gemini/antigravity/scratch/kettlebell-anatomy-atlas';

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePngRgba(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (width * 4 + 1);
    raw[rowOff] = 0;
    rgba.copy(raw, rowOff + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderOpaqueIosIconRgba(size) {
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;

      // Full-bleed dark obsidian gradient (alpha strictly 255)
      let r = 7 + u * 12;
      let g = 11 + v * 16;
      let b = 26 + (1 - u) * 20;

      // Subtle radial molten ambient aura behind Kettlebell
      const distCenter = Math.hypot(u - 0.5, v - 0.55);
      if (distCenter < 0.48) {
        const glow = (1 - distCenter / 0.48) * 0.28;
        r += 249 * glow;
        g += 115 * glow;
        b += 22 * glow;
      }

      // Thin inner metallic ring
      if (Math.abs(distCenter - 0.40) < 0.012) {
        r = r * 0.5 + 249 * 0.5;
        g = g * 0.5 + 115 * 0.5;
        b = b * 0.5 + 22 * 0.5;
      }

      // Kettlebell Handle Arch
      const hx = u - 0.5;
      const hy = v - 0.36;
      const handleDist = Math.hypot(hx, hy * 1.15);
      const inHandle = hy < 0.08 && handleDist > 0.13 && handleDist < 0.21;

      // Kettlebell Sphere + Flat Base
      const bx = u - 0.5;
      const by = v - 0.60;
      const bellDist = Math.hypot(bx, by);
      const inBell = bellDist < 0.235 && by < 0.185;

      if (inHandle) {
        r = 226;
        g = 232;
        b = 240;
      }
      if (inBell) {
        const shade = Math.max(0.38, 1 - bellDist * 2.1);
        r = 249 * shade + 244 * (1 - shade) * 0.55;
        g = 115 * shade + 42 * (1 - shade);
        b = 22 * shade + 56 * (1 - shade);
        const hi = Math.hypot(bx + 0.06, by + 0.06);
        if (hi < 0.08) {
          const w = (1 - hi / 0.08) * 0.42;
          r = r * (1 - w) + 255 * w;
          g = g * (1 - w) + 230 * w;
          b = b * (1 - w) + 185 * w;
        }
      }

      buf[idx] = Math.round(Math.min(255, r));
      buf[idx + 1] = Math.round(Math.min(255, g));
      buf[idx + 2] = Math.round(Math.min(255, b));
      buf[idx + 3] = 255; // 100% opaque
    }
  }
  return buf;
}

const publicTargets = [
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'pwa-192.png', size: 192 },
  { file: 'pwa-512.png', size: 512 },
  { file: 'pwa-1024.png', size: 1024 },
];

for (const t of publicTargets) {
  const png = encodePngRgba(t.size, t.size, renderOpaqueIosIconRgba(t.size));
  fs.writeFileSync(path.join(ROOT, 'public', t.file), png);
}
console.log('[ios-icons] Wrote opaque Apple touch & PWA icons to public/');

// Also populate Xcode AppIcon.appiconset if ios/ exists
const appIconDir = path.join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset');
const contentsPath = path.join(appIconDir, 'Contents.json');
if (fs.existsSync(contentsPath)) {
  const contents = JSON.parse(fs.readFileSync(contentsPath, 'utf8'));
  const renderedCache = new Map();
  for (const img of contents.images ?? []) {
    if (!img.filename) continue;
    const basePx = parseFloat(String(img.size || '1024x1024').split('x')[0]);
    const scaleMult = parseFloat(String(img.scale || '1x').replace('x', '')) || 1;
    const px = Math.round(basePx * scaleMult);
    if (!renderedCache.has(px)) {
      renderedCache.set(px, encodePngRgba(px, px, renderOpaqueIosIconRgba(px)));
    }
    fs.writeFileSync(path.join(appIconDir, img.filename), renderedCache.get(px));
  }
  console.log(`[ios-icons] Populated ${renderedCache.size} opaque icon sizes in Xcode AppIcon.appiconset`);
}
