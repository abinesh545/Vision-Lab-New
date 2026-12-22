import { describe, expect, it } from 'vitest';
import { fromRGBA, histStats, histogram, toGray, toRGBA } from './color';
import { canny, gaussianKernel, medianBlur, sobel, sobelImage } from './filters';
import { crop, resize } from './geometry';
import { diffMapRGBA, mse, psnr } from './metrics';
import { dilate, erode, morphology } from './morphology';
import { adaptiveThreshold, otsuThreshold, threshold } from './threshold';
import { reflect101, type Img } from './types';

const gray = (w: number, h: number, f: (x: number, y: number) => number): Img => {
  const data = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[y * w + x] = f(x, y);
  return { width: w, height: h, channels: 1, data };
};

describe('colour & histogram', () => {
  it('BT.601 / BT.709 grayscale of pure colours', () => {
    const img = fromRGBA([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255], 3, 1);
    expect(Array.from(toGray(img, 'bt601').data)).toEqual([76, 150, 29]);
    expect(Array.from(toGray(img, 'bt709').data)).toEqual([54, 182, 18]);
  });
  it('RGBA round trip', () => {
    const rgba = [1, 2, 3, 255, 4, 5, 6, 255];
    expect(Array.from(toRGBA(fromRGBA(rgba, 2, 1)))).toEqual(rgba);
  });
  it('histogram stats', () => {
    const s = histStats(histogram(gray(4, 1, (x) => [10, 20, 30, 40][x])));
    expect(s).toMatchObject({ count: 4, min: 10, max: 40, mean: 25 });
    expect(s.std).toBeCloseTo(Math.sqrt(125), 10);
  });
  it('reflect101 keeps parity', () => {
    expect([-2, -1, 0, 4, 5, 6].map((i) => reflect101(i, 5))).toEqual([2, 1, 0, 4, 3, 2]);
  });
});

describe('thresholding', () => {
  it('Otsu separates a bimodal histogram between the modes', () => {
    const h = new Array(256).fill(0);
    h[40] = 100;
    h[41] = 50;
    h[200] = 80;
    h[201] = 70;
    const t = otsuThreshold(h);
    expect(t).toBeGreaterThanOrEqual(41);
    expect(t).toBeLessThan(200);
  });
  it('manual threshold and invert', () => {
    const g = gray(3, 1, (x) => [10, 128, 200][x]);
    expect(Array.from(threshold(g, 128).data)).toEqual([0, 0, 255]);
    expect(Array.from(threshold(g, 128, true).data)).toEqual([255, 255, 0]);
  });
  it('adaptive threshold handles an illumination gradient', () => {
    // dark text pixel on a bright ramp: global threshold would fail on one side
    const g = gray(20, 5, (x, y) => (x === 10 && y === 2 ? 20 : 50 + x * 10));
    const out = adaptiveThreshold(g, 5, 5, 'mean');
    expect(out.data[2 * 20 + 10]).toBe(0);
    expect(out.data[2 * 20 + 3]).toBe(255);
    const outG = adaptiveThreshold(g, 5, 5, 'gaussian');
    expect(outG.data[2 * 20 + 10]).toBe(0);
  });
});

describe('filters', () => {
  it('gaussian kernel is normalised and symmetric', () => {
    const k = gaussianKernel(1.5);
    expect(k.length).toBe(11);
    expect(k.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    expect(k[0]).toBeCloseTo(k[10], 10);
  });
  it('Sobel responds to a vertical step edge with Gx only', () => {
    const g = gray(6, 5, (x) => (x < 3 ? 0 : 255));
    const { gx, gy } = sobel(g.data, 6, 5);
    expect(gx[2 * 6 + 2]).toBe(4 * 255);
    expect(gx[2 * 6 + 3]).toBe(4 * 255);
    expect(gx[2 * 6 + 0]).toBe(0);
    expect(Math.max(...Array.from(gy).map(Math.abs))).toBe(0);
    expect(sobelImage(g).data[2 * 6 + 2]).toBe(255);
  });
  it('median removes salt noise', () => {
    const g = gray(5, 5, (x, y) => (x === 2 && y === 2 ? 255 : 50));
    expect(medianBlur(g, 3).data[12]).toBe(50);
  });
  it('Canny gives a thin edge on a step', () => {
    const g = gray(20, 10, (x) => (x < 10 ? 20 : 220));
    const { edges, edgeCount } = canny(g, 50, 150, 1);
    expect(edgeCount).toBeGreaterThan(0);
    for (let y = 2; y < 8; y++) {
      const row = Array.from(edges.data.subarray(y * 20, y * 20 + 20)).filter((v) => v).length;
      expect(row).toBeLessThanOrEqual(2);
    }
  });
});

describe('morphology', () => {
  const square = gray(7, 7, (x, y) => (x >= 2 && x <= 4 && y >= 2 && y <= 4 ? 255 : 0));
  const count = (i: Img) => i.data.filter((v) => v).length;
  it('erosion shrinks a 3×3 square to its centre', () => {
    const e = erode(square, 3);
    expect(count(e)).toBe(1);
    expect(e.data[3 * 7 + 3]).toBe(255);
  });
  it('dilation grows a 3×3 square to 5×5 (rect) and to a plus-shape (cross)', () => {
    expect(count(dilate(square, 3))).toBe(25);
    expect(count(dilate(square, 3, 'cross'))).toBe(21);
  });
  it('opening removes an isolated pixel, closing fills a hole', () => {
    const dot = gray(7, 7, (x, y) => (x === 3 && y === 3 ? 255 : 0));
    expect(count(morphology(dot, 'open', 3))).toBe(0);
    const ring = gray(7, 7, (x, y) => (x >= 1 && x <= 5 && y >= 1 && y <= 5 && !(x === 3 && y === 3) ? 255 : 0));
    expect(morphology(ring, 'close', 3).data[3 * 7 + 3]).toBe(255);
  });
});

describe('geometry & metrics', () => {
  const img = gray(4, 3, (x, y) => x * 10 + y * 50);
  it('resize to the same size is the identity (both methods)', () => {
    expect(Array.from(resize(img, 4, 3, 'bilinear').data)).toEqual(Array.from(img.data));
    expect(Array.from(resize(img, 4, 3, 'nearest').data)).toEqual(Array.from(img.data));
  });
  it('nearest 2× upscale duplicates pixels', () => {
    const r = resize(gray(2, 1, (x) => [0, 100][x]), 4, 1, 'nearest');
    expect(Array.from(r.data)).toEqual([0, 0, 100, 100]);
  });
  it('crop extracts and clamps', () => {
    expect(Array.from(crop(img, { x: 1, y: 1, w: 2, h: 1 }).data)).toEqual([60, 70]);
    expect(crop(img, { x: 3, y: 2, w: 10, h: 10 }).width).toBe(1);
  });
  it('PSNR / MSE', () => {
    expect(psnr([1, 2, 3], [1, 2, 3])).toBe(Infinity);
    expect(mse([0, 0], [2, 0])).toBe(2);
    expect(psnr([0], [255])).toBeCloseTo(0, 10);
    const d = diffMapRGBA([10, 10, 10, 255], [12, 10, 5, 255], 10);
    expect(Array.from(d.data)).toEqual([20, 0, 50, 255]);
    expect(d.maxAbs).toBe(5);
  });
});
