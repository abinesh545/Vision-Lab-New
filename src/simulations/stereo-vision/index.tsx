import { useState } from 'react';
import clsx from 'clsx';
import { Badge, Card, Slider, Stat, TeX } from '@/components/ui';
import type { SimulationProps } from '../types';
import { stereo } from '@/lib/sim/stereo';
import { clamp, fmt } from '@/lib/sim/common';
import StereoSvg from './StereoSvg';
import ErrorChart from './ErrorChart';

const mm = (v: number) => (!Number.isFinite(v) ? '∞' : Math.abs(v) >= 1000 ? `${fmt(v / 1000, 4)} m` : `${fmt(v, 4)} mm`);

export default function StereoVision({ embedded }: SimulationProps) {
  const [B, setB] = useState(120);
  const [fMm, setFMm] = useState(8);
  const [pitch, setPitch] = useState(3.45);
  const [widthPx, setWidthPx] = useState(1920);
  const [zView, setZView] = useState(3000);
  const [X, setX] = useState(150);
  const [Z, setZ] = useState(1500);
  const [dd, setDd] = useState(0.25);
  const [dMax, setDMax] = useState(256);

  const z = clamp(Z, zView * 0.03, zView);
  const p = { B, fMm, pitchUm: pitch, X, Z: z, dd, dMax, widthPx };
  const r = stereo(p);
  const halfFov = widthPx / 2 / r.fPx;
  const xView = Math.max(B * 1.2, zView * halfFov * 1.05, Math.abs(X) * 1.1);
  const tooClose = z < r.zMin;

  return (
    <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[300px_minmax(0,1fr)]')}>
      <Card title="Controls">
        <div className={clsx('grid gap-3', embedded && 'sm:grid-cols-2 lg:grid-cols-3')}>
          <Slider label="Baseline B" value={B} onChange={setB} min={10} max={1000} step={1} unit="mm" />
          <Slider label="Focal length f" value={fMm} onChange={setFMm} min={2} max={50} step={0.1} unit="mm" />
          <Slider label="Pixel pitch" value={pitch} onChange={setPitch} min={1} max={10} step={0.05} unit="µm" />
          <Slider label="Image width" value={widthPx} onChange={setWidthPx} min={320} max={5000} step={16} unit="px" />
          <Slider label="Object X" value={X} onChange={setX} min={-2000} max={2000} step={1} unit="mm" />
          <Slider label="Object Z (depth)" value={z} onChange={setZ} min={Math.round(zView * 0.03)} max={zView} step={1} unit="mm" />
          <Slider label="View depth range" value={zView} onChange={setZView} min={300} max={20000} step={100} unit="mm" />
          <Slider label="Disparity uncertainty Δd" value={dd} onChange={setDd} min={0.05} max={2} step={0.05} unit="px" />
          <Slider label="Max disparity search range" value={dMax} onChange={setDMax} min={16} max={1024} step={16} unit="px" />
          <p className="text-[11px] text-muted">Tip: drag the point in the drawing.</p>
        </div>
      </Card>
      <div className="flex min-w-0 flex-col gap-4">
        <StereoSvg p={p} r={r} zView={zView} xView={xView} onMove={(nx, nz) => { setX(Math.round(nx)); setZ(Math.round(nz)); }} />
        <div className="flex flex-wrap gap-2">
          {tooClose && <Badge tone="bad">Disparity {fmt(r.d, 4)} px exceeds the search range: matcher cannot find this point</Badge>}
          {!r.visible && <Badge tone="warn">Point is outside at least one camera's field of view</Badge>}
          {r.visible && !tooClose && <Badge tone="ok">Measurable</Badge>}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="f in pixels" value={fmt(r.fPx, 5)} unit="px" />
          <Stat label="x_L / x_R" value={`${fmt(r.xL, 4)} / ${fmt(r.xR, 4)}`} unit="px" hint="from principal point" />
          <Stat label="Disparity d" value={fmt(r.d, 5)} unit="px" tone={tooClose ? 'bad' : 'accent'} />
          <Stat label="Z from d" value={mm(r.zFromD)} />
          <Stat label="ΔZ (first order)" value={mm(r.dz)} tone={r.dzPct > 5 ? 'bad' : r.dzPct > 1 ? 'warn' : 'ok'} hint={`${fmt(r.dzPct, 3)} % of Z`} />
          <Stat label="Z interval (d ± Δd)" value={`${mm(r.zNear)} … ${mm(r.zFar)}`} />
          <Stat label="Z_min for search range" value={mm(r.zMin)} hint={`d_max = ${dMax} px`} />
          <Stat label="Horizontal FOV" value={fmt((2 * Math.atan(halfFov) * 180) / Math.PI, 4)} unit="°" />
        </div>
        <Card title="Depth uncertainty vs depth">
          <ErrorChart fPx={r.fPx} B={B} dd={dd} z={z} zMin={r.zMin} zMax={zView} />
        </Card>
        <Card title="Model">
          <div className="grid gap-1 text-sm text-ink sm:grid-cols-2">
            <TeX block>{String.raw`f_{px}=\frac{f}{p},\qquad d=x_L-x_R=\frac{f_{px}\,B}{Z}`}</TeX>
            <TeX block>{String.raw`Z=\frac{f_{px}\,B}{d},\qquad \Delta Z\approx\frac{Z^2}{f_{px}\,B}\,\Delta d`}</TeX>
            <TeX block>{String.raw`Z_{min}=\frac{f_{px}\,B}{d_{max}}`}</TeX>
          </div>
          <p className="mt-2 text-xs text-muted">
            Doubling the distance quadruples the depth error; doubling the baseline or focal length halves it — at the price of a larger minimum depth and a
            smaller overlapping field of view.
          </p>
        </Card>
      </div>
    </div>
  );
}
