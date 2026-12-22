import { assertNonNegative, assertPositive } from './validate';

/** Frame period in seconds for a frame rate in frames/s. */
export function fpsToInterval(fps: number): number {
  assertPositive('frame rate', fps);
  return 1 / fps;
}

/** Frame rate in frames/s for a frame period in seconds. */
export function intervalToFps(intervalS: number): number {
  assertPositive('frame interval', intervalS);
  return 1 / intervalS;
}

export interface MaxFpsInput {
  /** Exposure time, s. */
  exposureS: number;
  /** Sensor readout time per frame, s. */
  readoutS: number;
  /** true = exposure of frame n+1 overlaps readout of frame n (global-shutter "overlapped" mode). */
  overlapped: boolean;
  /** Bytes transmitted per frame (0 / undefined = ignore link limit). */
  frameBytes?: number;
  /** Usable link throughput in bytes/s (0 / undefined = ignore). */
  linkBytesPerS?: number;
  /** Camera's own max fps (datasheet), 0 / undefined = ignore. */
  sensorMaxFps?: number;
}

export interface MaxFpsResult {
  /** Minimum frame period from exposure/readout timing, s. */
  timingPeriodS: number;
  timingFps: number;
  /** Time to transmit one frame over the link, s (Infinity if unknown). */
  transmitS: number;
  linkFps: number;
  sensorFps: number;
  maxFps: number;
  limitedBy: 'exposure' | 'readout' | 'exposure + readout' | 'link' | 'sensor';
}

/**
 * Sensor timing model:
 *   non-overlapped: T = t_exp + t_read
 *   overlapped:     T = max(t_exp, t_read)
 * The achieved rate is the minimum of the timing limit, the link limit and the sensor's rated maximum.
 */
export function maxFrameRate(i: MaxFpsInput): MaxFpsResult {
  assertPositive('exposure time', i.exposureS);
  assertPositive('readout time', i.readoutS);
  const timingPeriodS = i.overlapped ? Math.max(i.exposureS, i.readoutS) : i.exposureS + i.readoutS;
  const timingFps = 1 / timingPeriodS;
  let transmitS = Infinity;
  let linkFps = Infinity;
  if (i.frameBytes && i.linkBytesPerS) {
    assertNonNegative('frame size', i.frameBytes);
    assertPositive('link throughput', i.linkBytesPerS);
    transmitS = i.frameBytes / i.linkBytesPerS;
    linkFps = 1 / transmitS;
  }
  const sensorFps = i.sensorMaxFps && i.sensorMaxFps > 0 ? i.sensorMaxFps : Infinity;
  const maxFps = Math.min(timingFps, linkFps, sensorFps);
  let limitedBy: MaxFpsResult['limitedBy'];
  if (maxFps === linkFps && linkFps < timingFps) limitedBy = 'link';
  else if (maxFps === sensorFps && sensorFps < timingFps) limitedBy = 'sensor';
  else if (!i.overlapped) limitedBy = 'exposure + readout';
  else limitedBy = i.exposureS >= i.readoutS ? 'exposure' : 'readout';
  return { timingPeriodS, timingFps, transmitS, linkFps, sensorFps, maxFps, limitedBy };
}
