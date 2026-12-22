import { assertFinite, assertNonNegative, assertPositive, assertPositiveInt } from './validate';
import { getPixelFormat } from '@/lib/pixelFormats';

/** Stored bits per pixel for a catalogue format or a custom value. */
export function bitsPerPixelOf(formatId: string, customBpp?: number): number {
  const bpp = formatId === 'custom' ? customBpp ?? NaN : getPixelFormat(formatId).bitsPerPixel;
  assertPositive('bits per pixel', bpp);
  return bpp;
}

/** Uncompressed frame payload in bytes (continuous bit stream, no stride padding). */
export function frameBytes(pixels: number, bitsPerPixel: number): number {
  assertPositive('pixel count', pixels);
  assertPositive('bits per pixel', bitsPerPixel);
  return (pixels * bitsPerPixel) / 8;
}

export type CompressionSpec =
  | { kind: 'none' }
  | { kind: 'ratio'; ratio: number }
  | { kind: 'size'; frameBytes: number };

export interface CameraBandwidthInput {
  pixels: number;
  bitsPerPixel: number;
  fps: number;
  compression?: CompressionSpec;
  /** Extra protocol overhead on top of payload, percent (≥ 0). */
  overheadPct?: number;
  /** Safety margin, percent (≥ 0). */
  marginPct?: number;
}

export interface CameraBandwidthResult {
  rawFrameBytes: number;
  /** Bytes per frame actually transmitted (after compression). */
  frameBytes: number;
  compressionRatio: number;
  /** Payload data rate, bytes/s. */
  payloadBytesPerS: number;
  payloadBitsPerS: number;
  /** Payload incl. protocol overhead, bit/s. */
  withOverheadBitsPerS: number;
  /** Incl. overhead and safety margin, bit/s. */
  requiredBitsPerS: number;
}

export function cameraBandwidth(i: CameraBandwidthInput): CameraBandwidthResult {
  assertPositive('fps', i.fps);
  const raw = frameBytes(i.pixels, i.bitsPerPixel);
  const c = i.compression ?? { kind: 'none' };
  let fb = raw;
  if (c.kind === 'ratio') {
    assertPositive('compression ratio', c.ratio);
    fb = raw / c.ratio;
  } else if (c.kind === 'size') {
    assertPositive('compressed frame size', c.frameBytes);
    fb = c.frameBytes;
  }
  const oh = (i.overheadPct ?? 0) / 100;
  const m = (i.marginPct ?? 0) / 100;
  assertNonNegative('overhead', oh);
  assertNonNegative('margin', m);
  const payloadBytesPerS = fb * i.fps;
  const payloadBitsPerS = payloadBytesPerS * 8;
  const withOverheadBitsPerS = payloadBitsPerS * (1 + oh);
  return {
    rawFrameBytes: raw,
    frameBytes: fb,
    compressionRatio: raw / fb,
    payloadBytesPerS,
    payloadBitsPerS,
    withOverheadBitsPerS,
    requiredBitsPerS: withOverheadBitsPerS * (1 + m),
  };
}

/** Max frame rate a link can carry: usable / (bits per frame × (1+overhead)). */
export function maxFpsOnLink(usableBitsPerS: number, frameBytesValue: number, overheadPct = 0): number {
  assertPositive('usable throughput', usableBitsPerS);
  assertPositive('frame size', frameBytesValue);
  assertNonNegative('overhead', overheadPct);
  return usableBitsPerS / (frameBytesValue * 8 * (1 + overheadPct / 100));
}

export interface MultiCameraInput {
  cameras: number;
  /** Bytes per frame on the link (per camera). */
  frameBytes: number;
  fps: number;
  overheadPct?: number;
  /** Usable link capacity, bit/s. */
  usableBitsPerS: number;
}

export interface MultiCameraResult {
  perCameraBitsPerS: number;
  aggregateBitsPerS: number;
  utilisation: number;
  headroomBitsPerS: number;
  /** Max fps per camera if all N run at the same rate. */
  maxFpsPerCamera: number;
  /** Max number of cameras at the requested fps. */
  maxCameras: number;
}

export function multiCameraBandwidth(i: MultiCameraInput): MultiCameraResult {
  assertPositiveInt('number of cameras', i.cameras);
  assertPositive('frame size', i.frameBytes);
  assertPositive('fps', i.fps);
  assertPositive('usable link capacity', i.usableBitsPerS);
  const oh = i.overheadPct ?? 0;
  assertNonNegative('overhead', oh);
  const perCameraBitsPerS = i.frameBytes * 8 * i.fps * (1 + oh / 100);
  const aggregateBitsPerS = perCameraBitsPerS * i.cameras;
  assertFinite('aggregate demand', aggregateBitsPerS);
  return {
    perCameraBitsPerS,
    aggregateBitsPerS,
    utilisation: aggregateBitsPerS / i.usableBitsPerS,
    headroomBitsPerS: i.usableBitsPerS - aggregateBitsPerS,
    maxFpsPerCamera: i.usableBitsPerS / (i.cameras * i.frameBytes * 8 * (1 + oh / 100)),
    maxCameras: Math.floor(i.usableBitsPerS / perCameraBitsPerS + 1e-9),
  };
}
