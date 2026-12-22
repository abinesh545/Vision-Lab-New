import { FIELD_W, MAX_H, type Point3 } from '@/lib/sim/laser';
import { niceTicks, scaleLinear } from '@/lib/sim/common';

const W = 420;
const H = 170;
const M = { l: 36, r: 10, t: 10, b: 30 };

/** Latest profile: height z along the laser line y. Missing points = occluded. */
export default function ProfilePlot({ profile, expected }: { profile: Point3[]; expected: number }) {
  const x = scaleLinear(-FIELD_W / 2, FIELD_W / 2, M.l, W - M.r);
  const y = scaleLinear(0, MAX_H, H - M.b, M.t);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Latest laser profile, height along the line">
      {niceTicks(0, MAX_H, 5).map((t) => (
        <g key={t}>
          <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
          <text x={M.l - 5} y={y(t) + 4} fontSize={10} textAnchor="end" fill="var(--muted)">{t}</text>
        </g>
      ))}
      {niceTicks(-FIELD_W / 2, FIELD_W / 2, 8).map((t) => (
        <text key={t} x={x(t)} y={H - M.b + 13} fontSize={10} textAnchor="middle" fill="var(--muted)">{t}</text>
      ))}
      {profile.map((p, i) => (
        <circle key={i} cx={x(p.y)} cy={y(p.z)} r={1.8} fill="var(--bad)" />
      ))}
      <text x={(M.l + W - M.r) / 2} y={H - 3} fontSize={10} textAnchor="middle" fill="var(--muted)">
        y along laser line (mm) — z (mm); {expected - profile.length} of {expected} points occluded
      </text>
    </svg>
  );
}
