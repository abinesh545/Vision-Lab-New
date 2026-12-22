import { histogram, type PixelSimulation } from '@/lib/sim/sensor';
import { niceTicks, scaleLinear } from '@/lib/sim/common';

const W = 640;
const H = 220;
const M = { l: 44, r: 12, t: 12, b: 34 };

/** DN histogram of simulated pixels with the analytic Gaussian expectation overlaid. */
export default function Histogram({ sim, maxDn, expMean, expStd }: { sim: PixelSimulation; maxDn: number; expMean: number; expStd: number }) {
  const spread = Math.max(4 * Math.max(sim.std, expStd), 3);
  let lo = Math.max(0, Math.floor(Math.min(sim.mean, expMean) - spread));
  let hi = Math.min(maxDn, Math.ceil(Math.max(sim.mean, expMean) + spread));
  if (hi - lo < 8) {
    hi = Math.min(maxDn, lo + 8);
    lo = Math.max(0, hi - 8);
  }
  const bins = Math.min(60, hi - lo + 1);
  const { counts, binWidth } = histogram(sim.codes, lo, hi, bins);
  const maxC = Math.max(1, ...counts);
  const x = scaleLinear(lo, hi + 1, M.l, W - M.r);
  const y = scaleLinear(0, maxC * 1.1, H - M.b, M.t);
  const n = sim.codes.length;
  const curve: string[] = [];
  if (expStd > 0) {
    for (let i = 0; i <= 120; i++) {
      const v = lo + ((hi + 1 - lo) * i) / 120;
      const pdf = Math.exp(-0.5 * ((v - expMean) / expStd) ** 2) / (expStd * Math.sqrt(2 * Math.PI));
      curve.push(`${i ? 'L' : 'M'}${x(v).toFixed(1)},${y(Math.min(maxC * 1.1, pdf * n * binWidth)).toFixed(1)}`);
    }
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Histogram of ${n} simulated pixel values`}>
      {niceTicks(0, maxC * 1.1, 4).map((t) => (
        <g key={t}>
          <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
          <text x={M.l - 6} y={y(t) + 4} fontSize={11} textAnchor="end" fill="var(--muted)">{t}</text>
        </g>
      ))}
      {counts.map((c, i) => (
        <rect key={i} x={x(lo + i * binWidth) + 0.5} y={y(c)} width={Math.max(1, x(lo + (i + 1) * binWidth) - x(lo + i * binWidth) - 1)} height={H - M.b - y(c)} fill="var(--accent)" opacity={0.75} />
      ))}
      {curve.length > 0 && <path d={curve.join(' ')} fill="none" stroke="var(--warn)" strokeWidth={2} />}
      <line x1={x(sim.mean + 0.5)} x2={x(sim.mean + 0.5)} y1={M.t} y2={H - M.b} stroke="var(--ink)" strokeDasharray="4 3" />
      <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="var(--muted)" />
      {niceTicks(lo, hi, 6).map((t) => (
        <text key={t} x={x(t + 0.5)} y={H - M.b + 15} fontSize={11} textAnchor="middle" fill="var(--muted)">{t}</text>
      ))}
      <text x={(M.l + W - M.r) / 2} y={H - 4} fontSize={11} textAnchor="middle" fill="var(--muted)">digital number (DN) — bars: simulation, curve: analytic σ, dashed: sample mean</text>
    </svg>
  );
}
