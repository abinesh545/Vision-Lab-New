import { describe, expect, it } from 'vitest';
import { connectedComponents, findBlobs } from './contours';
import { CFA_PATTERNS, cfaColor, demosaic, mosaic, reconstructionTaps } from './demosaic';
import { dct2, idct2, processBlock, qualityScale, runLengthAC, scaledQuantTable, ZIGZAG, JPEG_LUMA_Q50 } from './dct';
import { applyCCM, applyGamma, correctDefects, grayWorldGains, lensShadingCorrect, simulateCapture, subtractBlack } from './isp';
import { newOp, runPipeline } from './ops';
import { makeColorScene, makeSampleImage } from './synthetic';
import type { Img } from './types';

const bin = (rows: string[]): Img => {
  const h = rows.length, w = rows[0].length;
  const data = new Uint8ClampedArray(w * h);
  rows.forEach((r, y) => [...r].forEach((c, x) => (data[y * w + x] = c === '#' ? 255 : 0)));
  return { width: w, height: h, channels: 1, data };
};

describe('connected components & contours', () => {
  const img = bin(['##....#', '##....#', '...#...', '....#..', '#......']);
  it('counts components with 4 and 8 connectivity', () => {
    expect(connectedComponents(img.data, img.width, img.height, 8).count).toBe(4);
    expect(connectedComponents(img.data, img.width, img.height, 4).count).toBe(5);
  });
  it('blob area, bbox, centroid and contour', () => {
    const { blobs } = findBlobs(img, 8);
    const sq = blobs[0];
    expect(sq.area).toBe(4);
    expect(sq.bbox).toEqual({ x: 0, y: 0, w: 2, h: 2 });
    expect(sq.centroid).toEqual({ x: 0.5, y: 0.5 });
    expect(sq.contour.length).toBe(4);
    expect(sq.perimeter).toBe(4);
  });
  it('traces a ring outer border only once', () => {
    const ring = bin(['.....', '.###.', '.#.#.', '.###.', '.....']);
    const { blobs } = findBlobs(ring, 8);
    expect(blobs).toHaveLength(1);
    expect(blobs[0].contour.length).toBe(8);
  });
});

describe('Bayer demosaic', () => {
  const w = 6, h = 6;
  const flat = new Float32Array(w * h * 3).map((_, i) => [200, 120, 40][i % 3]);
  it('CFA layouts', () => {
    expect([0, 1].map((x) => cfaColor('RGGB', x, 0))).toEqual([0, 1]);
    expect(cfaColor('BGGR', 0, 0)).toBe(2);
    expect(cfaColor('GRBG', 1, 0)).toBe(0);
    expect(cfaColor('GBRG', 0, 1)).toBe(0);
  });
  for (const p of CFA_PATTERNS)
    for (const m of ['nearest', 'bilinear', 'malvar'] as const)
      it(`${m} reproduces a flat colour exactly (${p})`, () => {
        const out = demosaic(mosaic(flat, w, h, p), w, h, p, m);
        out.forEach((v, i) => expect(v).toBeCloseTo(flat[i], 4));
      });
  it('bilinear weights at an R site: G from 4 orthogonal, B from 4 diagonal neighbours', () => {
    const g = reconstructionTaps('bilinear', 'RGGB', 2, 2, w, h, 1);
    expect(g).toHaveLength(4);
    g.forEach((t) => expect(t.weight).toBe(0.25));
    expect(reconstructionTaps('bilinear', 'RGGB', 2, 2, w, h, 2).map((t) => [t.x, t.y]).sort()).toEqual([[1, 1], [1, 3], [3, 1], [3, 3]]);
  });
  it('nearest neighbour copies one photosite of the right colour', () => {
    const t = reconstructionTaps('nearest', 'RGGB', 1, 1, w, h, 0);
    expect(t).toEqual([{ x: 0, y: 0, weight: 1 }]);
  });
  it('bilinear reproduces a horizontal linear ramp in G at interior R sites', () => {
    const ramp = new Float32Array(w * h * 3).map((_, i) => Math.floor(i / 3) % w * 10);
    const out = demosaic(mosaic(ramp, w, h, 'RGGB'), w, h, 'RGGB', 'bilinear');
    expect(out[3 * (2 * w + 2) + 1]).toBeCloseTo(20, 6);
  });
});

