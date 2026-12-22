import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { ArrowRight } from 'lucide-react';
import { Badge, Card, Stat } from '@/components/ui';
import PixelCanvas from '@/components/playground/PixelCanvas';
import { formatPsnr } from '@/lib/image/metrics';
import { makeColorScene } from '@/lib/image/synthetic';
import type { SimulationProps } from '../types';
import { CaptureControls, StageControls } from './Controls';
import { BITS, DEFAULT_CCM, VIGNETTE_K, runIsp, type IspParams } from './model';

const INITIAL: IspParams = {
  pattern: 'RGGB', illuminant: 'tungsten', noise: 12, injectHot: true, injectVignette: true,
  black: true, dpc: true, lsc: true, lscK: VIGNETTE_K, wb: true, wbMode: 'auto', gainR: 1.6, gainB: 2.2,
  method: 'bilinear', ccm: true, ccmM: DEFAULT_CCM.slice(), gamma: 'srgb', gammaValue: 2.2,
  nr: false, nrSigma: 0.8, sharpen: true, sharpAmount: 0.6, sharpSigma: 1,
};

export default function IspPipeline({ embedded }: SimulationProps) {
  const [p, setP] = useState<IspParams>(INITIAL);
  const [sel, setSel] = useState('sharpen');
  const W = embedded ? 128 : 160;
  const H = embedded ? 96 : 120;
  const scene = useMemo(() => makeColorScene(W, H, 'isp'), [W, H]);
  const res = useMemo(() => runIsp(scene, W, H, p), [scene, W, H, p]);
  const set = <K extends keyof IspParams>(k: K, v: IspParams[K]) => setP((o) => ({ ...o, [k]: v }));
  const stage = res.stages.find((s) => s.key === sel) ?? res.stages[res.stages.length - 1];

  return (
    <div className="space-y-4">
      <Card title="Pipeline (click a stage to enlarge)">
        <ol className="flex gap-2 overflow-x-auto pb-2" aria-label="ISP stages">
          {res.stages.map((s, i) => (
            <li key={s.key} className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setSel(s.key)}
                aria-pressed={sel === s.key}
                className={clsx('w-28 rounded-md border p-1 text-left transition-colors', sel === s.key ? 'border-accent bg-accent-soft/40' : 'border-line hover:bg-panel-2', s.enabled === false && 'opacity-50')}
              >
                <PixelCanvas rgba={s.rgba} width={W} height={H} label={s.title} caption={<span className="line-clamp-2 text-[10px] leading-tight text-ink">{s.title}</span>} />
                {s.enabled === false && <span className="text-[10px] text-warn">off</span>}
              </button>
              {i < res.stages.length - 1 && <ArrowRight size={14} className="text-muted" aria-hidden />}
            </li>
          ))}
        </ol>
      </Card>

      <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]')}>
        <Card title={`Stage: ${stage.title}`}>
          <PixelCanvas rgba={stage.rgba} width={W} height={H} label={stage.title} caption={stage.note} />
          <p className="mt-2 text-xs text-muted">
            Bayer stages are shown tinted by filter colour (each photosite carries a single value). After demosaicing every pixel has R, G and B.
          </p>
        </Card>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="PSNR vs ideal" value={formatPsnr(res.psnr)} hint="output vs sRGB render of the scene" />
            <Stat label="WB gains R / B" value={`${res.gains[0].toFixed(2)} / ${res.gains[2].toFixed(2)}`} />
            <Stat label="Defects injected" value={res.hot} />
            <Stat label="Defects corrected" value={res.defectsFixed} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <PixelCanvas rgba={res.ideal} width={W} height={H} label="Ideal (scene, sRGB)" />
            <PixelCanvas rgba={res.output} width={W} height={H} label="ISP output RGB" />
            <PixelCanvas rgba={res.gray} width={W} height={H} label="Output gray (BT.709)" />
          </div>
          <div className="flex flex-wrap gap-1">
            <Badge>{BITS}-bit RAW</Badge>
            <Badge>{W}×{H}</Badge>
            <Badge tone="info">recomputed live in the browser</Badge>
          </div>
        </div>
      </div>

      <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]')}>
        <CaptureControls p={p} set={set} />
        <StageControls p={p} set={set} />
      </div>
      <p className="text-xs text-muted">
        Try: switch off black-level subtraction (washed-out blacks), defect correction (bright dots), lens shading (dark corners), white balance
        (tungsten cast), CCM (dull colours) or gamma (dark, linear image). Order matters: white balance and shading operate on linear RAW data
        before demosaicing; gamma is applied once, near the end.
      </p>
    </div>
  );
}
