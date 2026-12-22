import { useState } from 'react';
import clsx from 'clsx';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { Badge, Button, Card, Slider, Stat, TeX } from '@/components/ui';
import type { SimulationProps } from '../types';
import { burstActive, type PipelineConfig } from '@/lib/sim/pipeline';
import { analyse, measured } from '@/lib/sim/pipelineAnalysis';
import { fmt } from '@/lib/sim/common';
import { formatDuration } from '@/lib/units';
import { prefersReducedMotion, useAnimationLoop } from '@/lib/sim/motion';
import Controls, { PRESETS } from './Controls';
import Diagram from './Diagram';
import HistoryChart from './HistoryChart';
import { useRunner } from './useRunner';

const DEFAULT: PipelineConfig = {
  cameras: 2,
  frameMB: 5,
  fps: 30,
  camBuffer: 8,
  linkMBps: 400,
  backpressure: true,
  hostPool: 16,
  procFps: 80,
  storage: false,
  diskMBps: 500,
  burst: { enabled: false, factor: 3, onS: 0.3, periodS: 2 },
  ...PRESETS[1].cfg,
};

export default function BandwidthPipeline({ embedded }: SimulationProps) {
  const [cfg, setCfg] = useState<PipelineConfig>(DEFAULT);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [speed, setSpeed] = useState(0.5);
  const { state: s, hist, run, reset, rates } = useRunner(cfg);
  useAnimationLoop(playing, (dt) => run(dt * speed));

  const set = (p: Partial<PipelineConfig>) => setCfg((c) => ({ ...c, ...p }));
  const a = analyse(cfg);
  const m = measured(s, cfg);
  const util = [
    { id: 'link' as const, v: m.linkUtil },
    { id: 'processing' as const, v: m.procUtil },
    ...(cfg.storage ? [{ id: 'storage' as const, v: m.diskUtil }] : []),
  ];
  const busiest = util.reduce((x, y) => (y.v > x.v ? y : x));
  const simBottleneck = s.t > 0.2 && busiest.v > 0.95 ? busiest.id : null;
  const dropPct = s.generated ? (100 * (s.dropCam + s.dropHost)) / s.generated : 0;

  return (
    <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[300px_minmax(0,1fr)]')}>
      <Card title="Configuration">
        <Controls cfg={cfg} set={set} embedded={embedded} />
      </Card>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => setPlaying(!playing)}>
            {playing ? <Pause size={15} /> : <Play size={15} />} {playing ? 'Pause' : 'Run'}
          </Button>
          <Button onClick={() => run(0.01)} disabled={playing}>
            <StepForward size={15} /> Step 10 ms
          </Button>
          <Button onClick={reset}>
            <RotateCcw size={15} /> Reset
          </Button>
          <div className="min-w-[180px] flex-1">
            <Slider label="Simulation speed" value={speed} onChange={setSpeed} min={0.05} max={3} step={0.05} unit="× real time" />
          </div>
          <span className="font-mono text-xs text-muted">
            t = {fmt(s.t, 4)} s {burstActive(cfg, s.t) && <Badge tone="warn">burst</Badge>}
          </span>
        </div>
        <Diagram s={s} cfg={cfg} rates={rates} bottleneck={a.sustainable ? simBottleneck : a.bottleneck?.id ?? null} />
        <div className="flex flex-wrap gap-2">
          {a.sustainable ? (
            <Badge tone="ok">Average demand {fmt(a.demandMBps, 4)} MB/s fits every stage</Badge>
          ) : (
            <Badge tone="bad">
              Bottleneck: {a.bottleneck?.label} ({fmt(a.bottleneck?.capacityMBps ?? 0, 4)} MB/s &lt; demand {fmt(a.demandMBps, 4)} MB/s) → ≈ {fmt(a.lossFps, 3)} frames/s lost
            </Badge>
          )}
          {cfg.burst.enabled && <Badge tone="warn">Peak demand during bursts {fmt(a.peakMBps, 4)} MB/s</Badge>}
          {s.dropCam > 0 && <Badge tone="bad">Camera buffer overflow</Badge>}
          {s.dropHost > 0 && <Badge tone="bad">Host pool overflow (no flow control)</Badge>}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Generated" value={s.generated} unit="frames" />
          <Stat label="Dropped" value={s.dropCam + s.dropHost} unit="frames" tone={s.dropCam + s.dropHost ? 'bad' : 'ok'} hint={`${fmt(dropPct, 3)} % · cam ${s.dropCam} · host ${s.dropHost}`} />
          <Stat label="Processed" value={s.processed} unit="frames" hint={`${fmt(m.processedFps, 4)} fps average`} />
          <Stat label="Latency avg / max" value={`${Number.isFinite(m.avgLatency) ? formatDuration(m.avgLatency) : '—'} / ${s.latCount ? formatDuration(m.maxLatency) : '—'}`} />
          <Stat label="Link utilisation" value={fmt(m.linkUtil * 100, 3)} unit="%" tone={m.linkUtil > 0.95 ? 'bad' : undefined} />
          <Stat label="CPU utilisation" value={fmt(m.procUtil * 100, 3)} unit="%" tone={m.procUtil > 0.95 ? 'bad' : undefined} />
          <Stat label="Disk utilisation" value={cfg.storage ? fmt(m.diskUtil * 100, 3) : '—'} unit={cfg.storage ? '%' : ''} tone={m.diskUtil > 0.95 ? 'bad' : undefined} />
          <Stat label="Demand (avg)" value={fmt(a.demandMBps, 4)} unit="MB/s" />
        </div>
        <Card title="Buffer levels (last 5 s of simulated time)">
          <HistoryChart hist={hist} />
        </Card>
        <Card title="Steady-state check">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  <th className="py-1.5">Stage</th>
                  <th>Capacity</th>
                  <th>Offered load ρ</th>
                  <th>Measured utilisation</th>
                </tr>
              </thead>
              <tbody className="font-mono text-ink">
                {a.stages.map((st) => (
                  <tr key={st.id} className="border-b border-line/60">
                    <td className="py-1 font-sans">{st.label}</td>
                    <td>{fmt(st.capacityMBps, 4)} MB/s</td>
                    <td className={st.load > 1 ? 'text-bad' : st.load > 0.8 ? 'text-warn' : 'text-ok'}>{fmt(st.load * 100, 3)} %</td>
                    <td>{fmt((util.find((u) => u.id === st.id)?.v ?? 0) * 100, 3)} %</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 grid gap-1 text-sm text-ink sm:grid-cols-2">
            <TeX block>{String.raw`D = N_{cam}\cdot S_{frame}\cdot f_{fps},\qquad \rho_i=\frac{D}{C_i}`}</TeX>
            <TeX block>{String.raw`t_{fill}\approx\frac{B_{frames}}{f_{in}-f_{out}},\qquad \text{loss}=\frac{D-\min_i C_i}{S_{frame}}`}</TeX>
          </div>
          <p className="mt-1 text-xs text-muted">
            Any stage with ρ &gt; 1 must eventually overflow a buffer; buffers only buy time (t_fill) to ride out bursts. With flow control the overflow moves upstream to
            the camera; without it frames are lost at the host.
          </p>
        </Card>
      </div>
    </div>
  );
}
