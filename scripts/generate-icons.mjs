// Generates PNG icons from SVG using a minimal path — no deps.
// Output: public/icons/icon-192.png, icon-512.png, maskable-512.png, apple-touch-icon.png
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { resolve } from "node:path";

const OUT = resolve(process.cwd(), "public/icons");
mkdirSync(OUT, { recursive: true });

// --- Tiny PNG encoder (RGBA) ---
function crc32(buf) {
  let c, table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = (crc >>> 8) ^ table[(crc ^ b) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  // scanlines prefixed with filter byte (0 = none)
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = deflateSync(raw);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// --- Draw helpers on an RGBA buffer ---
function makeCanvas(w, h) { return { w, h, data: Buffer.alloc(w * h * 4) }; }
function setPx(c, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= c.w || y >= c.h) return;
  const i = (y * c.w + x) * 4;
  c.data[i] = r; c.data[i + 1] = g; c.data[i + 2] = b; c.data[i + 3] = a;
}
function fill(c, r, g, b, a = 255) {
  for (let i = 0; i < c.data.length; i += 4) {
    c.data[i] = r; c.data[i + 1] = g; c.data[i + 2] = b; c.data[i + 3] = a;
  }
}
function fillRectRounded(c, x, y, w, h, radius, r, g, b) {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      const dx = px < x + radius ? x + radius - px : px >= x + w - radius ? px - (x + w - radius - 1) : 0;
      const dy = py < y + radius ? y + radius - py : py >= y + h - radius ? py - (y + h - radius - 1) : 0;
      if (dx * dx + dy * dy <= radius * radius) setPx(c, px, py, r, g, b, 255);
    }
  }
}
function fillCircle(c, cx, cy, radius, r, g, b, a = 255) {
  for (let py = cy - radius; py <= cy + radius; py++) {
    for (let px = cx - radius; px <= cx + radius; px++) {
      const dx = px - cx, dy = py - cy;
      if (dx * dx + dy * dy <= radius * radius) setPx(c, px, py, r, g, b, a);
    }
  }
}
function drawLine(c, x0, y0, x1, y1, thickness, r, g, b) {
  const dx = x1 - x0, dy = y1 - y0;
  const steps = Math.ceil(Math.hypot(dx, dy));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = Math.round(x0 + dx * t);
    const y = Math.round(y0 + dy * t);
    fillCircle(c, x, y, Math.round(thickness / 2), r, g, b);
  }
}

// --- Compose the Safar icon ---
// Dark-green rounded background + gold S + tram line
function drawIcon(size, { maskable = false } = {}) {
  const c = makeCanvas(size, size);
  const bg = [5, 61, 43];        // #053D2B primary dark
  const accent = [10, 104, 71];  // #0A6847 primary
  const gold = [212, 175, 55];   // #D4AF37
  const cream = [245, 242, 235]; // #F5F2EB

  fill(c, bg[0], bg[1], bg[2]);
  const safe = maskable ? Math.round(size * 0.1) : 0;  // inner safe area
  const radius = maskable ? 0 : Math.round(size * 0.22);
  if (!maskable) {
    // Transparent corners
    for (let i = 0; i < c.data.length; i += 4) c.data[i + 3] = 0;
    fillRectRounded(c, 0, 0, size, size, radius, bg[0], bg[1], bg[2]);
  }

  // Gold tram track arc (simulated stop markers along a diagonal)
  const stops = 5;
  const pad = Math.round(size * (0.22 + safe / size));
  const x0 = pad, y0 = size - pad;
  const x1 = size - pad, y1 = pad;
  drawLine(c, x0, y0, x1, y1, Math.max(4, Math.round(size * 0.025)), accent[0], accent[1], accent[2]);
  for (let i = 0; i <= stops; i++) {
    const t = i / stops;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    fillCircle(c, x, y, Math.max(5, Math.round(size * 0.035)), cream[0], cream[1], cream[2]);
    fillCircle(c, x, y, Math.max(2, Math.round(size * 0.018)), accent[0], accent[1], accent[2]);
  }

  // Gold "S" pin in the center-top
  const pinCx = Math.round(size * 0.5);
  const pinCy = Math.round(size * 0.38);
  const pinR = Math.round(size * 0.18);
  fillCircle(c, pinCx, pinCy + Math.round(pinR * 0.2), Math.round(pinR * 1.02), 0, 0, 0, 60); // soft shadow
  fillCircle(c, pinCx, pinCy, pinR, gold[0], gold[1], gold[2]);
  // Simple "S" glyph: three horizontal bars
  const barH = Math.max(3, Math.round(size * 0.018));
  const barW = Math.round(pinR * 1.0);
  const cx = pinCx - Math.round(barW / 2);
  const offsets = [-pinR * 0.45, 0, pinR * 0.45];
  for (const dy of offsets) {
    fillRectRounded(c, cx, pinCy + Math.round(dy) - Math.round(barH / 2), barW, barH, Math.round(barH / 2), bg[0], bg[1], bg[2]);
  }
  // Side cuts to mimic S shape
  fillRectRounded(c, cx + Math.round(barW * 0.6), pinCy + Math.round(offsets[0]) - Math.round(barH / 2) + 1, Math.round(barW * 0.4), Math.round(pinR * 0.45), Math.round(barH / 2), gold[0], gold[1], gold[2]);
  fillRectRounded(c, cx, pinCy + Math.round(offsets[1]) + Math.round(barH / 2), Math.round(barW * 0.4), Math.round(pinR * 0.45), Math.round(barH / 2), gold[0], gold[1], gold[2]);

  return encodePNG(size, size, c.data);
}

const targets = [
  { file: "icon-192.png", size: 192 },
  { file: "icon-512.png", size: 512 },
  { file: "maskable-512.png", size: 512, maskable: true },
  { file: "apple-touch-icon.png", size: 180 },
];

for (const t of targets) {
  const buf = drawIcon(t.size, { maskable: !!t.maskable });
  writeFileSync(resolve(OUT, t.file), buf);
  console.log("wrote", t.file, buf.length, "bytes");
}
