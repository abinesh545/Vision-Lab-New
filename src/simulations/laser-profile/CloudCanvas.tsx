import { useEffect, useRef } from 'react';
import type { Point3 } from '@/lib/sim/laser';
import { FIELD_W, MAX_H } from '@/lib/sim/laser';
import { cssVar } from '@/lib/sim/motion';

/** Viridis-like colour ramp, t ∈ [0, 1]. Readable on light and dark panels. */
const STOPS = [
  [68, 1, 84],
  [59, 82, 139],
  [33, 145, 140],
  [94, 201, 98],
  [253, 231, 37],
];
export function heightColour(t: number): string {
  const u = Math.max(0, Math.min(1, t)) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(u));
  const f = u - i;
  const c = STOPS[i].map((a, k) => Math.round(a + (STOPS[i + 1][k] - a) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

interface Props {
  profiles: Point3[][];
  scanLength: number;
  laserX: number | null;
  yaw: number;
  tilt: number;
  onRotate: (dYaw: number, dTilt: number) => void;
  label: string;
}

/** Orthographic point-cloud view (yaw about Z, then tilt), coloured by height. */
export default function CloudCanvas({ profiles, scanLength, laserX, yaw, tilt, onRotate, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) cv.width = Math.round(w * dpr);
      if (cv.height !== Math.round(h * dpr)) cv.height = Math.round(h * dpr);
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const a = (yaw * Math.PI) / 180;
      const b = (tilt * Math.PI) / 180;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const cx = scanLength / 2;
      const proj = (x: number, y: number, z: number): [number, number] => {
        const X = (x - cx) * ca - y * sa;
        const Y = (x - cx) * sa + y * ca;
        return [X, Y * sb - z * cb];
      };
      // Fit the bounding box of the scan volume into the canvas.
      const corners: [number, number][] = [];
      for (const x of [0, scanLength]) for (const y of [-FIELD_W / 2, FIELD_W / 2]) for (const z of [0, MAX_H]) corners.push(proj(x, y, z));
      const minU = Math.min(...corners.map((c) => c[0])), maxU = Math.max(...corners.map((c) => c[0]));
      const minV = Math.min(...corners.map((c) => c[1])), maxV = Math.max(...corners.map((c) => c[1]));
      const k = Math.min((w - 24) / Math.max(1e-6, maxU - minU), (h - 24) / Math.max(1e-6, maxV - minV));
      const ox = w / 2 - ((minU + maxU) / 2) * k;
      const oy = h / 2 - ((minV + maxV) / 2) * k;
      const S = (x: number, y: number, z: number): [number, number] => {
        const [u, v] = proj(x, y, z);
        return [ox + u * k, oy + v * k];
      };
      // Conveyor footprint
      ctx.strokeStyle = cssVar('--line');
      ctx.lineWidth = 1;
      ctx.beginPath();
      const fp = [S(0, -FIELD_W / 2, 0), S(scanLength, -FIELD_W / 2, 0), S(scanLength, FIELD_W / 2, 0), S(0, FIELD_W / 2, 0)];
      fp.forEach(([u, v], i) => (i ? ctx.lineTo(u, v) : ctx.moveTo(u, v)));
      ctx.closePath();
      ctx.stroke();
      // Travel direction arrow
      ctx.fillStyle = cssVar('--muted');
      ctx.font = '11px system-ui, sans-serif';
      const [tu, tv] = S(scanLength, FIELD_W / 2 + 6, 0);
      ctx.fillText('scan direction x →', tu - 100, tv + 14);
      // Points
      const total = profiles.reduce((n, p) => n + p.length, 0);
      const stride = Math.max(1, Math.ceil(total / 80000));
      const size = Math.max(1.2, Math.min(3, k * 0.8));
      let idx = 0;
      for (const prof of profiles) {
        for (const p of prof) {
          if (idx++ % stride) continue;
          const [u, v] = S(p.x, p.y, p.z);
          ctx.fillStyle = heightColour(p.z / MAX_H);
          ctx.fillRect(u - size / 2, v - size / 2, size, size);
        }
      }
      // Laser line
      if (laserX !== null) {
        ctx.strokeStyle = cssVar('--bad');
        ctx.lineWidth = 2;
        ctx.beginPath();
        const [u0, v0] = S(laserX, -FIELD_W / 2, 0);
        const [u1, v1] = S(laserX, FIELD_W / 2, 0);
        ctx.moveTo(u0, v0);
        ctx.lineTo(u1, v1);
        ctx.stroke();
      }
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    // Redraw when the theme (class on <html>) changes, since colours come from CSS variables.
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [profiles, scanLength, laserX, yaw, tilt]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className="h-[280px] w-full cursor-grab touch-none rounded-md border border-line bg-panel sm:h-[360px]"
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        onRotate((e.clientX - drag.current.x) * 0.5, (e.clientY - drag.current.y) * 0.3);
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    />
  );
}
