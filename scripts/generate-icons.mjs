/**
 * Generates the PWA icon set into public/ with no external dependencies.
 *
 * Installability on Android/Chrome requires real 192px and 512px raster icons, plus a
 * maskable variant so the launcher doesn't crop the artwork, and iOS wants an
 * apple-touch-icon. Rather than commit opaque binaries with no provenance, this script
 * rasterises them from the app's own visual motif (photo avatar + WhatsApp badge) and
 * hand-rolls the PNG encoding via the built-in zlib.
 *
 * Run with: npm run icons
 */
import zlib from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

const BRAND_GREEN = [0x16, 0xa3, 0x4a];
const WHATSAPP_GREEN = [0x25, 0xd3, 0x66];
const WHITE = [0xff, 0xff, 0xff];

// ---------------------------------------------------------------- PNG encoding

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  // Each scanline is prefixed with filter type 0 (None).
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: truecolour with alpha
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // adaptive filtering
  ihdr[12] = 0; // no interlace

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------ rasterising

/** Signed coverage helpers operate in normalised 0..1 space so one design scales to any size. */
function insideRoundedRect(x, y, inset, radius) {
  const min = inset;
  const max = 1 - inset;
  if (x < min || x > max || y < min || y > max) return false;
  const cx = Math.min(Math.max(x, min + radius), max - radius);
  const cy = Math.min(Math.max(y, min + radius), max - radius);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function insideCircle(x, y, cx, cy, r) {
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function blend(dst, src, alpha) {
  for (let i = 0; i < 3; i++) dst[i] = Math.round(dst[i] * (1 - alpha) + src[i] * alpha);
  dst[3] = Math.max(dst[3], Math.round(alpha * 255));
}

/**
 * The AgeCall mark: rounded green tile, a large white avatar circle, and a WhatsApp-green
 * badge with a white rim at the lower right — the same composition as a ContactCard.
 *
 * @param {number} size      output edge length in pixels
 * @param {boolean} maskable full-bleed background with the glyph pulled into the safe zone
 */
function renderIcon(size, { maskable = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const SS = 4; // supersampling factor per axis, for anti-aliased edges

  // Maskable icons get cropped to a circle of ~80% width by Android launchers, so the glyph
  // shrinks towards the centre and the tile becomes full-bleed.
  const inset = maskable ? 0 : 0.045;
  const cornerRadius = maskable ? 0 : 0.21;
  const glyphScale = maskable ? 0.78 : 1;

  const avatar = { cx: 0.5, cy: 0.47, r: 0.255 * glyphScale };
  const badgeRim = { cx: 0.5 + 0.215 * glyphScale, cy: 0.47 + 0.215 * glyphScale, r: 0.125 * glyphScale };
  const badge = { cx: badgeRim.cx, cy: badgeRim.cy, r: 0.098 * glyphScale };

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let bg = 0;
      let av = 0;
      let rim = 0;
      let bdg = 0;

      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size;
          const y = (py + (sy + 0.5) / SS) / size;
          if (insideRoundedRect(x, y, inset, cornerRadius)) bg++;
          if (insideCircle(x, y, avatar.cx, avatar.cy, avatar.r)) av++;
          if (insideCircle(x, y, badgeRim.cx, badgeRim.cy, badgeRim.r)) rim++;
          if (insideCircle(x, y, badge.cx, badge.cy, badge.r)) bdg++;
        }
      }

      const total = SS * SS;
      const px4 = (py * size + px) * 4;
      const pixel = [0, 0, 0, 0];
      if (bg) blend(pixel, BRAND_GREEN, bg / total);
      if (av) blend(pixel, WHITE, av / total);
      if (rim) blend(pixel, WHITE, rim / total);
      if (bdg) blend(pixel, WHATSAPP_GREEN, bdg / total);

      rgba[px4] = pixel[0];
      rgba[px4 + 1] = pixel[1];
      rgba[px4 + 2] = pixel[2];
      rgba[px4 + 3] = pixel[3];
    }
  }

  return encodePng(size, size, rgba);
}

// ------------------------------------------------------------------------ main

mkdirSync(OUT_DIR, { recursive: true });

const targets = [
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['icon-maskable-512.png', 512, { maskable: true }],
  // iOS applies its own rounded mask, so ship a full-bleed opaque tile.
  ['apple-touch-icon.png', 180, { maskable: true }],
];

for (const [name, size, opts] of targets) {
  const buf = renderIcon(size, opts);
  writeFileSync(path.join(OUT_DIR, name), buf);
  console.log(`${name.padEnd(26)} ${size}x${size}  ${(buf.length / 1024).toFixed(1)} kB`);
}
