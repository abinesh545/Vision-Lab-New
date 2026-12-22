import { describe, expect, it } from 'vitest';
import { initPipeline, simulate, stepPipeline, type PipelineConfig } from './pipeline';
import { analyse, measured } from './pipelineAnalysis';

const base: PipelineConfig = {
  cameras: 1,
  frameMB: 10,
  fps: 100,
  camBuffer: 10,
  linkMBps: 500,
  backpressure: true,
  hostPool: 100,
  procFps: 1000,
  storage: false,
  diskMBps: 1000,
  burst: { enabled: false, factor: 3, onS: 0.2, periodS: 1 },
};

describe('pipeline queue simulation', () => {
  it('link slower than generation: camera buffer fills, then drops at (demand − capacity)', () => {
    const s1 = simulate(initPipeline(base), base, 1);
    expect(s1.camQ[0].length).toBeGreaterThanOrEqual(9); // buffer full (one slot may just have been freed)
    const s2 = simulate(s1, base, 1);
    expect(s2.dropCam - s1.dropCam).toBeGreaterThanOrEqual(49);
    expect(s2.dropCam - s1.dropCam).toBeLessThanOrEqual(51);
    expect(s2.delivered - s1.delivered).toBeGreaterThanOrEqual(49);
    expect(s2.delivered - s1.delivered).toBeLessThanOrEqual(51);
    // buffer fills after 10 / (100 − 50) = 0.2 s → ~0.8 s of 50 drops/s in the first second
    expect(s1.dropCam).toBeGreaterThanOrEqual(37);
    expect(s1.dropCam).toBeLessThanOrEqual(43);
    expect(analyse(base).bottleneck?.id).toBe('link');
    expect(analyse(base).lossFps).toBeCloseTo(50, 9);
  });
  it('two cameras share the link fairly', () => {
    const cfg = { ...base, cameras: 2, fps: 50 };
    const s = simulate(initPipeline(cfg), cfg, 4);
    const [a, b] = s.deliveredPerCam;
    expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
    expect(a / 4).toBeGreaterThan(24);
    expect(a / 4).toBeLessThan(26.5);
    expect(measured(s, cfg).linkUtil).toBeGreaterThan(0.97);
  });
  it('sufficient capacity: no drops, latency = transfer + processing time', () => {
    const cfg = { ...base, linkMBps: 2000, fps: 50 };
    const s = simulate(initPipeline(cfg), cfg, 2);
    expect(s.dropCam + s.dropHost).toBe(0);
    expect(s.processed).toBeGreaterThanOrEqual(99);
    const m = measured(s, cfg);
    expect(m.avgLatency).toBeGreaterThan(0.0049); // 10 MB / 2000 MB/s = 5 ms
    expect(m.avgLatency).toBeLessThan(0.0085); // + 1 ms processing + step granularity
    expect(analyse(cfg).sustainable).toBe(true);
  });
  it('slow processing with backpressure: host pool fills, drops happen at the camera', () => {
    const cfg = { ...base, linkMBps: 5000, procFps: 20, hostPool: 8, fps: 50 };
    const s = simulate(initPipeline(cfg), cfg, 3);
    expect(s.hostUsed).toBe(8);
    expect(s.dropHost).toBe(0);
    expect(s.dropCam).toBeGreaterThan(60);
    expect(analyse(cfg).bottleneck?.id).toBe('processing');
  });
  it('slow processing without backpressure: drops happen at the host', () => {
    const cfg = { ...base, linkMBps: 5000, procFps: 20, hostPool: 8, fps: 50, backpressure: false };
    const s = simulate(initPipeline(cfg), cfg, 3);
    expect(s.dropCam).toBe(0);
    expect(s.dropHost).toBeGreaterThan(60);
    expect(s.hostUsed).toBeLessThanOrEqual(8);
  });
  it('storage bottleneck holds host buffers until written', () => {
    const cfg = { ...base, linkMBps: 5000, fps: 50, storage: true, diskMBps: 200, hostPool: 20 };
    const s = simulate(initPipeline(cfg), cfg, 3);
    expect(analyse(cfg).bottleneck?.id).toBe('storage');
    expect(s.stored / 3).toBeLessThanOrEqual(20.5);
    expect(s.stored / 3).toBeGreaterThan(18);
    expect(s.dropCam).toBeGreaterThan(0);
  });
  it('bursts raise the average demand and can overflow a buffer that copes on average', () => {
    const cfg = { ...base, fps: 40, burst: { enabled: true, factor: 3, onS: 0.5, periodS: 2 } };
    expect(analyse(cfg).demandMBps).toBeCloseTo(40 * 10 * 1.5, 9);
    const s = simulate(initPipeline(cfg), cfg, 4);
    expect(s.dropCam).toBeGreaterThan(0);
  });
  it('edge cases: zero cameras, zero fps, zero link', () => {
    const z = simulate(initPipeline({ ...base, cameras: 0 }), { ...base, cameras: 0 }, 1);
    expect(z.generated).toBe(0);
    const f0 = simulate(initPipeline({ ...base, fps: 0 }), { ...base, fps: 0 }, 1);
    expect(f0.generated).toBe(1); // only the frame at t = 0
    const l0 = simulate(initPipeline({ ...base, linkMBps: 0 }), { ...base, linkMBps: 0 }, 1);
    expect(l0.delivered).toBe(0);
    expect(l0.camQ[0].length).toBe(10);
    expect(analyse({ ...base, linkMBps: 0 }).stages[0].load).toBe(Infinity);
  });
  it('stepPipeline is pure and deterministic', () => {
    const s0 = initPipeline(base);
    const a = stepPipeline(s0, base, 0.001);
    const b = stepPipeline(s0, base, 0.001);
    expect(a).toEqual(b);
    expect(s0.t).toBe(0);
    expect(s0.camQ[0]).toHaveLength(0);
  });
});
