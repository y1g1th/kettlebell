/**
 * Generates a crisp 1200x630 opaque PNG OpenGraph preview banner (public/og-preview.png)
 * so WhatsApp links for IRON ATLAS 3D render a rich dark-obsidian + molten-orange card.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = 'C:/Users/yigit/.gemini/antigravity/scratch/kettlebell-anatomy-atlas';
const W = 1200;
const H = 630;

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

const buf = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    const u = x / W;
    const v = y / H;

    // Dark obsidian studio background
    let r = 6 + u * 12;
    let g = 10 + v * 14;
    let b = 24 + (1 - u) * 20;

    // Subtle grid lines
    if (x % 60 === 0 || y % 60 === 0) {
      r += 6;
      g += 10;
      b += 18;
    }

    // Center-left molten kettlebell glow + center-right cyan biometric ring
    const d1 = Math.hypot((x - 360) / 280, (y - 315) / 280);
    if (d1 < 1) {
      const w = (1 - d1) * 0.42;
      r += 249 * w;
      g += 105 * w;
      b += 22 * w;
    }
    const d2 = Math.hypot((x - 860) / 300, (y - 315) / 300);
    if (d2 < 1) {
      const w = (1 - d2) * 0.24;
      r += 56 * w;
      g += 189 * w;
      b += 248 * w;
    }

    // Center emblem Kettlebell silhouette
    const cx = 600;
    const cy = 315;
    const ringR = Math.hypot(x - cx, y - cy);
    if (Math.abs(ringR - 210) < 4) {
      r = 249;
      g = 115;
      b = 22;
    }
    if (Math.abs(ringR - 240) < 2) {
      r = 56;
      g = 189;
      b = 248;
    }

    const hx = (x - cx) / 260;
    const hy = (y - (cy - 68)) / 260;
    const handleDist = Math.hypot(hx, hy * 1.15);
    const inHandle = hy < 0.08 && handleDist > 0.14 && handleDist < 0.22;

    const bx = (x - cx) / 260;
    const by = (y - (cy + 38)) / 260;
    const bellDist = Math.hypot(bx, by);
    const inBell = bellDist < 0.24 && by < 0.19;

    if (inHandle) {
      r = 226;
      g = 232;
      b = 240;
    }
    if (inBell) {
      const shade = Math.max(0.38, 1 - bellDist * 2.1);
      r = 249 * shade + 244 * (1 - shade) * 0.5;
      g = 115 * shade + 42 * (1 - shade);
      b = 22 * shade + 56 * (1 - shade);
    }

    buf[idx] = Math.round(Math.min(255, r));
    buf[idx + 1] = Math.round(Math.min(255, g));
    buf[idx + 2] = Math.round(Math.min(255, b));
    buf[idx + 3] = 255;
  }
}

fs.writeFileSync(path.join(ROOT, 'public/og-preview.png'), encodePngRgba(W, H, buf));
console.log('[og-banner] Wrote 1200x630 public/og-preview.png');
