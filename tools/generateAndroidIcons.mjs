/**
 * Pure Node.js PNG generator for Iron Atlas 3D Android mipmap icons.
 * Renders an obsidian rounded badge with molten-orange/crimson rim + Kettlebell silhouette.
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

function renderIconRgba(size, roundOnly = false) {
  const buf = Buffer.alloc(size * size * 4);
  const half = size * 0.5;
  const cornerR = roundOnly ? half : size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = x + 0.5 - half;
      const ny = y + 0.5 - half;

      const boxHalf = half - size * 0.03;
      const inner = boxHalf - cornerR;
      const qx = Math.max(Math.abs(nx) - inner, 0);
      const qy = Math.max(Math.abs(ny) - inner, 0);
      const dist = Math.hypot(qx, qy) - cornerR;

      if (dist > 0.75) {
        buf[idx + 3] = 0;
        continue;
      }

      const aa = Math.max(0, Math.min(1, 0.75 - dist));
      const u = x / size;
      const v = y / size;

      // Dark obsidian gradient
      let r = 8 + u * 12;
      let g = 14 + v * 16;
      let b = 30 + (1 - u) * 18;

      // Molten orange-crimson border
      if (dist > -size * 0.045) {
        const t = (u + v) * 0.5;
        r = 249 * (1 - t) + 244 * t;
        g = 115 * (1 - t) + 63 * t;
        b = 22 * (1 - t) + 94 * t;
      }

      // Kettlebell handle arch (normalized coords)
      const hx = (x + 0.5) / size - 0.5;
      const hy = (y + 0.5) / size - 0.36;
      const handleDist = Math.hypot(hx, hy * 1.15);
      const inHandle =
        hy < 0.08 &&
        handleDist > 0.135 &&
        handleDist < 0.215;

      // Kettlebell cast-iron sphere with flat bottom
      const bx = (x + 0.5) / size - 0.5;
      const by = (y + 0.5) / size - 0.60;
      const bellDist = Math.hypot(bx, by);
      const inBell = bellDist < 0.235 && by < 0.185;

      if (inHandle) {
        r = 226;
        g = 232;
        b = 240;
      }
      if (inBell) {
        const shade = Math.max(0.35, 1 - bellDist * 2.2);
        r = 249 * shade + 244 * (1 - shade) * 0.5;
        g = 115 * shade + 40 * (1 - shade);
        b = 22 * shade + 50 * (1 - shade);

        // Glowing core highlight on bell
        const hi = Math.hypot(bx + 0.06, by + 0.06);
        if (hi < 0.08) {
          const w = (1 - hi / 0.08) * 0.45;
          r = r * (1 - w) + 255 * w;
          g = g * (1 - w) + 230 * w;
          b = b * (1 - w) + 180 * w;
        }
      }

      buf[idx] = Math.round(Math.min(255, r));
      buf[idx + 1] = Math.round(Math.min(255, g));
      buf[idx + 2] = Math.round(Math.min(255, b));
      buf[idx + 3] = Math.round(aa * 255);
    }
  }
  return buf;
}

const mipmaps = [
  { dir: 'mipmap-mdpi', size: 48 },
  { dir: 'mipmap-hdpi', size: 72 },
  { dir: 'mipmap-xhdpi', size: 96 },
  { dir: 'mipmap-xxhdpi', size: 144 },
  { dir: 'mipmap-xxxhdpi', size: 192 },
];

const resDir = path.join(ROOT, 'android/app/src/main/res');
if (fs.existsSync(resDir)) {
  for (const m of mipmaps) {
    const targetDir = path.join(resDir, m.dir);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'ic_launcher.png'), encodePngRgba(m.size, m.size, renderIconRgba(m.size, false)));
    fs.writeFileSync(path.join(targetDir, 'ic_launcher_round.png'), encodePngRgba(m.size, m.size, renderIconRgba(m.size, true)));
    fs.writeFileSync(path.join(targetDir, 'ic_launcher_foreground.png'), encodePngRgba(m.size, m.size, renderIconRgba(m.size, false)));
  }
  console.log('[icons] Generated Iron Atlas 3D Android mipmap icons');
}
