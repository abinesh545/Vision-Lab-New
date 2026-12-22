import type { ReactNode } from 'react';
import clsx from 'clsx';
import { ArrowRight, ArrowDown } from 'lucide-react';
import type { PipelineConfig, PipelineState } from '@/lib/sim/pipeline';
import type { StageId } from '@/lib/sim/pipelineAnalysis';
import { fmt } from '@/lib/sim/common';

export interface Rates {
  genFps: number;
  linkMBps: number;
  procFps: number;
  diskMBps: number;
  dropCamFps: number;
  dropHostFps: number;
}

function Bar({ value, tone }: { value: number; tone?: 'bad' | 'warn' }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-panel-2" aria-hidden>
      <div
        className={clsx('h-full rounded-full transition-[width] duration-150', tone === 'bad' ? 'bg-bad' : tone === 'warn' ? 'bg-warn' : 'bg-accent')}
        style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
      />
    </div>
  );
}

function Box({ title, children, hot }: { title: string; children: ReactNode; hot?: boolean }) {
  return (
    <div className={clsx('flex min-w-0 flex-1 flex-col gap-1.5 rounded-md border bg-panel-2/40 p-2.5 text-xs', hot ? 'border-bad' : 'border-line')}>
      <div className="flex items-center justify-between gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</span>
        {hot && <span className="rounded bg-bad-soft px-1 text-[10px] font-semibold text-bad">bottleneck</span>}
      </div>
      {children}
    </div>
  );
}

const Arrow = () => (
  <div className="flex items-center justify-center text-muted" aria-hidden>
    <ArrowRight size={16} className="hidden md:block" />
    <ArrowDown size={16} className="md:hidden" />
  </div>
);

const fill = (v: number) => (v >= 0.999 ? 'bad' : v > 0.75 ? 'warn' : undefined);

export default function Diagram({ s, cfg, rates, bottleneck }: { s: PipelineState; cfg: PipelineConfig; rates: Rates; bottleneck: StageId | null }) {
  const cap = Math.max(1, Math.floor(cfg.camBuffer));
  const pool = Math.max(1, Math.floor(cfg.hostPool));
  const shownCams = s.camQ.slice(0, 8);
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-stretch">
      <Box title={`Camera${s.camQ.length > 1 ? `s ×${s.camQ.length}` : ''} + buffer`}>
        {shownCams.map((q, c) => (
          <div key={c} className="flex flex-col gap-0.5">
            <div className="flex justify-between font-mono text-[11px] text-ink">
              <span>cam {c + 1}</span>
              <span>{q.length}/{cap}</span>
            </div>
            <Bar value={q.length / cap} tone={fill(q.length / cap)} />
          </div>
        ))}
        {s.camQ.length > shownCams.length && <span className="text-muted">+{s.camQ.length - shownCams.length} more</span>}
        <div className="text-muted">gen {fmt(rates.genFps, 4)} fps</div>
        <div className={s.dropCam ? 'font-semibold text-bad' : 'text-muted'}>dropped {s.dropCam} ({fmt(rates.dropCamFps, 3)}/s)</div>
      </Box>
      <Arrow />
      <Box title="Link (shared)" hot={bottleneck === 'link'}>
        <div className="font-mono text-ink">{fmt(rates.linkMBps, 4)} / {fmt(cfg.linkMBps, 4)} MB/s</div>
        <Bar value={cfg.linkMBps > 0 ? rates.linkMBps / cfg.linkMBps : 0} tone={fill(cfg.linkMBps > 0 ? rates.linkMBps / cfg.linkMBps : 0)} />
        <div className="text-muted">delivered {s.delivered}</div>
        <div className="text-muted">{cfg.backpressure ? 'flow control: waits for host buffer' : 'no flow control'}</div>
      </Box>
      <Arrow />
      <Box title="Host RAM pool">
        <div className="font-mono text-ink">{s.hostUsed}/{pool} buffers</div>
        <Bar value={s.hostUsed / pool} tone={fill(s.hostUsed / pool)} />
        <div className="text-muted">waiting for CPU: {s.procQ.length}</div>
        <div className={s.dropHost ? 'font-semibold text-bad' : 'text-muted'}>dropped {s.dropHost} ({fmt(rates.dropHostFps, 3)}/s)</div>
      </Box>
      <Arrow />
      <Box title="Processing" hot={bottleneck === 'processing'}>
        <div className="font-mono text-ink">{fmt(rates.procFps, 4)} / {fmt(cfg.procFps, 4)} fps</div>
        <Bar value={cfg.procFps > 0 ? rates.procFps / cfg.procFps : 0} tone={fill(cfg.procFps > 0 ? rates.procFps / cfg.procFps : 0)} />
        <div className="text-muted">processed {s.processed}</div>
        <div className="text-muted">{s.procCur ? `working: ${Math.round((1 - s.procCur.left) * 100)} %` : 'idle'}</div>
      </Box>
      <Arrow />
      <Box title="Storage" hot={bottleneck === 'storage'}>
        {cfg.storage ? (
          <>
            <div className="font-mono text-ink">{fmt(rates.diskMBps, 4)} / {fmt(cfg.diskMBps, 4)} MB/s</div>
            <Bar value={cfg.diskMBps > 0 ? rates.diskMBps / cfg.diskMBps : 0} tone={fill(cfg.diskMBps > 0 ? rates.diskMBps / cfg.diskMBps : 0)} />
            <div className="text-muted">queued {s.diskQ.length + (s.diskCur ? 1 : 0)}</div>
            <div className="text-muted">stored {s.stored}</div>
          </>
        ) : (
          <div className="text-muted">disabled (frames released after processing)</div>
        )}
      </Box>
    </div>
  );
}
