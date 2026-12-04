/* Generates the PWA icons as PNG without any dependency:
   charcoal rounded square, green circle, white plus.
   Run: node tools/make-icons.js */

'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'app', 'icons');
const SS = 4; /* supersampling factor */

/* ------------------------------------------------------------------ PNG */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   /* bit depth */
  ihdr[9] = 6;   /* RGBA */
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; /* filter: none */
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

/* -------------------------------------------------------------- raster */

const INK = [0x1b, 0x1b, 0x1d, 255];
const GREEN = [0x16, 0xa3, 0x4a, 255];
const WHITE = [0xff, 0xff, 0xff, 255];

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.max(x0 + r, Math.min(x1 - r, x));
  const cy = Math.max(y0 + r, Math.min(y1 - r, y));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function render(size) {
  const S = size * SS;
  const buf = Buffer.alloc(S * S * 4);
  const put = (i, c) => {
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; buf[i + 3] = c[3];
  };

  const rr = (x0, y0, x1, y1, r, c) => {
    for (let y = Math.floor(y0 * S); y < Math.ceil(y1 * S); y++) {
      for (let x = Math.floor(x0 * S); x < Math.ceil(x1 * S); x++) {
        if (inRoundedRect((x + 0.5) / S, (y + 0.5) / S, x0, y0, x1, y1, r)) put((y * S + x) * 4, c);
      }
    }
  };

  const circle = (cx, cy, r, c) => {
    for (let y = Math.floor((cy - r) * S); y < Math.ceil((cy + r) * S); y++) {
      for (let x = Math.floor((cx - r) * S); x < Math.ceil((cx + r) * S); x++) {
        const dx = (x + 0.5) / S - cx;
        const dy = (y + 0.5) / S - cy;
        if (dx * dx + dy * dy <= r * r) put((y * S + x) * 4, c);
      }
    }
  };

  /* full-bleed background so the maskable crop stays on brand */
  rr(0, 0, 1, 1, 0.22, INK);
  circle(0.5, 0.5, 0.255, GREEN);

  /* white plus, rounded caps */
  const t = 0.075;
  const half = 0.155;
  rr(0.5 - half, 0.5 - t / 2, 0.5 + half, 0.5 + t / 2, t / 2, WHITE);
  rr(0.5 - t / 2, 0.5 - half, 0.5 + t / 2, 0.5 + half, t / 2, WHITE);

  /* downsample */
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const i = ((y * SS + sy) * S + (x * SS + sx)) * 4;
          r += buf[i]; g += buf[i + 1]; b += buf[i + 2]; a += buf[i + 3];
        }
      }
      const n = SS * SS;
      const o = (y * size + x) * 4;
      out[o] = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = Math.round(a / n);
    }
  }
  return encodePNG(size, size, out);
}

fs.mkdirSync(OUT, { recursive: true });
[
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180]
].forEach(([name, size]) => {
  const file = path.join(OUT, name);
  fs.writeFileSync(file, render(size));
  console.log(name, fs.statSync(file).size, 'byte');
});
