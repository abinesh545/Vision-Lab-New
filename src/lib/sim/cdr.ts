/**
 * Educational clock-and-data-recovery (CDR) model.
 *
 * The transmitter sends one level per unit interval (UI). The receiver has its
 * own clock running `os` samples per *nominal* UI; the transmitter clock is off
 * by `freqOffset` (e.g. 0.02 = 2 %) and edges carry Gaussian jitter. A simple
 * digital PLL samples each bit at its estimated centre and, on every observed
 * transition, nudges its phase toward the edge by `gain` × phase error.
 * Long runs without transitions let the phase drift — which is exactly why USB
 * uses bit stuffing (and 8b/10b bounds run length).
 */
import { gaussian, mulberry32 } from './common';

export interface CdrOptions {
  /** Receiver samples per nominal UI. */
  os: number;
  /** Relative TX clock error (positive = TX slower, longer UI). */
  freqOffset: number;
  /** RMS edge jitter in UI. */
  jitterUi: number;
  /** Phase-correction gain 0…1 (0 = free-running, no recovery). */
  gain: number;
  seed?: number;
  /** Idle UIs before the first level (line in idle state). */
  leadIn?: number;
}

export interface CdrResult<T> {
  /** Received (oversampled) line value per RX sample. */
  samples: T[];
  /** Actual TX edge (bit boundary) times in RX samples; edges[i] is the start of level i. */
  edges: number[];
  /** Sampling instants chosen by the DPLL (RX samples). */
  sampleTimes: number[];
  /** Phase correction applied at each sampling instant (samples). */
  corrections: number[];
  /** Recovered levels, one per sampling instant. */
  recovered: T[];
  /** TX UI length in RX samples. */
  ui: number;
}

export function recoverClock<T>(levels: T[], idle: T, o: CdrOptions): CdrResult<T> {
  const rng = mulberry32(o.seed ?? 1);
  const ui = o.os * (1 + o.freqOffset);
  const lead = o.leadIn ?? 2;
  const n = levels.length;
  const edges: number[] = [];
  for (let i = 0; i <= n; i++) {
    const j = i === 0 || i === n ? 0 : Math.max(-0.45, Math.min(0.45, o.jitterUi * gaussian(rng)));
    edges.push((lead + i + j) * ui);
  }
  const total = Math.ceil(edges[n] + ui);
  const samples: T[] = [];
  let bit = -1;
  for (let k = 0; k < total; k++) {
    const t = k + 0.5;
    while (bit < n && t >= edges[bit + 1]) bit++;
    samples.push(bit < 0 || bit >= n ? idle : levels[bit]);
  }
  const sampleTimes: number[] = [];
  const corrections: number[] = [];
  const recovered: T[] = [];
  // Lock: first transition away from idle starts the first UI.
  let k0 = samples.findIndex((s) => s !== idle);
  if (k0 < 0) k0 = Math.round(lead * ui); // all-idle frame: no edge to lock on; free-run from the nominal start
  let next = k0 + o.os / 2;
  let pending = 0;
  for (let k = k0 + 1; k < total && recovered.length < n; k++) {
    if (samples[k] !== samples[k - 1]) {
      // Edge observed between k−1 and k; expected boundary is half a UI before the next sample.
      const err = Math.max(-o.os / 2, Math.min(o.os / 2, k - (next - o.os / 2)));
      next += o.gain * err;
      pending += o.gain * err;
    }
    if (k >= next) {
      const at = Math.min(total - 1, Math.round(next));
      sampleTimes.push(next);
      corrections.push(pending);
      recovered.push(samples[at]);
      pending = 0;
      next += o.os;
    }
  }
  return { samples, edges, sampleTimes, corrections, recovered, ui };
}