describe('JPEG DCT', () => {
  const block = Array.from({ length: 64 }, (_, i) => (i * 37) % 256);
  it('DCT/IDCT round trip', () => {
    const r = idct2(dct2(block));
    r.forEach((v, i) => expect(v).toBeCloseTo(block[i], 8));
  });
  it('DC term = 8 × mean of the level-shifted block', () => {
    const shifted = block.map((v) => v - 128);
    const mean = shifted.reduce((a, b) => a + b, 0) / 64;
    expect(dct2(shifted)[0]).toBeCloseTo(8 * mean, 8);
  });
  it('IJG quality scaling', () => {
    expect(qualityScale(50)).toBe(100);
    expect(qualityScale(10)).toBe(500);
    expect(qualityScale(90)).toBe(20);
    expect(scaledQuantTable(50)).toEqual(JPEG_LUMA_Q50);
    expect(scaledQuantTable(100).every((q) => q === 1)).toBe(true);
    expect(scaledQuantTable(90)[0]).toBe(3);
    expect(scaledQuantTable(1)[63]).toBe(255);
  });
  it('zig-zag order and run-length', () => {
    expect(ZIGZAG.slice(0, 10)).toEqual([0, 1, 8, 16, 9, 2, 3, 10, 17, 24]);
    expect(ZIGZAG[63]).toBe(63);
    expect(new Set(ZIGZAG).size).toBe(64);
    const zz = new Array(64).fill(0);
    zz[0] = 50;
    zz[1] = -3;
    zz[20] = 1;
    expect(runLengthAC(zz)).toEqual([
      { kind: 'ac', run: 0, size: 2, value: -3 },
      { kind: 'ZRL' },
      { kind: 'ac', run: 2, size: 1, value: 1 },
      { kind: 'EOB' },
    ]);
  });
  it('flat block whose DC is a multiple of Q(0,0) survives exactly; others lose < 1 level', () => {
    expect(processBlock(new Array(64).fill(144), 50).mse).toBe(0);
    expect(Math.max(...processBlock(new Array(64).fill(77), 50).error.map(Math.abs))).toBeLessThanOrEqual(1);
  });
});

describe('ISP stages', () => {
  const w = 16, h = 12;
  const scene = makeColorScene(w, h, 'isp');
  it('black level, LSC and grey-world', () => {
    expect(Array.from(subtractBlack([64, 4095, 2079.5], 64, 4095))).toEqual([0, 1, 0.5]);
    const flat = new Float32Array(w * h).fill(0.5);
    const shaded = flat.map((v, i) => v * (1 - 0.4 * (((i % w) - 7.5) ** 2 + (Math.floor(i / w) - 5.5) ** 2) / (7.5 ** 2 + 5.5 ** 2)));
    lensShadingCorrect(shaded, w, h, 0.4).forEach((v) => expect(v).toBeCloseTo(0.5, 5));
    const cast = new Float32Array(w * h).map((_, i) => [0.8, 0.4, 0.2][cfaColorIdx(i)]);
    const gains = grayWorldGains(cast, w, h, 'RGGB');
    expect(gains[0]).toBeCloseTo(0.5, 6);
    expect(gains[2]).toBeCloseTo(2, 6);
  });
  it('defect correction removes injected hot pixels', () => {
    const cap = simulateCapture(scene, w, h, { pattern: 'RGGB', bits: 12, blackLevel: 64, vignetting: 0, hotPixels: 3, noise: 0, illuminant: [1, 1, 1], exposure: 1, seed: 3 });
    const n = subtractBlack(cap.data, 64, cap.whiteLevel);
    const { corrected } = correctDefects(n, w, h, 0.2);
    expect(corrected).toBeGreaterThanOrEqual(1);
  });
  it('identity CCM and gamma modes', () => {
    const rgb = Float32Array.from([0.2, 0.4, 0.6]);
    expect(Array.from(applyCCM(rgb, [1, 0, 0, 0, 1, 0, 0, 0, 1]))).toEqual(Array.from(rgb));
    expect(applyGamma(Float32Array.from([0.5]), 'linear')[0]).toBe(0.5);
    expect(applyGamma(Float32Array.from([0.5]), 'srgb')[0]).toBeCloseTo(0.7354, 3);
  });
  function cfaColorIdx(i: number) {
    return [0, 1, 1, 2][((Math.floor(i / w) & 1) << 1) | (i % w & 1)];
  }
});

describe('playground pipeline', () => {
  it('runs a chain and reports Otsu threshold and blob count', () => {
    const img = makeSampleImage(160, 120, 0);
    const ops = [newOp('grayscale'), newOp('threshold'), newOp('contours')];
    const { img: out, infos } = runPipeline(img, ops, 'bt601');
    expect(out.width).toBe(160);
    expect(infos[1].threshold).toBeGreaterThan(0);
    expect(infos[2].blobs!.length).toBeGreaterThan(0);
  });
  it('resize keeps aspect, crop shrinks', () => {
    const img = makeSampleImage(160, 120, 0);
    const r = runPipeline(img, [{ ...newOp('resize'), kind: 'resize', method: 'nearest', width: 80, height: 1, keepAspect: true }], 'bt601');
    expect([r.img.width, r.img.height]).toEqual([80, 60]);
    const c = runPipeline(img, [{ id: 'c', kind: 'crop', x: 10, y: 10, w: 20, h: 30 }], 'bt709');
    expect([c.img.width, c.img.height]).toEqual([20, 30]);
  });
});
