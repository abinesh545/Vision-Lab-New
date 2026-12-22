import { useCallback, useEffect, useReducer, useRef } from 'react';
import { advance, initPipeline, type PipelineConfig, type PipelineState } from '@/lib/sim/pipeline';
import type { HistPoint } from './HistoryChart';
import type { Rates } from './Diagram';

export const DT = 1e-3; // simulation step (s)
const HIST_DT = 0.01; // history sampling (s)
const HIST_SPAN = 5; // seconds of history kept

interface Snap extends HistPoint {
  generated: number;
  dropCam: number;
  dropHost: number;
  linkBytes: number;
  processed: number;
  diskBytes: number;
}

function snap(s: PipelineState, cfg: PipelineConfig): Snap {
  const cap = Math.max(1, Math.floor(cfg.camBuffer));
  const camFill = s.camQ.length ? s.camQ.reduce((a, q) => a + q.length, 0) / (s.camQ.length * cap) : 0;
  return {
    t: s.t,
    camFill,
    hostFill: cfg.hostPool > 0 ? s.hostUsed / Math.floor(cfg.hostPool) : 0,
    drops: s.dropCam + s.dropHost,
    generated: s.generated,
    dropCam: s.dropCam,
    dropHost: s.dropHost,
    linkBytes: s.linkBytes,
    processed: s.processed,
    diskBytes: s.diskBytes,
  };
}

/** Owns the mutable simulation state; re-renders after each advance. */
export function useRunner(cfg: PipelineConfig) {
  const state = useRef<PipelineState>(initPipeline(cfg));
  const hist = useRef<Snap[]>([]);
  const nextSample = useRef(0);
  const [, force] = useReducer((x: number) => x + 1, 0);
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  const reset = useCallback(() => {
    state.current = initPipeline(cfgRef.current);
    hist.current = [snap(state.current, cfgRef.current)];
    nextSample.current = HIST_DT;
    force();
  }, []);

  // The number of cameras sizes the state arrays, so changing it restarts the run.
  useEffect(() => {
    reset();
  }, [cfg.cameras, reset]);

  const run = useCallback((seconds: number) => {
    const s = state.current;
    const c = cfgRef.current;
    const steps = Math.min(20000, Math.round(seconds / DT));
    for (let i = 0; i < steps; i++) {
      advance(s, c, DT);
      if (s.t >= nextSample.current - 1e-12) {
        hist.current.push(snap(s, c));
        nextSample.current += HIST_DT;
      }
    }
    const cut = s.t - HIST_SPAN;
    let k = 0;
    while (k < hist.current.length - 2 && hist.current[k].t < cut) k++;
    if (k) hist.current.splice(0, k);
    force();
  }, []);

  /** Rates over (up to) the last second of simulated time. */
  const rates = (): Rates => {
    const h = hist.current;
    const last = h[h.length - 1];
    if (!last) return { genFps: 0, linkMBps: 0, procFps: 0, diskMBps: 0, dropCamFps: 0, dropHostFps: 0 };
    let i = h.length - 1;
    while (i > 0 && last.t - h[i - 1].t <= 1 + 1e-9) i--;
    const a = h[i];
    const dt = last.t - a.t;
    if (dt <= 0) return { genFps: 0, linkMBps: 0, procFps: 0, diskMBps: 0, dropCamFps: 0, dropHostFps: 0 };
    return {
      genFps: (last.generated - a.generated) / dt,
      linkMBps: (last.linkBytes - a.linkBytes) / dt / 1e6,
      procFps: (last.processed - a.processed) / dt,
      diskMBps: (last.diskBytes - a.diskBytes) / dt / 1e6,
      dropCamFps: (last.dropCam - a.dropCam) / dt,
      dropHostFps: (last.dropHost - a.dropHost) / dt,
    };
  };

  return { state: state.current, hist: hist.current, run, reset, rates: rates() };
}
