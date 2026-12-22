// Generates the PWA PNG icons (public/icon-192.png, public/icon-512.png)
// without external dependencies: rasterises the logo analytically and writes
// a minimal PNG (RGBA, zlib-compressed). Run: node scripts/generate-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function render(size) {
  const s = size / 32; // design grid is 32×32 (same as favicon.svg)
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const bg = [0x0b, 0x63, 0xce];
  const SS = 4; // supersampling for anti-aliasing
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let cover = 0;
      let white = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const px = (x + (sx + 0.5) / SS) / s;
          const py = (y + (sy + 0.5) / SS) / s;
          // rounded square, radius 7 (maskable-safe: fill whole canvas)
          const r = 7;
          const qx = Math.max(Math.abs(px - 16) - (16 - r), 0);
          const qy = Math.max(Math.abs(py - 16) - (16 - r), 0);
          if (Math.hypot(qx, qy) > r) continue;
          cover++;
          const d = Math.hypot(px - 16, py - 16);
          const ring = Math.abs(d - 7.5) < 1.1;
          const dot = d < 2.6;
          const bar = Math.abs(py - 16) < 1 && ((px > 3 && px < 8.5) || (px > 23.5 && px < 29));
          if (ring || dot || bar) white++;
        }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      const a = cover / (SS * SS);
      const w = cover ? white / cover : 0;
      raw[o] = Math.round(bg[0] * (1 - w) + 255 * w);
      raw[o + 1] = Math.round(bg[1] * (1 - w) + 255 * w);
      raw[o + 2] = Math.round(bg[2] * (1 - w) + 255 * w);
      raw[o + 3] = Math.round(a * 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [192, 512]) {
  writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), render(size));
  console.log(`public/icon-${size}.png`);
}
