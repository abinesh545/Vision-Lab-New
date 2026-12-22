import { createImg, type Img } from './types';

/** Small deterministic PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal sample via Box–Muller. */
export function gaussianRandom(rand: () => number): number {
  const u = Math.max(1e-12, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// 5×7 bitmap font for the sample image (subset).
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function drawText(img: Img, text: string, x0: number, y0: number, scale: number, rgb: [number, number, number]) {
  let cx = x0;
  for (const ch of text) {
    const g = FONT[ch] ?? FONT[' '];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (g[r][c] !== '1') continue;
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) setPx(img, cx + c * scale + sx, y0 + r * scale + sy, rgb);
      }
    }
    cx += 6 * scale;
  }
}

function setPx(img: Img, x: number, y: number, rgb: [number, number, number]) {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const o = (y * img.width + x) * 3;
  img.data[o] = rgb[0];
  img.data[o + 1] = rgb[1];
  img.data[o + 2] = rgb[2];
}

/**
 * Synthetic RGB test image for the playground: gradient background, filled
 * shapes, a ring, a dot grid, fine stripes, bitmap text and Gaussian noise.
 */
export function makeSampleImage(width = 640, height = 480, noiseSigma = 4, seed = 7): Img {
  const img = createImg(width, height, 3);
  const s = width / 640;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = x / (width - 1);
      const u = y / (height - 1);
      setPx(img, x, y, [Math.round(40 + 150 * t), Math.round(50 + 120 * t + 30 * u), Math.round(70 + 100 * (1 - u))]);
    }
  }
  const disc = (cx: number, cy: number, r: number, rgb: [number, number, number], inner = 0) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r && d >= inner) setPx(img, x, y, rgb);
      }
  };
  const rect = (x0: number, y0: number, w: number, h: number, rgb: [number, number, number]) => {
    for (let y = Math.round(y0); y < y0 + h; y++) for (let x = Math.round(x0); x < x0 + w; x++) setPx(img, x, y, rgb);
  };
  rect(40 * s, 60 * s, 140 * s, 100 * s, [245, 245, 240]);
  rect(70 * s, 85 * s, 80 * s, 50 * s, [20, 20, 25]);
  disc(290 * s, 120 * s, 60 * s, [220, 40, 40]);
  disc(420 * s, 120 * s, 50 * s, [40, 190, 70]);
  disc(540 * s, 120 * s, 45 * s, [40, 80, 220]);
  disc(540 * s, 120 * s, 20 * s, [250, 230, 60]);
  disc(120 * s, 300 * s, 70 * s, [250, 250, 250], 50 * s);
  // Triangle
  const tx = 300 * s, ty = 230 * s, th = 120 * s;
  for (let y = 0; y < th; y++) {
    const half = (y / th) * 70 * s;
    for (let x = -half; x <= half; x++) setPx(img, Math.round(tx + x), Math.round(ty + y), [250, 160, 30]);
  }
  // Dot grid (good for contours / connected components)
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) disc((420 + i * 32) * s, (240 + j * 30) * s, (5 + i) * s, [15, 15, 15]);
  // Fine stripes (aliasing / JPEG blocking)
  for (let y = Math.round(380 * s); y < Math.round(440 * s); y++)
    for (let x = Math.round(40 * s); x < Math.round(240 * s); x++) {
      const p = Math.floor((x - 40 * s) / Math.max(1, Math.round(1 + (x - 40 * s) / (50 * s))));
      const v = p % 2 ? 230 : 30;
      setPx(img, x, y, [v, v, v]);
    }
  drawText(img, 'VISIONLAB 2026', Math.round(270 * s), Math.round(400 * s), Math.max(1, Math.round(4 * s)), [10, 10, 10]);
  if (noiseSigma > 0) {
    const rand = mulberry32(seed);
    for (let i = 0; i < img.data.length; i++) img.data[i] = Math.round(img.data[i] + noiseSigma * gaussianRandom(rand));
  }
  return img;
}

/** Linear-light colourful scene (RGB floats in 0…1), used by Bayer / ISP simulations. */
export function makeColorScene(width: number, height: number, variant: 'bayer' | 'isp' = 'bayer'): Float32Array {
  const out = new Float32Array(width * height * 3);
  const set = (x: number, y: number, r: number, g: number, b: number) => {
    const o = 3 * (y * width + x);
    out[o] = r;
    out[o + 1] = g;
    out[o + 2] = b;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / Math.max(1, width - 1);
      const v = y / Math.max(1, height - 1);
      if (variant === 'bayer') {
        // Quadrants of saturated colour, a diagonal edge, a disc and fine stripes.
        let r = u < 0.5 ? 0.9 : 0.1;
        let g = v < 0.5 ? 0.8 : 0.2;
        let b = 0.15 + 0.7 * (1 - u);
        if (x + y < width * 0.45) [r, g, b] = [0.95, 0.85, 0.2];
        const d = Math.hypot(x - width * 0.65, y - height * 0.62);
        if (d < width * 0.18) [r, g, b] = [0.15, 0.35, 0.95];
        if (y > height * 0.82) {
          const s = x % 2 === 0 ? 0.95 : 0.05;
          [r, g, b] = [s, s, s];
        }
        set(x, y, r, g, b);
      } else {
        // ISP: 6 colour patches, gray ramp, white disc, fine line pattern.
        let r = 0.18, g = 0.18, b = 0.18;
        const patches: [number, number, number][] = [
          [0.45, 0.06, 0.05], [0.08, 0.35, 0.08], [0.05, 0.08, 0.42],
          [0.55, 0.5, 0.05], [0.45, 0.08, 0.35], [0.05, 0.38, 0.45],
        ];
        if (v < 0.4) {
          const i = Math.min(5, Math.floor(u * 6));
          const inset = (u * 6) % 1;
          if (inset > 0.08 && inset < 0.92 && v > 0.05 && v < 0.35) [r, g, b] = patches[i];
        } else if (v < 0.6) {
          const lv = Math.pow(u, 2.2) * 0.9;
          [r, g, b] = [lv, lv, lv];
        } else {
          const d = Math.hypot(u - 0.25, (v - 0.8) * (height / width));
          if (d < 0.1) [r, g, b] = [0.85, 0.85, 0.85];
          if (u > 0.55 && u < 0.95) {
            const l = Math.floor(x / Math.max(1, Math.round(1 + 4 * (u - 0.55)))) % 2 ? 0.8 : 0.05;
            [r, g, b] = [l, l, l];
          }
        }
        set(x, y, r, g, b);
      }
    }
  }
  return out;
}
