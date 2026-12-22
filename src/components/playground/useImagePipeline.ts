import { useEffect, useRef, useState } from 'react';
import { fromRGBA, toRGBA, type Luma } from '@/lib/image/color';
import { runPipeline, type Op, type OpInfo } from '@/lib/image/ops';
import type { ImageOpsRequest, ImageOpsResponse } from '@/workers/imageOps.worker';
import type { RGBAImage } from './canvasUtils';

export interface PipelineState {
  result: RGBAImage | null;
  infos: OpInfo[];
  busy: boolean;
  error: string | null;
  ms: number;
  usingWorker: boolean;
}

/**
 * Runs the op list on `source` in a Web Worker (debounced, latest job wins).
 * Falls back to the main thread if workers are unavailable.
 */
export function useImagePipeline(source: RGBAImage | null, ops: Op[], luma: Luma): PipelineState {
  const workerRef = useRef<Worker | null>(null);
  const jobRef = useRef(0);
  const [state, setState] = useState<PipelineState>({ result: null, infos: [], busy: false, error: null, ms: 0, usingWorker: false });

  useEffect(() => {
    try {
      const w = new Worker(new URL('../../workers/imageOps.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (ev: MessageEvent<ImageOpsResponse>) => {
        const r = ev.data;
        if (r.jobId !== jobRef.current) return; // stale result
        if (r.ok) setState({ result: { width: r.width, height: r.height, data: new Uint8ClampedArray(r.rgba) }, infos: r.infos, busy: false, error: null, ms: r.ms, usingWorker: true });
        else setState((s) => ({ ...s, busy: false, error: r.error }));
      };
      w.onerror = (e) => setState((s) => ({ ...s, busy: false, error: e.message || 'Worker error' }));
      workerRef.current = w;
      setState((s) => ({ ...s, usingWorker: true }));
    } catch {
      workerRef.current = null;
    }
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!source) {
      setState((s) => ({ ...s, result: null, infos: [], busy: false }));
      return;
    }
    if (!ops.length) {
      jobRef.current++;
      setState((s) => ({ ...s, result: source, infos: [], busy: false, error: null, ms: 0 }));
      return;
    }
    const jobId = ++jobRef.current;
    setState((s) => ({ ...s, busy: true, error: null }));
    const timer = setTimeout(() => {
      const w = workerRef.current;
      if (w) {
        const copy = new Uint8ClampedArray(source.data);
        const req: ImageOpsRequest = { jobId, width: source.width, height: source.height, rgba: copy.buffer as ArrayBuffer, ops, luma };
        w.postMessage(req, [copy.buffer as ArrayBuffer]);
      } else {
        try {
          const t0 = performance.now();
          const { img, infos } = runPipeline(fromRGBA(source.data, source.width, source.height), ops, luma);
          if (jobId !== jobRef.current) return;
          setState({ result: { width: img.width, height: img.height, data: toRGBA(img) }, infos, busy: false, error: null, ms: performance.now() - t0, usingWorker: false });
        } catch (e) {
          setState((s) => ({ ...s, busy: false, error: String(e) }));
        }
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [source, ops, luma]);

  return state;
}
