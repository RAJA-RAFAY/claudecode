/**
 * Generates the GlassOS extension icons as PNGs with zero dependencies.
 *
 * The artwork is drawn procedurally into an RGBA buffer (a macOS-style
 * "squircle" tile holding a layered glass sheet) and encoded with Node's
 * built-in zlib. No third-party image assets are used, so everything here is
 * original and safe to redistribute.
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- tiny PNG encoder ---------- */
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = c ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // colour type RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- drawing helpers ---------- */
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mix = (a, b, t) => a + (b - a) * clamp01(t);
const smooth = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
/** Signed distance to a superellipse (the macOS squircle), negative inside. */
function squircleSD(x, y, half, n = 5) {
  const ax = Math.abs(x) / half;
  const ay = Math.abs(y) / half;
  const d = Math.pow(Math.pow(ax, n) + Math.pow(ay, n), 1 / n);
  return (d - 1) * half;
}

function render(size) {
  const S = size * 4; // supersample 4x, box-filtered down
  const buf = Buffer.alloc(S * S * 4);
  const half = S / 2;
  const inset = S * 0.055;
  const r = half - inset;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const px = x + 0.5 - half;
      const py = y + 0.5 - half;
      const sd = squircleSD(px, py, r);
      const alpha = 1 - smooth(-1.2, 1.2, sd);
      if (alpha <= 0) continue;

      const u = (px + r) / (2 * r); // 0..1 left→right
      const v = (py + r) / (2 * r); // 0..1 top→bottom

      // Base tile: deep blue → violet diagonal, the GlassOS accent ramp.
      let R = mix(mix(28, 78, u), mix(96, 170, u), v);
      let G = mix(mix(96, 140, u), mix(70, 120, u), v);
      let B = mix(mix(220, 246, u), mix(200, 236, u), v);

      // Warm highlight bloom in the upper-left, like light entering glass.
      const bloom = Math.exp(-(((u - 0.26) ** 2 + (v - 0.2) ** 2) / 0.06));
      R = mix(R, 255, bloom * 0.55);
      G = mix(G, 252, bloom * 0.5);
      B = mix(B, 255, bloom * 0.35);

      // The floating glass sheet: a smaller squircle lifted off the tile.
      const sheet = squircleSD(px, py + r * 0.03, r * 0.56, 4);
      const inSheet = 1 - smooth(-1.5, 1.5, sheet);
      if (inSheet > 0) {
        const sv = (py + r * 0.56) / (r * 1.12);
        const sheetLight = mix(0.42, 0.1, clamp01(sv));
        R = mix(R, 255, inSheet * sheetLight);
        G = mix(G, 255, inSheet * sheetLight);
        B = mix(B, 255, inSheet * sheetLight);
        // Specular rim along the sheet's top edge.
        const rim = (1 - smooth(-r * 0.035, 0, sheet)) * (1 - clamp01(sv * 1.6));
        R = mix(R, 255, rim * 0.85);
        G = mix(G, 255, rim * 0.85);
        B = mix(B, 255, rim * 0.9);
      }

      // Outer rim light around the whole tile.
      const outerRim = 1 - smooth(-S * 0.016, 0, sd);
      const rimFalloff = 1 - clamp01(v * 1.1);
      R = mix(R, 255, outerRim * (0.14 + rimFalloff * 0.5));
      G = mix(G, 255, outerRim * (0.14 + rimFalloff * 0.5));
      B = mix(B, 255, outerRim * (0.18 + rimFalloff * 0.5));

      const i = (y * S + x) * 4;
      buf[i] = Math.round(clamp01(R / 255) * 255);
      buf[i + 1] = Math.round(clamp01(G / 255) * 255);
      buf[i + 2] = Math.round(clamp01(B / 255) * 255);
      buf[i + 3] = Math.round(alpha * 255);
    }
  }

  // Downsample 4x with a box filter for clean edges.
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let R = 0, G = 0, B = 0, A = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const i = ((y * 4 + dy) * S + (x * 4 + dx)) * 4;
          const a = buf[i + 3] / 255;
          R += buf[i] * a; G += buf[i + 1] * a; B += buf[i + 2] * a; A += a;
        }
      }
      const o = (y * size + x) * 4;
      if (A > 0) {
        out[o] = Math.round(R / A);
        out[o + 1] = Math.round(G / A);
        out[o + 2] = Math.round(B / A);
      }
      out[o + 3] = Math.round((A / 16) * 255);
    }
  }
  return encodePNG(size, size, out);
}

mkdirSync(resolve(ROOT, 'public/icons'), { recursive: true });
for (const size of [16, 32, 48, 96, 128]) {
  const png = render(size);
  writeFileSync(resolve(ROOT, `public/icons/icon-${size}.png`), png);
  console.log(`icons/icon-${size}.png  ${png.length} bytes`);
}
