import clsx from 'clsx';
import { Button, Slider, Toggle } from '@/components/ui';
import type { PipelineConfig } from '@/lib/sim/pipeline';

export const PRESETS: { name: string; cfg: Partial<PipelineConfig> }[] = [
  { name: 'Balanced', cfg: { cameras: 2, frameMB: 5, fps: 30, camBuffer: 8, linkMBps: 400, hostPool: 16, procFps: 80, storage: false, backpressure: true, burst: { enabled: false, factor: 3, onS: 0.3, periodS: 2 } } },
  { name: 'Link-limited (4 cams on 1 GigE)', cfg: { cameras: 4, frameMB: 2, fps: 20, camBuffer: 6, linkMBps: 115, hostPool: 32, procFps: 200, storage: false, backpressure: false, burst: { enabled: false, factor: 3, onS: 0.3, periodS: 2 } } },
  { name: 'CPU-limited', cfg: { cameras: 1, frameMB: 12, fps: 60, camBuffer: 10, linkMBps: 1000, hostPool: 10, procFps: 40, storage: false, backpressure: true, burst: { enabled: false, factor: 3, onS: 0.3, periodS: 2 } } },
  { name: 'Disk-limited recording', cfg: { cameras: 2, frameMB: 8, fps: 25, camBuffer: 8, linkMBps: 1000, hostPool: 40, procFps: 200, storage: true, diskMBps: 250, backpressure: true, burst: { enabled: false, factor: 3, onS: 0.3, periodS: 2 } } },
  { name: 'Burst absorbed by buffers', cfg: { cameras: 1, frameMB: 10, fps: 20, camBuffer: 20, linkMBps: 400, hostPool: 16, procFps: 60, storage: false, backpressure: true, burst: { enabled: true, factor: 4, onS: 0.4, periodS: 3 } } },
];

export default function Controls({ cfg, set, embedded }: { cfg: PipelineConfig; set: (p: Partial<PipelineConfig>) => void; embedded?: boolean }) {
  const b = cfg.burst;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <Button key={p.name} size="sm" onClick={() => set(p.cfg)}>
            {p.name}
          </Button>
        ))}
      </div>
      <div className={clsx('grid gap-3', embedded && 'sm:grid-cols-2 lg:grid-cols-3')}>
        <Slider label="Cameras" value={cfg.cameras} onChange={(v) => set({ cameras: v })} min={1} max={8} step={1} />
        <Slider label="Frame size" value={cfg.frameMB} onChange={(v) => set({ frameMB: v })} min={0.1} max={50} step={0.1} unit="MB" />
        <Slider label="Frame rate per camera" value={cfg.fps} onChange={(v) => set({ fps: v })} min={1} max={500} step={1} unit="fps" />
        <Slider label="Camera buffer" value={cfg.camBuffer} onChange={(v) => set({ camBuffer: v })} min={1} max={64} step={1} unit="frames" />
        <Slider label="Link throughput (shared)" value={cfg.linkMBps} onChange={(v) => set({ linkMBps: v })} min={10} max={4000} step={5} unit="MB/s" />
        <Toggle label="Flow control / back-pressure" checked={cfg.backpressure} onChange={(v) => set({ backpressure: v })} />
        <Slider label="Host buffer pool" value={cfg.hostPool} onChange={(v) => set({ hostPool: v })} min={1} max={200} step={1} unit="frames" />
        <Slider label="Processing throughput" value={cfg.procFps} onChange={(v) => set({ procFps: v })} min={1} max={1000} step={1} unit="fps" />
        <Toggle label="Record to storage" checked={cfg.storage} onChange={(v) => set({ storage: v })} />
        {cfg.storage && <Slider label="Disk write speed" value={cfg.diskMBps} onChange={(v) => set({ diskMBps: v })} min={10} max={7000} step={10} unit="MB/s" />}
        <Toggle label="Burst mode" checked={b.enabled} onChange={(v) => set({ burst: { ...b, enabled: v } })} />
        {b.enabled && (
          <>
            <Slider label="Burst rate factor" value={b.factor} onChange={(v) => set({ burst: { ...b, factor: v } })} min={1} max={10} step={0.5} unit="×" />
            <Slider label="Burst duration" value={b.onS} onChange={(v) => set({ burst: { ...b, onS: Math.min(v, b.periodS) } })} min={0.05} max={5} step={0.05} unit="s" />
            <Slider label="Burst period" value={b.periodS} onChange={(v) => set({ burst: { ...b, periodS: v, onS: Math.min(b.onS, v) } })} min={0.2} max={10} step={0.1} unit="s" />
          </>
        )}
      </div>
    </div>
  );
}
