import { depthErrorCurve } from '@/lib/sim/stereo';
import { fmt, niceTicks, scaleLinear } from '@/lib/sim/common';

const W = 640;
const H = 240;
const M = { l: 56, r: 16, t: 12, b: 36 };

/** ΔZ (first-order) versus Z, with the current point and Z_min marked. */
export default function ErrorChart({ fPx, B, dd, z, zMin, zMax }: { fPx: number; B: number; dd: number; z: number; zMin: number; zMax: number }) {
  const z0 = Math.max(1, zMax * 0.02);
  const curve = depthErrorCurve(fPx, B, dd, z0, zMax, 80);
  const eMax = curve[curve.length - 1].dz * 1.05;
  const x = scaleLinear(0, zMax, M.l, W - M.r);
  const y = scaleLinear(0, eMax, H - M.b, M.t);
  const path = curve.map((c, i) => `${i ? 'L' : 'M'}${x(c.z).toFixed(1)},${y(c.dz).toFixed(1)}`).join(' ');
  const dzNow = (z * z * dd) / (fPx * B);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Depth uncertainty versus depth">
      {niceTicks(0, eMax, 5).map((t) => (
        <g key={t}>
          <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
          <text x={M.l - 6} y={y(t) + 4} fontSize={11} textAnchor="end" fill="var(--muted)">{fmt(t, 3)}</text>
        </g>
      ))}
      {niceTicks(0, zMax, 6).map((t) => (
        <text key={t} x={x(t)} y={H - M.b + 15} fontSize={11} textAnchor="middle" fill="var(--muted)">{fmt(t, 4)}</text>
      ))}
      {zMin < zMax && <rect x={M.l} y={M.t} width={x(zMin) - M.l} height={H - M.b - M.t} fill="var(--bad)" opacity={0.07} />}
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} />
      {z <= zMax && (
        <g>
          <line x1={x(z)} x2={x(z)} y1={M.t} y2={H - M.b} stroke="var(--warn)" strokeDasharray="4 3" />
          <circle cx={x(z)} cy={y(Math.min(eMax, dzNow))} r={4.5} fill="var(--warn)" />
        </g>
      )}
      <text x={M.l + 6} y={M.t + 12} fontSize={11} fill="var(--muted)">ΔZ (mm)</text>
      <text x={(M.l + W - M.r) / 2} y={H - 4} fontSize={11} textAnchor="middle" fill="var(--muted)">
        Z (mm) — ΔZ ≈ Z²·Δd / (f·B); red: closer than Z_min (disparity exceeds search range)
      </text>
    </svg>
  );
}
