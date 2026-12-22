import type { AdcConfig, AdcResult } from '@/lib/sim/adc';
import { niceTicks, scaleLinear } from '@/lib/sim/common';

const W = 680;
const M = { l: 50, r: 14, t: 10, b: 26 };

export interface Sample {
  t: number;
  vin: number;
  r: AdcResult;
}

export default function AdcPlots({ samples, dense, cfg, probeT }: { samples: Sample[]; dense: { t: number; vin: number }[]; cfg: AdcConfig; probeT: number | null }) {
  const lsb = samples[0]?.r.lsb ?? cfg.vref / 2 ** cfg.bits;
  const vAll = dense.map((d) => d.vin);
  const vMin = Math.min(0, ...vAll) - 0.05 * cfg.vref;
  const vMax = Math.max(cfg.vref, ...vAll) + 0.05 * cfg.vref;
  const H1 = 260;
  const x = scaleLinear(0, 1, M.l, W - M.r);
  const y = scaleLinear(vMin, vMax, H1 - M.b, M.t);
  const n = samples.length;
  const dt = n > 1 ? 1 / (n - 1) : 1;
  // Staircase: zero-order hold of the reconstructed value after each sample instant.
  const stair = samples.map((s, i) => `${i ? 'L' : 'M'}${x(s.t)},${y(s.r.vq)} L${x(Math.min(1, s.t + dt))},${y(s.r.vq)}`).join(' ');
  const analog = dense.map((d, i) => `${i ? 'L' : 'M'}${x(d.t).toFixed(1)},${y(d.vin).toFixed(1)}`).join(' ');
  const showLevels = cfg.bits <= 5;
  const levels = showLevels ? Array.from({ length: 2 ** cfg.bits }, (_, k) => k * lsb) : [];
  // Error plot in LSB, clipped samples flagged.
  const H2 = 170;
  const errs = samples.map((s) => s.r.error / lsb);
  const eMax = Math.max(1.2, ...errs.map((e) => Math.abs(e)).filter((e) => e < 50));
  const ye = scaleLinear(-eMax, eMax, H2 - M.b, M.t);
  const clampE = (e: number) => Math.max(-eMax, Math.min(eMax, e));
  return (
    <div className="flex flex-col gap-3">
      <svg viewBox={`0 0 ${W} ${H1}`} className="h-auto w-full" role="img" aria-label="Analogue input and quantised staircase">
        {niceTicks(vMin, vMax, 6).map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="var(--grid)" />
            <text x={M.l - 6} y={y(v) + 4} fontSize={11} textAnchor="end" fill="var(--muted)">{v} V</text>
          </g>
        ))}
        {levels.map((v, k) => (
          <line key={k} x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="var(--accent)" strokeOpacity={0.18} strokeDasharray="2 3" />
        ))}
        <rect x={M.l} width={W - M.l - M.r} y={M.t} height={Math.max(0, y(cfg.vref) - M.t)} fill="var(--bad)" opacity={0.07} />
        <rect x={M.l} width={W - M.l - M.r} y={y(0)} height={Math.max(0, H1 - M.b - y(0))} fill="var(--bad)" opacity={0.07} />
        <line x1={M.l} x2={W - M.r} y1={y(cfg.vref)} y2={y(cfg.vref)} stroke="var(--bad)" strokeDasharray="6 3" />
        <text x={W - M.r - 4} y={y(cfg.vref) - 4} fontSize={11} textAnchor="end" fill="var(--bad)">Vref (clips above)</text>
        <path d={analog} fill="none" stroke="var(--muted)" strokeWidth={1.5} />
        <path d={stair} fill="none" stroke="var(--accent)" strokeWidth={2} />
        {samples.map((s, i) => (
          <circle key={i} cx={x(s.t)} cy={y(s.vin)} r={n > 80 ? 1.5 : 2.5} fill={s.r.clipped ? 'var(--bad)' : 'var(--ink)'} />
        ))}
        {probeT !== null && <line x1={x(probeT)} x2={x(probeT)} y1={M.t} y2={H1 - M.b} stroke="var(--warn)" strokeWidth={1.5} />}
        <text x={(M.l + W - M.r) / 2} y={H1 - 6} fontSize={11} textAnchor="middle" fill="var(--muted)">
          time (normalised) — grey: analogue input, blue: quantised (code·LSB, held), dots: sample instants
        </text>
      </svg>
      <svg viewBox={`0 0 ${W} ${H2}`} className="h-auto w-full" role="img" aria-label="Quantisation error in LSB">
        {niceTicks(-eMax, eMax, 4).map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={ye(v)} y2={ye(v)} stroke="var(--grid)" />
            <text x={M.l - 6} y={ye(v) + 4} fontSize={11} textAnchor="end" fill="var(--muted)">{v}</text>
          </g>
        ))}
        <rect
          x={M.l}
          width={W - M.l - M.r}
          y={ye(cfg.rounding === 'floor' ? 1 : 0.5)}
          height={ye(cfg.rounding === 'floor' ? 0 : -0.5) - ye(cfg.rounding === 'floor' ? 1 : 0.5)}
          fill="var(--ok)"
          opacity={0.12}
        />
        {samples.map((s, i) => (
          <line key={i} x1={x(s.t)} x2={x(s.t)} y1={ye(0)} y2={ye(clampE(errs[i]))} stroke={s.r.clipped ? 'var(--bad)' : 'var(--accent)'} strokeWidth={n > 80 ? 1.5 : 3} />
        ))}
        <text x={(M.l + W - M.r) / 2} y={H2 - 6} fontSize={11} textAnchor="middle" fill="var(--muted)">
          error Vin − code·LSB (in LSB); green band = ideal range ({cfg.rounding === 'floor' ? '0…1 LSB' : '±½ LSB'}), red = clipped
        </text>
      </svg>
    </div>
  );
}
