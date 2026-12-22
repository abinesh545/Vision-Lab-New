import { niceTicks, scaleLinear } from '@/lib/sim/common';

export interface HistPoint {
  t: number;
  camFill: number;
  hostFill: number;
  drops: number;
}

const W = 640;
const H = 190;
const M = { l: 40, r: 12, t: 10, b: 30 };

/** Buffer fill levels (0…100 %) over the most recent simulated time, with drop events. */
export default function HistoryChart({ hist }: { hist: HistPoint[] }) {
  if (hist.length < 2) return <p className="text-xs text-muted">Run the simulation to record buffer levels.</p>;
  const t0 = hist[0].t;
  const t1 = Math.max(t0 + 1e-6, hist[hist.length - 1].t);
  const x = scaleLinear(t0, t1, M.l, W - M.r);
  const y = scaleLinear(0, 1, H - M.b, M.t);
  const line = (k: 'camFill' | 'hostFill') => hist.map((h, i) => `${i ? 'L' : 'M'}${x(h.t).toFixed(1)},${y(h[k]).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Buffer fill levels over time">
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="var(--grid)" />
          <text x={M.l - 5} y={y(v) + 4} fontSize={10} textAnchor="end" fill="var(--muted)">{v * 100}%</text>
        </g>
      ))}
      {niceTicks(t0, t1, 6).map((v) => (
        <text key={v} x={x(v)} y={H - M.b + 14} fontSize={10} textAnchor="middle" fill="var(--muted)">{v}s</text>
      ))}
      {hist.map((h, i) =>
        i > 0 && h.drops > hist[i - 1].drops ? <line key={i} x1={x(h.t)} x2={x(h.t)} y1={M.t} y2={H - M.b} stroke="var(--bad)" strokeOpacity={0.25} /> : null,
      )}
      <path d={line('camFill')} fill="none" stroke="var(--accent)" strokeWidth={2} />
      <path d={line('hostFill')} fill="none" stroke="var(--info)" strokeWidth={2} />
      <text x={(M.l + W - M.r) / 2} y={H - 3} fontSize={10} textAnchor="middle" fill="var(--muted)">
        blue: camera buffers (mean fill) · purple: host pool · red ticks: frames dropped
      </text>
    </svg>
  );
}
