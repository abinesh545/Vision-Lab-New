/// <reference lib="webworker" />
/**
 * Runs the playground pipeline off the main thread. Pixel buffers are
 * transferred (zero-copy) in both directions.
 */
import { fromRGBA, toRGBA, type Luma } from '@/lib/image/color';
import { runPipeline, type Op, type OpInfo } from '@/lib/image/ops';

export interface ImageOpsRequest {
  jobId: number;
  width: number;
  height: number;
  rgba: ArrayBuffer;
  ops: Op[];
  luma: Luma;
}

export type ImageOpsResponse =
  | { jobId: number; ok: true; width: number; height: number; rgba: ArrayBuffer; infos: OpInfo[]; ms: number }
  | { jobId: number; ok: false; error: string };

self.addEventListener('message', (ev: MessageEvent<ImageOpsRequest>) => {
  const { jobId, width, height, rgba, ops, luma } = ev.data;
  const t0 = performance.now();
  try {
    const src = fromRGBA(new Uint8ClampedArray(rgba), width, height);
    const { img, infos } = runPipeline(src, ops, luma, () => performance.now());
    const out = toRGBA(img);
    const res: ImageOpsResponse = { jobId, ok: true, width: img.width, height: img.height, rgba: out.buffer as ArrayBuffer, infos, ms: performance.now() - t0 };
    self.postMessage(res, { transfer: [out.buffer as ArrayBuffer] });
  } catch (e) {
    const res: ImageOpsResponse = { jobId, ok: false, error: e instanceof Error ? e.message : String(e) };
    self.postMessage(res);
  }
});
