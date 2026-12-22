import { useId } from 'react';
import type { BenchInput, BenchResult } from '@/lib/sim/optics';

const W = 900;
const H = 380;
const CX = 450; // lens position in px when scales are split
const CY = H / 2;

/** Ray after the thin lens: slope_out = slope_in − y_lens / f. */
const slopeOut = (slopeIn: number, yLens: number, f: number) => slopeIn - yLens / f;

export default function BenchSvg({ p, r }: { p: BenchInput; r: BenchResult }) {
  const clip = useId().replace(/:/g, '');
  const vFin = Number.isFinite(r.v) ? r.v : 0;
  const left = Math.max(p.u, 2 * p.f) * 1.12;
  const rightNeeded = Math.max(p.s, 2 * p.f, r.kind === 'real' && vFin < 4 * Math.max(p.s, 2 * p.f) ? vFin : 0) * 1.12;
  const ratio = left / rightNeeded;
  const split = ratio > 2.5 || ratio < 0.4;
  // Horizontal maps: object space (x < 0) and image space (x > 0).
  let lensX: number, kl: number, kr: number;
  if (split) {
    lensX = CX;
    kl = (CX - 30) / left;
    kr = (W - CX - 30) / rightNeeded;
  } else {
    const k = (W - 60) / (left + rightNeeded);
    kl = kr = k;
    lensX = 30 + left * k;
  }
  const X = (x: number) => (x < 0 ? lensX + x * kl : lensX + x * kr);
  const xMinW = -(lensX - 5) / kl;
  const xMaxW = (W - lensX + 5) / kr;
  const maxY = Math.max(p.h, p.sensorH / 2, p.D / 2, 1) * 1.25;
  const ky = (H / 2 - 22) / maxY;
  const Y = (y: number) => CY - y * ky;
  const seg = (x0: number, y0: number, x1: number, y1: number) => `M${X(x0)},${Y(y0)} L${X(x1)},${Y(y1)}`;
  /** Ray from object point (−u, yo) hitting the lens at yl: incoming + outgoing path. */
  const ray = (yo: number, yl: number) => {
    const sIn = (yl - yo) / p.u;
    const sOut = slopeOut(sIn, yl, p.f);
    return seg(-p.u, yo, 0, yl) + ' ' + seg(0, yl, xMaxW, yl + sOut * xMaxW);
  };
  /** Dashed backward extension for virtual images. */
  const back = (yo: number, yl: number) => {
    const sOut = slopeOut((yl - yo) / p.u, yl, p.f);
    return seg(0, yl, xMinW, yl + sOut * xMinW);
  };
  const D2 = p.D / 2;
  const principal: { yl: number; label: string }[] = [
    { yl: p.h, label: 'parallel → F′' },
    { yl: 0, label: 'chief (centre)' },
  ];
  if (Math.abs(p.u - p.f) > 1e-6 * p.f) principal.push({ yl: (-p.h * p.f) / (p.u - p.f), label: 'through F → parallel' });
  const blurHalf = r.blur / 2;
  const arrow = (x: number, y: number, dashed = false, color = 'var(--ink)') => (
    <g stroke={color} strokeWidth={2.5} strokeDasharray={dashed ? '5 4' : undefined}>
      <line x1={X(x)} y1={Y(0)} x2={X(x)} y2={Y(y)} />
      <path d={`M${X(x) - 5},${Y(y) + (y > 0 ? 8 : -8)} L${X(x)},${Y(y)} L${X(x) + 5},${Y(y) + (y > 0 ? 8 : -8)}`} fill="none" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none rounded-md border border-line bg-panel" role="img" aria-label="Thin-lens optical bench ray diagram">
      <defs>
        <clipPath id={clip}>
          <rect x={0} y={0} width={W} height={H} />
        </clipPath>
      </defs>
      <line x1={0} y1={CY} x2={W} y2={CY} stroke="var(--muted)" strokeDasharray="6 4" strokeWidth={1} />
      <g clipPath={`url(#${clip})`} fill="none">
        {/* Marginal cone from the axial object point through the aperture edges */}
        {p.D > 0 && (
          <g stroke="var(--info)" strokeWidth={1.2} opacity={0.85}>
            <path d={ray(0, D2)} />
            <path d={ray(0, -D2)} />
            {r.kind === 'virtual' && <path d={back(0, D2) + ' ' + back(0, -D2)} strokeDasharray="4 4" opacity={0.6} />}
          </g>
        )}
        {/* Marginal rays from the object tip */}
        {p.D > 0 && (
          <g stroke="var(--warn)" strokeWidth={1} opacity={0.55}>
            <path d={ray(p.h, D2)} />
            <path d={ray(p.h, -D2)} />
          </g>
        )}
        {/* Three principal rays */}
        <g stroke="var(--accent)" strokeWidth={1.6}>
          {principal.map((pr) => (
            <path key={pr.label} d={ray(p.h, pr.yl)} />
          ))}
          {r.kind === 'virtual' && principal.map((pr) => <path key={pr.label + 'b'} d={back(p.h, pr.yl)} strokeDasharray="5 4" opacity={0.6} />)}
        </g>
      </g>
      {/* Lens with aperture stop */}
      <ellipse cx={lensX} cy={CY} rx={7} ry={Math.max(D2 * ky, 4) + 14} fill="var(--accent)" opacity={0.12} stroke="var(--accent)" />
      <line x1={lensX} y1={Y(D2) - 1} x2={lensX} y2={14} stroke="var(--ink)" strokeWidth={3} />
      <line x1={lensX} y1={Y(-D2) + 1} x2={lensX} y2={H - 14} stroke="var(--ink)" strokeWidth={3} />
      <text x={lensX + 6} y={12} fontSize={11} fill="var(--muted)">H = H′ (thin lens)</text>
      {/* Focal points */}
      {[-p.f, p.f].map((x, i) => (
        <g key={x}>
          <circle cx={X(x)} cy={CY} r={4} fill="var(--bad)" />
          <text x={X(x) - 6} y={CY + 18} fontSize={12} fill="var(--bad)">{i ? 'F′' : 'F'}</text>
        </g>
      ))}
      {/* Object */}
      {arrow(-p.u, p.h)}
      <text x={X(-p.u) - 18} y={Y(p.h) - 8} fontSize={12} fill="var(--ink)">object</text>
      {/* Image */}
      {r.kind === 'real' && X(r.v) < W && arrow(r.v, r.imageH, false, 'var(--ok)')}
      {r.kind === 'real' && X(r.v) < W && <text x={X(r.v) + 6} y={Y(r.imageH) + (r.imageH < 0 ? 14 : -6)} fontSize={12} fill="var(--ok)">image (v)</text>}
      {r.kind === 'virtual' && X(r.v) > 0 && arrow(r.v, r.imageH, true, 'var(--ok)')}
      {r.kind === 'virtual' && X(r.v) > 0 && <text x={X(r.v) + 6} y={Y(r.imageH) - 6} fontSize={12} fill="var(--ok)">virtual image</text>}
      {/* Sensor */}
      <rect x={X(p.s) - 3} y={Y(p.sensorH / 2)} width={6} height={p.sensorH * ky} fill={r.fits ? 'var(--ink)' : 'var(--bad)'} opacity={0.8} />
      {blurHalf > 0 && (
        <rect x={X(p.s) - 7} y={Y(Math.min(blurHalf, maxY))} width={14} height={Math.min(blurHalf, maxY) * 2 * ky} fill="var(--info)" opacity={0.35} />
      )}
      <text x={X(p.s) + 8} y={Y(p.sensorH / 2) - 4} fontSize={12} fill="var(--ink)">sensor</text>
      <text x={8} y={H - 8} fontSize={11} fill="var(--muted)">
        {split ? `Split horizontal scale: object space ×${(kl / kr).toPrecision(2)} vs image space` : 'Common scale'} · vertical scale independent of horizontal
      </text>
    </svg>
  );
}
