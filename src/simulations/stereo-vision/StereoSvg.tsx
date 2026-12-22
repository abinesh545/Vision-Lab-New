import { useRef, type PointerEvent } from 'react';
import type { StereoInput, StereoResult } from '@/lib/sim/stereo';
import { clamp, fmt, niceTicks, scaleLinear } from '@/lib/sim/common';

const W = 700;
const H = 490;
const M = { l: 50, r: 16, t: 16, b: 82 };

interface Props {
  p: StereoInput;
  r: StereoResult;
  zView: number;
  xView: number;
  onMove: (X: number, Z: number) => void;
}

export default function StereoSvg({ p, r, zView, xView, onMove }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const sx = scaleLinear(-xView, xView, M.l, W - M.r);
  const sz = scaleLinear(0, zView, H - M.b, M.t);
  const cams = [
    { x: -p.B / 2, label: 'L', img: r.xL },
    { x: p.B / 2, label: 'R', img: r.xR },
  ];
  // Enlarged virtual image plane in front of each camera.
  const zImg = zView * 0.07;
  const halfFov = p.widthPx / 2 / r.fPx; // tan(half FOV)
  const toWorld = (e: PointerEvent<SVGSVGElement>) => {
    const svg = ref.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const loc = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    const X = -xView + ((loc.x - M.l) / (W - M.l - M.r)) * 2 * xView;
    const Z = ((H - M.b - loc.y) / (H - M.b - M.t)) * zView;
    onMove(clamp(X, -xView, xView), clamp(Z, zView * 0.03, zView));
  };
  const zNear = r.zNear;
  const zFar = Math.min(r.zFar, zView * 1.2);
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full touch-none select-none rounded-md border border-line bg-panel"
      role="img"
      aria-label="Top-down stereo triangulation geometry. Drag to move the object point."
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        toWorld(e);
      }}
      onPointerMove={(e) => dragging.current && toWorld(e)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      {niceTicks(0, zView, 6).map((z) => (
        <g key={z}>
          <line x1={M.l} x2={W - M.r} y1={sz(z)} y2={sz(z)} stroke="var(--grid)" />
          <text x={M.l - 6} y={sz(z) + 4} fontSize={11} textAnchor="end" fill="var(--muted)">{fmt(z, 4)}</text>
        </g>
      ))}
      {niceTicks(-xView, xView, 6).map((x) => (
        <text key={x} x={sx(x)} y={H - M.b + 62} fontSize={11} textAnchor="middle" fill="var(--muted)">{fmt(x, 4)}</text>
      ))}
      <text x={(M.l + W - M.r) / 2} y={H - M.b + 78} fontSize={11} textAnchor="middle" fill="var(--muted)">X (mm) — Z (mm) vertical; axes not to the same scale, image planes enlarged</text>
      {r.zMin < zView && (
        <g>
          <rect x={M.l} y={sz(r.zMin)} width={W - M.l - M.r} height={sz(0) - sz(r.zMin)} fill="var(--bad)" opacity={0.06} />
          <line x1={M.l} x2={W - M.r} y1={sz(r.zMin)} y2={sz(r.zMin)} stroke="var(--bad)" strokeDasharray="6 4" />
          <text x={W - M.r - 4} y={sz(r.zMin) - 4} fontSize={11} textAnchor="end" fill="var(--bad)">Z_min = f·B/d_max</text>
        </g>
      )}
      {cams.map((c) => (
        <g key={c.label}>
          {/* Field-of-view edges */}
          <line x1={sx(c.x)} y1={sz(0)} x2={sx(c.x - halfFov * zView)} y2={sz(zView)} stroke="var(--muted)" strokeOpacity={0.35} />
          <line x1={sx(c.x)} y1={sz(0)} x2={sx(c.x + halfFov * zView)} y2={sz(zView)} stroke="var(--muted)" strokeOpacity={0.35} />
          {/* Optical axis */}
          <line x1={sx(c.x)} y1={sz(0)} x2={sx(c.x)} y2={sz(zView)} stroke="var(--muted)" strokeDasharray="3 4" strokeOpacity={0.6} />
          {/* Ray to the object */}
          <line x1={sx(c.x)} y1={sz(0)} x2={sx(p.X)} y2={sz(p.Z)} stroke="var(--accent)" strokeWidth={1.6} />
          {/* Image plane and image point */}
          <line x1={sx(c.x - halfFov * zImg)} x2={sx(c.x + halfFov * zImg)} y1={sz(zImg)} y2={sz(zImg)} stroke="var(--ink)" strokeWidth={3} />
          <circle cx={sx(c.x + (c.img / r.fPx) * zImg)} cy={sz(zImg)} r={4} fill="var(--warn)" />
          <rect x={sx(c.x) - 9} y={sz(0)} width={18} height={14} rx={2} fill="var(--ink)" />
          <text x={sx(c.x)} y={sz(0) + 26} fontSize={12} textAnchor="middle" fill="var(--ink)">{c.label}</text>
        </g>
      ))}
      <line x1={sx(-p.B / 2)} x2={sx(p.B / 2)} y1={sz(0) + 34} y2={sz(0) + 34} stroke="var(--info)" />
      <text x={sx(0)} y={sz(0) + 47} fontSize={11} textAnchor="middle" fill="var(--info)">B = {fmt(p.B, 4)} mm</text>
      {/* Depth uncertainty for d ± Δd */}
      <line x1={sx(p.X)} x2={sx(p.X)} y1={sz(zNear)} y2={sz(zFar)} stroke="var(--bad)" strokeWidth={6} strokeOpacity={0.35} strokeLinecap="round" />
      <circle cx={sx(p.X)} cy={sz(p.Z)} r={8} fill="var(--accent)" stroke="var(--panel)" strokeWidth={2} style={{ cursor: 'grab' }} />
      <text x={sx(p.X) + 12} y={sz(p.Z) - 10} fontSize={12} fill="var(--ink)">P ({fmt(p.X, 4)}, {fmt(p.Z, 4)})</text>
    </svg>
  );
}
