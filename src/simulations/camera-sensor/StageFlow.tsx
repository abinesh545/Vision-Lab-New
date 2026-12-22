import type { ReactNode } from 'react';
import clsx from 'clsx';
import { ArrowRight } from 'lucide-react';
import type { SensorParams, SensorResult } from '@/lib/sim/sensor';
import { fmt } from '@/lib/sim/common';

function Stage({ title, value, unit, sub, fill, tone }: { title: string; value: string; unit: string; sub: ReactNode; fill?: number; tone?: 'ok' | 'warn' | 'bad' }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-md border border-line bg-panel-2/50 p-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</div>
      <div className={clsx('font-mono text-base font-semibold tabular-nums', tone === 'bad' ? 'text-bad' : tone === 'warn' ? 'text-warn' : 'text-ink')}>
        {value} <span className="text-xs font-normal text-muted">{unit}</span>
      </div>
      {fill !== undefined && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-panel-2" aria-hidden>
          <div className={clsx('h-full rounded-full', tone === 'bad' ? 'bg-bad' : tone === 'warn' ? 'bg-warn' : 'bg-accent')} style={{ width: `${Math.min(100, Math.max(0, fill * 100))}%` }} />
        </div>
      )}
      <div className="text-[11px] leading-snug text-muted">{sub}</div>
    </div>
  );
}

const Arrow = () => (
  <div className="hidden items-center text-muted xl:flex" aria-hidden>
    <ArrowRight size={16} />
  </div>
);

export default function StageFlow({ p, r }: { p: SensorParams; r: SensorResult }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:flex xl:items-stretch">
      <Stage title="1 · Photons" value={fmt(r.photons, 4)} unit="γ" sub={`${fmt(p.photonFlux, 3)} γ/µs × ${fmt(p.exposureUs, 4)} µs; shot noise ±${fmt(Math.sqrt(r.photons), 3)}`} />
      <Arrow />
      <Stage title="2 · Photodiode" value={fmt(r.signalE, 4)} unit="e⁻" sub={`η = ${fmt(p.qe * 100, 3)} %; + dark ${fmt(r.darkE, 3)} e⁻ (${fmt(p.darkCurrent, 3)} e⁻/s)`} />
      <Arrow />
      <Stage
        title="3 · Charge well"
        value={fmt(r.clippedE, 4)}
        unit="e⁻"
        fill={r.totalE / p.fullWell}
        tone={r.wellSaturated ? 'bad' : r.totalE / p.fullWell > 0.9 ? 'warn' : undefined}
        sub={r.wellSaturated ? `FULL WELL (${fmt(p.fullWell, 4)} e⁻) — excess charge lost` : `${fmt((100 * r.totalE) / p.fullWell, 3)} % of ${fmt(p.fullWell, 4)} e⁻`}
      />
      <Arrow />
      <Stage
        title="4 · Voltage"
        value={fmt(r.voltage * 1000, 4)}
        unit="mV"
        fill={r.voltage / p.vref}
        tone={r.adcSaturated ? 'bad' : undefined}
        sub={`${fmt(p.convGainUv, 3)} µV/e⁻ × gain ${fmt(p.analogGain, 3)}; read noise ${fmt(p.readNoise, 3)} e⁻`}
      />
      <Arrow />
      <Stage
        title="5 · ADC"
        value={fmt(r.systemGain, 4)}
        unit="DN/e⁻"
        sub={`${p.bits}-bit, Vref ${fmt(p.vref, 3)} V, LSB ${fmt((p.vref / 2 ** p.bits) * 1e6, 4)} µV = ${fmt(r.ePerDn, 3)} e⁻`}
      />
      <Arrow />
      <Stage
        title="6 · Digital number"
        value={String(r.dn)}
        unit="DN"
        fill={r.dn / r.maxDn}
        tone={r.adcSaturated ? 'bad' : undefined}
        sub={r.adcSaturated ? `ADC CLIPPED at ${r.maxDn}` : `of ${r.maxDn}; 0x${r.dn.toString(16).toUpperCase()}`}
      />
    </div>
  );
}
