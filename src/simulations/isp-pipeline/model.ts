import { demosaic, type CfaPattern, type DemosaicMethod } from '@/lib/image/demosaic';
import {
  applyCCM, applyGamma, applyWhiteBalance, cfaToRGBA, correctDefects, denoise, grayWorldGains, lensShadingCorrect,
  rgbFloatToRGBA, simulateCapture, srgbEncode, subtractBlack, unsharpMask, type GammaMode,
} from '@/lib/image/isp';
import { LUMA_WEIGHTS } from '@/lib/image/color';
import { psnrRGBA } from '@/lib/image/metrics';

export const DEFAULT_CCM = [1.6, -0.4, -0.2, -0.3, 1.5, -0.2, 0.0, -0.5, 1.5];

export function invert3(m: number[]): number[] {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-12) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  return [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map((v) => v / det);
}

/** Simulated sensor spectral crosstalk = inverse of the default CCM, so the default CCM restores the scene colours. */
const SENSOR_MIX = invert3(DEFAULT_CCM);

export const ILLUMINANTS: Record<string, { label: string; rgb: [number, number, number] }> = {
  daylight: { label: 'Daylight (D65-like)', rgb: [0.62, 1, 0.78] },
  tungsten: { label: 'Tungsten (warm)', rgb: [0.95, 1, 0.42] },
  led: { label: 'Cool LED', rgb: [0.5, 1, 0.95] },
};

export interface IspParams {
  pattern: CfaPattern;
  illuminant: keyof typeof ILLUMINANTS;
  noise: number;
  injectHot: boolean;
  injectVignette: boolean;
  black: boolean;
  dpc: boolean;
  lsc: boolean;
  lscK: number;
  wb: boolean;
  wbMode: 'auto' | 'manual';
  gainR: number;
  gainB: number;
  method: DemosaicMethod;
  ccm: boolean;
  ccmM: number[];
  gamma: GammaMode;
  gammaValue: number;
  nr: boolean;
  nrSigma: number;
  sharpen: boolean;
  sharpAmount: number;
  sharpSigma: number;
}

export const BITS = 12;
export const BLACK = 256;
export const VIGNETTE_K = 0.55;

export interface Stage {
  key: string;
  title: string;
  enabled: boolean | null;
  note: string;
  rgba: Uint8ClampedArray;
}

export interface IspResult {
  stages: Stage[];
  output: Uint8ClampedArray;
  gray: Uint8ClampedArray;
  ideal: Uint8ClampedArray;
  psnr: number;
  gains: [number, number, number];
  defectsFixed: number;
  hot: number;
}

export function runIsp(scene: Float32Array, w: number, h: number, p: IspParams): IspResult {
  const camScene = applyCCM(scene, SENSOR_MIX).map((v) => Math.max(0, v));
  const cap = simulateCapture(camScene, w, h, {
    pattern: p.pattern, bits: BITS, blackLevel: BLACK, vignetting: p.injectVignette ? VIGNETTE_K : 0,
    hotPixels: p.injectHot ? Math.round(w * h * 0.002) : 0, noise: p.noise, illuminant: ILLUMINANTS[p.illuminant].rgb, exposure: 0.95, seed: 11,
  });
  const white = cap.whiteLevel;
  const stages: Stage[] = [];
  const cfa = (d: ArrayLike<number>, max: number) => cfaToRGBA(d, w, h, p.pattern, max, true);
  stages.push({ key: 'raw', title: 'RAW Bayer (12-bit DN)', enabled: null, note: `black level ${BLACK} DN, white ${white} DN`, rgba: cfa(cap.data, white) });

  let r = subtractBlack(cap.data, p.black ? BLACK : 0, white);
  stages.push({ key: 'black', title: 'Black-level subtraction', enabled: p.black, note: p.black ? `(v − ${BLACK}) / (${white} − ${BLACK})` : 'skipped: blacks lifted by the pedestal', rgba: cfa(r, 1) });

  let fixed = 0;
  if (p.dpc) {
    const d = correctDefects(r, w, h, 0.25);
    r = d.data;
    fixed = d.corrected;
  }
  stages.push({ key: 'dpc', title: 'Defective-pixel correction', enabled: p.dpc, note: p.dpc ? `${fixed} photosites replaced by the same-colour median` : `${cap.hot.length} defects left in`, rgba: cfa(r, 1) });

  if (p.lsc) r = lensShadingCorrect(r, w, h, p.lscK);
  stages.push({ key: 'lsc', title: 'Lens-shading correction', enabled: p.lsc, note: p.lsc ? `gain 1/(1 − ${p.lscK.toFixed(2)}·r²)` : 'skipped', rgba: cfa(r, 1) });

  const gains: [number, number, number] = p.wbMode === 'auto' ? grayWorldGains(r, w, h, p.pattern) : [p.gainR, 1, p.gainB];
  if (p.wb) r = applyWhiteBalance(r, w, h, p.pattern, gains);
  stages.push({ key: 'wb', title: 'White balance', enabled: p.wb, note: p.wb ? `gains R ${gains[0].toFixed(2)} · G 1 · B ${gains[2].toFixed(2)}${p.wbMode === 'auto' ? ' (grey world)' : ''}` : 'skipped: colour cast remains', rgba: cfa(r, 1) });

  let rgb = demosaic(r, w, h, p.pattern, p.method);
  stages.push({ key: 'demosaic', title: 'Demosaic', enabled: null, note: p.method, rgba: rgbFloatToRGBA(rgb) });

  if (p.ccm) rgb = applyCCM(rgb, p.ccmM);
  stages.push({ key: 'ccm', title: 'Colour correction matrix', enabled: p.ccm, note: p.ccm ? 'camera RGB → linear sRGB' : 'skipped: desaturated colours', rgba: rgbFloatToRGBA(rgb) });

  rgb = applyGamma(rgb, p.gamma, p.gammaValue);
  stages.push({ key: 'gamma', title: 'Gamma / tone curve', enabled: p.gamma !== 'linear', note: p.gamma === 'srgb' ? 'sRGB OETF' : p.gamma === 'custom' ? `v^(1/${p.gammaValue})` : 'linear (no encoding)', rgba: rgbFloatToRGBA(rgb) });

  if (p.nr) rgb = denoise(rgb, w, h, p.nrSigma);
  stages.push({ key: 'nr', title: 'Noise reduction', enabled: p.nr, note: p.nr ? `Gaussian σ = ${p.nrSigma}` : 'skipped', rgba: rgbFloatToRGBA(rgb) });

  if (p.sharpen) rgb = unsharpMask(rgb, w, h, p.sharpSigma, p.sharpAmount);
  const output = rgbFloatToRGBA(rgb);
  stages.push({ key: 'sharpen', title: 'Sharpening (unsharp mask)', enabled: p.sharpen, note: p.sharpen ? `amount ${p.sharpAmount}, σ ${p.sharpSigma}` : 'skipped', rgba: output });

  const [wr, wg, wb] = LUMA_WEIGHTS.bt709;
  const gray = new Uint8ClampedArray(output.length);
  for (let i = 0; i < output.length; i += 4) {
    const g = Math.round(wr * output[i] + wg * output[i + 1] + wb * output[i + 2]);
    gray[i] = gray[i + 1] = gray[i + 2] = g;
    gray[i + 3] = 255;
  }
  const ideal = rgbFloatToRGBA(scene.map(srgbEncode));
  return { stages, output, gray, ideal, psnr: psnrRGBA(ideal, output), gains, defectsFixed: fixed, hot: cap.hot.length };
}
