import { useState } from 'react';
import clsx from 'clsx';
import { Badge, Button, Callout, Card, Segmented, Slider, Stat, TeX } from '@/components/ui';
import type { SimulationProps } from '../types';
import { opticalBench, thinLensImage } from '@/lib/sim/optics';
import { fmt } from '@/lib/sim/common';
import BenchSvg from './BenchSvg';

const mmOrM = (mm: number) => (!Number.isFinite(mm) ? '∞' : Math.abs(mm) >= 1000 ? `${fmt(mm / 1000, 4)} m` : `${fmt(mm, 4)} mm`);

export default function OpticalBench({ embedded }: SimulationProps) {
  const [f, setF] = useState(25);
  const [u, setU] = useState(150);
  const [s, setS] = useState(30);
  const [sensorH, setSensorH] = useState(7.2);
  const [apMode, setApMode] = useState<'N' | 'D'>('N');
  const [N, setN] = useState(4);
  const [Dmm, setDmm] = useState(6);
  const [h, setH] = useState(5);
  const [pitch, setPitch] = useState(3.45);
  const [cocPx, setCocPx] = useState(1);

  const D = apMode === 'N' ? f / N : Dmm;
  const coc = (cocPx * pitch) / 1000;
  const input = { f, u, s, D, h, sensorH, pitchUm: pitch, coc };
  const r = opticalBench(input);
  const focusSensor = () => {
    const img = thinLensImage(f, u);
    if (img.kind === 'real') setS(Math.min(1000, Math.round(img.v * 100) / 100));
  };
  const blurOk = r.blur <= coc + 1e-12;

  const controls = (
    <div className={clsx('grid gap-3', embedded ? 'sm:grid-cols-2 lg:grid-cols-3' : '')}>
      <Slider label="Object distance u" value={u} onChange={setU} min={5} max={1000} step={1} unit="mm" />
      <Slider label="Focal length f" value={f} onChange={setF} min={4} max={100} step={0.5} unit="mm" />
      <Slider label="Lens → sensor distance s" value={s} onChange={setS} min={1} max={300} step={0.1} unit="mm" />
      <Slider label="Object height h" value={h} onChange={setH} min={0.5} max={50} step={0.5} unit="mm" />
      <Slider label="Sensor height" value={sensorH} onChange={setSensorH} min={2} max={36} step={0.1} unit="mm" />
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted">Aperture</span>
        <Segmented label="Aperture input" value={apMode} onChange={setApMode} options={[{ value: 'N', label: 'f-number' }, { value: 'D', label: 'Diameter' }]} />
        {apMode === 'N' ? (
          <Slider label="f-number N" value={N} onChange={setN} min={0.95} max={32} step={0.05} format={(v) => `f/${v}`} />
        ) : (
          <Slider label="Aperture diameter D" value={Dmm} onChange={setDmm} min={0} max={50} step={0.1} unit="mm" />
        )}
      </div>
      <Slider label="Pixel pitch" value={pitch} onChange={setPitch} min={1} max={15} step={0.05} unit="µm" />
      <Slider label="Acceptable blur (CoC)" value={cocPx} onChange={setCocPx} min={0.5} max={4} step={0.5} unit="px" />
      <Button onClick={focusSensor} disabled={r.kind !== 'real'} variant="primary">
        Move sensor to image plane
      </Button>
    </div>
  );

  return (
    <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[300px_minmax(0,1fr)]')}>
      <Card title="Controls">{controls}</Card>
      <div className="flex min-w-0 flex-col gap-4">
        <BenchSvg p={input} r={r} />
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge tone="accent">principal rays</Badge>
          <Badge tone="info">marginal cone (axial point)</Badge>
          <Badge tone="warn">marginal rays (object tip)</Badge>
          <Badge tone="ok">image</Badge>
        </div>
        {r.kind !== 'real' && (
          <Callout kind="warning" title={r.kind === 'infinity' ? 'u = f: image at infinity' : 'u < f: no real image'}>
            {r.kind === 'infinity'
              ? 'The object sits in the front focal plane, so the rays leave the lens parallel. No sensor position gives a sharp image (this is how collimators work).'
              : 'The rays diverge after the lens and only appear to come from an upright, magnified virtual image on the object side (magnifier mode). A sensor cannot capture it.'}
          </Callout>
        )}
        <div className={clsx('grid gap-2', embedded ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4')}>
          <Stat label="Image distance v" value={mmOrM(r.v)} hint={r.kind} />
          <Stat label="Magnification m" value={Number.isFinite(r.m) ? fmt(r.m, 4) : '∞'} unit="×" />
          <Stat label="Image height m·h" value={Number.isFinite(r.imageH) ? fmt(r.imageH, 4) : '∞'} unit="mm" />
          <Stat label="Fits sensor?" value={r.fits ? 'yes' : 'no'} tone={r.fits ? 'ok' : 'bad'} hint={`chief ray at ${fmt(r.sensorHitH, 3)} mm, limit ±${fmt(sensorH / 2, 3)}`} />
          <Stat label="Defocus Δ = s − v" value={Number.isFinite(r.defocus) ? fmt(r.defocus, 4) : '—'} unit="mm" />
          <Stat label="Blur circle c" value={fmt(r.blur * 1000, 4)} unit="µm" tone={blurOk ? 'ok' : 'warn'} hint={`${fmt(r.blurPx, 3)} px (CoC ${fmt(coc * 1000, 3)} µm)`} />
          <Stat label="Aperture" value={`f/${fmt(r.fNumber, 3)}`} hint={`D = ${fmt(D, 3)} mm`} />
          <Stat label="Sensor focused at" value={mmOrM(r.dof.focus)} />
          <Stat label="DoF near limit" value={r.dof.near === null ? 'none' : mmOrM(r.dof.near)} />
          <Stat label="DoF far limit" value={mmOrM(r.dof.far)} />
          <Stat label="Depth of field" value={mmOrM(r.dof.depth)} />
          <Stat label="Hyperfocal H" value={mmOrM(r.dof.hyperfocal)} />
        </div>
        <Card title="Model">
          <div className="grid gap-2 text-sm text-ink sm:grid-cols-2">
            <TeX block>{String.raw`\frac{1}{f}=\frac{1}{u}+\frac{1}{v},\qquad m=-\frac{v}{u}`}</TeX>
            <TeX block>{String.raw`c = D\,\frac{|s-v|}{v},\qquad D=\frac{f}{N}`}</TeX>
            <TeX block>{String.raw`c(x)=D\left|1-\frac{s}{f}+\frac{s}{x}\right|\le c_{\max}\Rightarrow [x_{near},x_{far}]`}</TeX>
            <TeX block>{String.raw`H=\frac{f\,D}{c_{\max}}+f=\frac{f^2}{N\,c_{\max}}+f`}</TeX>
          </div>
          <p className="mt-2 text-xs text-muted">
            Thin lens: both principal planes coincide (H = H′). In a real (thick) lens they are separated, and u, v are measured from H and H′ respectively — not from the
            lens mount. Blur is purely geometric; diffraction adds an Airy disk of ≈ 2.44·λ·N (≈ {fmt(2.44 * 0.55 * r.fNumber, 3)} µm at 550 nm).
          </p>
        </Card>
      </div>
    </div>
  );
}
