import { useRef, useState } from 'react';
import clsx from 'clsx';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { Badge, Button, Card, Segmented, SelectField, Slider, Stat, TeX, Toggle } from '@/components/ui';
import type { SimulationProps } from '../types';
import { pitch as pitchOf, profileAt, profilesAtTime, rateForPitch, scanSummary, type Point3, type ScanParams, type Shape } from '@/lib/sim/laser';
import { fmt } from '@/lib/sim/common';
import { formatBitRate, formatDuration } from '@/lib/units';
import { prefersReducedMotion, useAnimationLoop } from '@/lib/sim/motion';
import CloudCanvas from './CloudCanvas';
import ProfilePlot from './ProfilePlot';

const MAX_PROFILES = 2000;
const SHAPES: { value: Shape; label: string }[] = [
  { value: 'box', label: 'Box (60 × 40 × 20 mm)' },
  { value: 'cylinder', label: 'Cylinder lying across (Ø 50 mm)' },
  { value: 'wedge', label: 'Wedge / ramp (0 → 30 mm)' },
  { value: 'step', label: 'Step block (10 / 25 mm)' },
];

export default function LaserProfile({ embedded }: SimulationProps) {
  const [shape, setShape] = useState<Shape>('box');
  const [speed, setSpeed] = useState(100);
  const [link, setLink] = useState<'rate' | 'pitch'>('rate');
  const [rateIn, setRateIn] = useState(100);
  const [pitchIn, setPitchIn] = useState(1);
  const [scanLength, setScanLength] = useState(100);
  const [nPts, setNPts] = useState(81);
  const [occlusion, setOcclusion] = useState(false);
  const [angle, setAngle] = useState(30);
  const [bpp, setBpp] = useState(2);
  const [playSpeed, setPlaySpeed] = useState(0.5);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [t, setT] = useState(0);
  const [yaw, setYaw] = useState(-35);
  const [tilt, setTilt] = useState(55);

  const rate = link === 'rate' ? rateIn : rateForPitch(speed, pitchIn);
  const s: ScanParams = { shape, speed, rate: Number.isFinite(rate) ? rate : 0, scanLength, pointsPerProfile: nPts, occlusion, angleDeg: angle, bytesPerPoint: bpp };
  const sum = scanSummary(s);
  const p = pitchOf(speed, s.rate);
  const collected = s.rate > 0 ? profilesAtTime(s, t) : 0;
  const shown = Math.min(collected, MAX_PROFILES);
  const finished = Number.isFinite(sum.profiles) && collected >= sum.profiles;

  // Incremental profile cache (occlusion checks are not free).
  const cache = useRef<{ key: string; list: Point3[][] }>({ key: '', list: [] });
  const key = JSON.stringify([shape, p, nPts, occlusion, angle]);
  if (cache.current.key !== key) cache.current = { key, list: [] };
  const list = cache.current.list;
  while (list.length < shown) list.push(profileAt(s, Number.isFinite(p) ? list.length * p : 0));
  const profiles = list.slice(0, shown);
  const laserX = shown > 0 && Number.isFinite(p) ? (shown - 1) * p : null;

  const tRef = useRef(t);
  tRef.current = t;
  useAnimationLoop(playing, (dt) => {
    const nt = tRef.current + dt * playSpeed;
    const done = (Number.isFinite(sum.scanTime) && nt >= sum.scanTime) || profilesAtTime(s, nt) >= MAX_PROFILES || s.rate <= 0;
    setT(done && Number.isFinite(sum.scanTime) ? sum.scanTime : nt);
    if (done) setPlaying(false);
  });
  const reset = () => {
    setT(0);
    setPlaying(false);
  };
  const complete = () => {
    setPlaying(false);
    setT(Number.isFinite(sum.scanTime) ? sum.scanTime : (MAX_PROFILES - 1) / Math.max(1e-9, s.rate));
  };

  return (
    <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[300px_minmax(0,1fr)]')}>
      <Card title="Controls">
        <div className={clsx('grid gap-3', embedded && 'sm:grid-cols-2 lg:grid-cols-3')}>
          <SelectField label="Object" value={shape} onChange={(v) => { setShape(v as Shape); reset(); }} options={SHAPES} />
          <Slider label="Conveyor speed v" value={speed} onChange={setSpeed} min={0} max={1000} step={5} unit="mm/s" />
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted">Set by</span>
            <Segmented label="Profile spacing input" value={link} onChange={(v) => { if (v === 'pitch') setPitchIn(Number.isFinite(p) && p > 0 ? Math.min(10, Math.max(0.05, p)) : 1); else setRateIn(Math.min(5000, Math.max(1, s.rate || 1))); setLink(v); }} options={[{ value: 'rate', label: 'Profile rate' }, { value: 'pitch', label: 'Pitch' }]} />
          </div>
          {link === 'rate' ? (
            <Slider label="Profile rate fs" value={rateIn} onChange={setRateIn} min={1} max={5000} step={1} unit="Hz" />
          ) : (
            <Slider label="Pitch p" value={pitchIn} onChange={setPitchIn} min={0.05} max={10} step={0.05} unit="mm" />
          )}
          <Slider label="Scan length" value={scanLength} onChange={setScanLength} min={20} max={200} step={5} unit="mm" />
          <Slider label="Points per profile" value={nPts} onChange={setNPts} min={5} max={200} step={1} />
          <Slider label="Bytes per point" value={bpp} onChange={setBpp} min={1} max={12} step={1} unit="B" />
          <Toggle label="Simulate camera occlusion" checked={occlusion} onChange={setOcclusion} />
          {occlusion && <Slider label="Triangulation angle" value={angle} onChange={setAngle} min={5} max={60} step={1} unit="°" />}
          <Slider label="Playback speed" value={playSpeed} onChange={setPlaySpeed} min={0.05} max={2} step={0.05} unit="×" />
          <Slider label="Yaw" value={yaw} onChange={setYaw} min={-180} max={180} step={1} unit="°" />
          <Slider label="Tilt" value={tilt} onChange={setTilt} min={0} max={90} step={1} unit="°" />
        </div>
      </Card>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => { if (finished) setT(0); setPlaying(!playing); }} disabled={s.rate <= 0}>
            {playing ? <Pause size={15} /> : <Play size={15} />} {playing ? 'Pause' : 'Play'}
          </Button>
          <Button onClick={reset}><RotateCcw size={15} /> Reset</Button>
          <Button onClick={complete} disabled={s.rate <= 0}><SkipForward size={15} /> Complete scan</Button>
          <span className="font-mono text-xs text-muted">t = {fmt(t, 4)} s · x = {laserX === null ? '—' : fmt(laserX, 4)} mm</span>
        </div>
        <CloudCanvas profiles={profiles} scanLength={scanLength} laserX={laserX} yaw={yaw} tilt={tilt} onRotate={(dy, dt) => { setYaw((v) => ((v + dy + 540) % 360) - 180); setTilt((v) => Math.max(0, Math.min(90, v - dt))); }} label={`Point cloud with ${profiles.length} profiles; drag to rotate`} />
        <div className="flex flex-wrap gap-2">
          {speed === 0 && <Badge tone="warn">Zero speed: every profile measures the same line — no 3D data is built up</Badge>}
          {s.rate <= 0 && <Badge tone="bad">No profile rate (speed 0 in pitch mode)</Badge>}
          {p > 2 && <Badge tone="warn">Coarse pitch: features shorter than {fmt(p, 3)} mm along x can be missed</Badge>}
          {collected > MAX_PROFILES && <Badge tone="info">Display capped at {MAX_PROFILES} profiles</Badge>}
          {finished && <Badge tone="ok">Scan complete</Badge>}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Pitch p = v/fs" value={fmt(sum.pitch, 4)} unit="mm" />
          <Stat label="Profile rate" value={fmt(s.rate, 5)} unit="Hz" />
          <Stat label="Profiles collected" value={`${collected} / ${Number.isFinite(sum.profiles) ? sum.profiles : '∞'}`} />
          <Stat label="Points (total scan)" value={Number.isFinite(sum.points) ? fmt(sum.points, 6) : '∞'} />
          <Stat label="Lateral spacing" value={fmt(sum.lateralSpacing, 4)} unit="mm" />
          <Stat label="Points/s" value={fmt(sum.pointsPerSecond, 5)} />
          <Stat label="Data rate" value={formatBitRate(sum.bytesPerSecond * 8)} hint={`${fmt(sum.bytesPerSecond / 1e6, 4)} MB/s`} />
          <Stat label="Scan time" value={formatDuration(sum.scanTime)} />
        </div>
        <Card title="Latest profile">
          <ProfilePlot profile={profiles[profiles.length - 1] ?? []} expected={profiles.length ? nPts : 0} />
        </Card>
        <Card title="Model">
          <div className="grid gap-1 text-sm text-ink sm:grid-cols-2">
            <TeX block>{String.raw`p=\frac{v}{f_s},\qquad N_{profiles}=\left\lfloor\frac{L}{p}\right\rfloor+1`}</TeX>
            <TeX block>{String.raw`\dot{D}=f_s\cdot N_{pts}\cdot b,\qquad \text{shadow}\approx h\tan\theta`}</TeX>
          </div>
        </Card>
      </div>
    </div>
  );
}
