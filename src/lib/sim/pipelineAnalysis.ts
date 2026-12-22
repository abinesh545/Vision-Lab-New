/** Steady-state (fluid) analysis of the pipeline, to compare with the queue simulation. */
import type { PipelineConfig, PipelineState } from './pipeline';

export type StageId = 'link' | 'processing' | 'storage';

export interface StageCapacity {
  id: StageId;
  label: string;
  /** Capacity in MB/s. */
  capacityMBps: number;
  /** Offered load / capacity (can exceed 1). */
  load: number;
}

export interface Analysis {
  /** Average generated data rate (MB/s), burst duty cycle included. */
  demandMBps: number;
  /** Peak generated data rate during a burst (MB/s). */
  peakMBps: number;
  stages: StageCapacity[];
  bottleneck: StageCapacity | null;
  /** True when every stage can sustain the average demand. */
  sustainable: boolean;
  /** Expected sustained throughput (MB/s) = min(demand, slowest capacity). */
  throughputMBps: number;
  /** Expected sustained loss (frames/s) in steady state. */
  lossFps: number;
}

export function burstDuty(cfg: PipelineConfig): number {
  if (!cfg.burst.enabled || !(cfg.burst.periodS > 0)) return 1;
  const on = Math.min(1, Math.max(0, cfg.burst.onS / cfg.burst.periodS));
  return 1 + (cfg.burst.factor - 1) * on;
}

export function analyse(cfg: PipelineConfig): Analysis {
  const perFrame = cfg.frameMB;
  const base = cfg.cameras * cfg.fps * perFrame;
  const demandMBps = base * burstDuty(cfg);
  const peakMBps = cfg.burst.enabled ? base * Math.max(1, cfg.burst.factor) : base;
  const stages: StageCapacity[] = [
    { id: 'link', label: 'Link', capacityMBps: cfg.linkMBps, load: 0 },
    { id: 'processing', label: 'Processing', capacityMBps: cfg.procFps * perFrame, load: 0 },
  ];
  if (cfg.storage) stages.push({ id: 'storage', label: 'Storage', capacityMBps: cfg.diskMBps, load: 0 });
  for (const s of stages) s.load = s.capacityMBps > 0 ? demandMBps / s.capacityMBps : demandMBps > 0 ? Infinity : 0;
  const slowest = stages.reduce((a, b) => (b.capacityMBps < a.capacityMBps ? b : a));
  const sustainable = demandMBps <= slowest.capacityMBps + 1e-9;
  const throughputMBps = Math.min(demandMBps, slowest.capacityMBps);
  return {
    demandMBps,
    peakMBps,
    stages,
    bottleneck: demandMBps > 0 ? slowest : null,
    sustainable,
    throughputMBps,
    lossFps: perFrame > 0 ? (demandMBps - throughputMBps) / perFrame : 0,
  };
}

export interface Measured {
  linkUtil: number;
  procUtil: number;
  diskUtil: number;
  deliveredFps: number;
  processedFps: number;
  storedFps: number;
  avgLatency: number;
  maxLatency: number;
}

/** Long-run averages measured from the simulation counters. */
export function measured(s: PipelineState, cfg: PipelineConfig): Measured {
  const t = s.t > 0 ? s.t : Infinity;
  return {
    linkUtil: cfg.linkMBps > 0 ? s.linkBytes / (cfg.linkMBps * 1e6 * t) : 0,
    procUtil: s.procBusy / t,
    diskUtil: cfg.storage && cfg.diskMBps > 0 ? s.diskBytes / (cfg.diskMBps * 1e6 * t) : 0,
    deliveredFps: s.delivered / t,
    processedFps: s.processed / t,
    storedFps: s.stored / t,
    avgLatency: s.latCount ? s.latSum / s.latCount : NaN,
    maxLatency: s.latMax,
  };
}
