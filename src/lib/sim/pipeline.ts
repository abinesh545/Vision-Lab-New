/**
 * Discrete-time queue model of an image-acquisition pipeline:
 * camera(s) → on-camera frame buffer → shared link → host buffer pool (RAM)
 * → processing → (optional) storage. Units: MB = 10⁶ bytes, s.
 */

export interface PipelineConfig {
  cameras: number;
  frameMB: number;
  /** Frames per second per camera. */
  fps: number;
  /** On-camera buffer capacity (frames, ≥ 1; includes the frame being sent). */
  camBuffer: number;
  /** Shared link throughput (MB/s). */
  linkMBps: number;
  /** true: transfer only starts when a host buffer is free (USB3/CXP-like flow control); false: host drops (GigE-like). */
  backpressure: boolean;
  /** Host buffer pool (frames) — a frame holds a buffer until processed (and stored). */
  hostPool: number;
  /** Processing throughput (frames/s). */
  procFps: number;
  storage: boolean;
  diskMBps: number;
  burst: { enabled: boolean; factor: number; onS: number; periodS: number };
}

export interface Frame {
  cam: number;
  born: number;
  /** Remaining work in the current stage (bytes for link/disk, fraction of a frame for processing). */
  left: number;
  sending: boolean;
}

export interface PipelineState {
  t: number;
  genPhase: number[];
  camQ: Frame[][];
  procQ: Frame[];
  procCur: Frame | null;
  diskQ: Frame[];
  diskCur: Frame | null;
  hostUsed: number;
  generated: number;
  dropCam: number;
  dropHost: number;
  delivered: number;
  deliveredPerCam: number[];
  processed: number;
  stored: number;
  linkBytes: number;
  procBusy: number;
  diskBytes: number;
  latSum: number;
  latCount: number;
  latMax: number;
}

export function initPipeline(cfg: PipelineConfig): PipelineState {
  const n = Math.max(0, Math.floor(cfg.cameras));
  return {
    t: 0,
    genPhase: Array.from({ length: n }, () => 1),
    camQ: Array.from({ length: n }, () => []),
    procQ: [],
    procCur: null,
    diskQ: [],
    diskCur: null,
    hostUsed: 0,
    generated: 0,
    dropCam: 0,
    dropHost: 0,
    delivered: 0,
    deliveredPerCam: Array(n).fill(0),
    processed: 0,
    stored: 0,
    linkBytes: 0,
    procBusy: 0,
    diskBytes: 0,
    latSum: 0,
    latCount: 0,
    latMax: 0,
  };
}

export const burstActive = (cfg: PipelineConfig, t: number) =>
  cfg.burst.enabled && cfg.burst.periodS > 0 && t % cfg.burst.periodS < cfg.burst.onS;

const EPS = 1e-9;

function finish(s: PipelineState, f: Frame, dt: number) {
  s.hostUsed--;
  const lat = s.t + dt - f.born; // completion at the end of this step
  s.latSum += lat;
  s.latCount++;
  if (lat > s.latMax) s.latMax = lat;
}

/** Advance the state in place by one time step dt (s). */
export function advance(s: PipelineState, cfg: PipelineConfig, dt: number): void {
  const bytes = cfg.frameMB * 1e6;
  const capCam = Math.max(1, Math.floor(cfg.camBuffer));
  const pool = Math.max(0, Math.floor(cfg.hostPool));
  // 1. Generation
  const rate = Math.max(0, cfg.fps) * (burstActive(cfg, s.t) ? Math.max(0, cfg.burst.factor) : 1);
  for (let c = 0; c < s.camQ.length; c++) {
    s.genPhase[c] += rate * dt;
    while (s.genPhase[c] >= 1 - EPS) {
      s.genPhase[c] -= 1;
      s.generated++;
      if (s.camQ[c].length < capCam) s.camQ[c].push({ cam: c, born: s.t, left: bytes, sending: false });
      else s.dropCam++;
    }
  }
  // 2. Shared link: equal share among cameras that can send, leftovers redistributed.
  let budget = Math.max(0, cfg.linkMBps) * 1e6 * dt;
  for (let iter = 0; iter < 1000 && budget > EPS; iter++) {
    const active = s.camQ.filter((q) => q.length > 0 && (q[0].sending || !cfg.backpressure || s.hostUsed < pool));
    if (active.length === 0) break;
    const share = budget / active.length;
    let used = 0;
    for (const q of active) {
      const head = q[0];
      if (!head.sending) {
        if (cfg.backpressure) {
          if (s.hostUsed >= pool) continue;
          s.hostUsed++;
        }
        head.sending = true;
      }
      const give = Math.min(share, head.left);
      head.left -= give;
      used += give;
      if (head.left <= EPS) {
        q.shift();
        s.delivered++;
        s.deliveredPerCam[head.cam]++;
        if (!cfg.backpressure) {
          if (s.hostUsed >= pool) {
            s.dropHost++;
            continue;
          }
          s.hostUsed++;
        }
        head.left = 1;
        s.procQ.push(head);
      }
    }
    s.linkBytes += used;
    budget -= used;
    if (used <= EPS) break;
  }
  // 3. Processing (single server, procFps frames/s)
  let pb = Math.max(0, cfg.procFps) * dt;
  while (pb > EPS && (s.procCur || s.procQ.length)) {
    const f = (s.procCur ??= s.procQ.shift()!);
    const give = Math.min(pb, f.left);
    f.left -= give;
    pb -= give;
    s.procBusy += give / cfg.procFps;
    if (f.left <= EPS) {
      s.procCur = null;
      s.processed++;
      if (cfg.storage) {
        f.left = bytes;
        s.diskQ.push(f);
      } else finish(s, f, dt);
    }
  }
  // 4. Storage
  if (cfg.storage) {
    let db = Math.max(0, cfg.diskMBps) * 1e6 * dt;
    while (db > EPS && (s.diskCur || s.diskQ.length)) {
      const f = (s.diskCur ??= s.diskQ.shift()!);
      const give = Math.min(db, f.left);
      f.left -= give;
      db -= give;
      s.diskBytes += give;
      if (f.left <= EPS) {
        s.diskCur = null;
        s.stored++;
        finish(s, f, dt);
      }
    }
  }
  s.t += dt;
}

export function cloneState(s: PipelineState): PipelineState {
  const cf = (f: Frame | null) => (f ? { ...f } : null);
  return {
    ...s,
    genPhase: [...s.genPhase],
    camQ: s.camQ.map((q) => q.map((f) => ({ ...f }))),
    procQ: s.procQ.map((f) => ({ ...f })),
    procCur: cf(s.procCur),
    diskQ: s.diskQ.map((f) => ({ ...f })),
    diskCur: cf(s.diskCur),
    deliveredPerCam: [...s.deliveredPerCam],
  };
}

/** Pure single step: returns a new state. */
export function stepPipeline(s: PipelineState, cfg: PipelineConfig, dt: number): PipelineState {
  const n = cloneState(s);
  advance(n, cfg, dt);
  return n;
}

/** Pure multi-step simulation over `duration` seconds. */
export function simulate(s: PipelineState, cfg: PipelineConfig, duration: number, dt = 1e-3): PipelineState {
  const n = cloneState(s);
  const steps = Math.round(duration / dt);
  for (let i = 0; i < steps; i++) advance(n, cfg, dt);
  return n;
}
