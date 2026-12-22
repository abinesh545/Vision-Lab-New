import { useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Upload } from 'lucide-react';
import { Button, Card, SelectField, Slider, Stat, TeX, Toggle } from '@/components/ui';
import PixelCanvas from '@/components/playground/PixelCanvas';
import { decodeBlob } from '@/components/playground/canvasUtils';
import { toRGBA } from '@/lib/image/color';
import { ZIGZAG, processBlock, qualityScale } from '@/lib/image/dct';
import { psnrFromMse, formatPsnr } from '@/lib/image/metrics';
import { makeSampleImage } from '@/lib/image/synthetic';
import type { SimulationProps } from '../types';
import BasisGrid from './BasisGrid';
import BlockTable from './BlockTable';
import { PRESETS, extractBlock, grayToRGBA, rgbaToGraySource, type GraySource } from './source';
import ZigzagView from './ZigzagView';

const sampleSource = (): GraySource => {
  const img = makeSampleImage(160, 120, 2);
  return rgbaToGraySource(toRGBA(img), img.width, img.height);
};

export default function JpegDct({ embedded }: SimulationProps) {
  const [src, setSrc] = useState<GraySource>(sampleSource);
  const [blk, setBlk] = useState({ bx: 8, by: 5 });
  const [block, setBlock] = useState<number[]>(() => extractBlock(sampleSource(), 8, 5));
  const [quality, setQuality] = useState(50);
  const [edit, setEdit] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const r = useMemo(() => processBlock(block, quality), [block, quality]);
  const pick = (x: number, y: number) => {
    const b = { bx: Math.floor(x / 8), by: Math.floor(y / 8) };
    setBlk(b);
    setBlock(extractBlock(src, b.bx, b.by));
  };
  const srcRGBA = useMemo(() => grayToRGBA(src, blk), [src, blk]);
  const maxCoef = Math.max(1, ...Array.from(r.coef, Math.abs));
  const grid = clsx('grid gap-4', embedded ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-4');

  return (
    <div className="space-y-4">
      <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]')}>
        <Card title="Pick an 8×8 block (click the image)">
          <PixelCanvas rgba={srcRGBA} width={src.width} height={src.height} label="Source image (luma)" onPick={pick} caption={`Block (${blk.bx}, ${blk.by}) at x ${blk.bx * 8}, y ${blk.by * 8}`} />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => fileRef.current?.click()}><Upload size={14} /> Use my image</Button>
            <Button size="sm" variant="ghost" onClick={() => { const s = sampleSource(); setSrc(s); setBlock(extractBlock(s, blk.bx, blk.by)); }}>Sample</Button>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Use my image" onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              const d = await decodeBlob(f, 320 * 240).catch(() => null);
              if (!d) return;
              const s = rgbaToGraySource(d.data, d.width, d.height);
              setSrc(s);
              setBlk({ bx: 0, by: 0 });
              setBlock(extractBlock(s, 0, 0));
            }} />
          </div>
        </Card>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="col-span-2">
              <Slider label="JPEG quality" min={1} max={100} value={quality} onChange={setQuality} format={(q) => `${q} (scale ${qualityScale(q).toFixed(0)} %)`} />
            </div>
            <SelectField label="Preset block" value="" onChange={(k) => k && setBlock(PRESETS[k].make())} options={[{ value: '', label: 'Choose…' }, ...Object.entries(PRESETS).map(([k, p]) => ({ value: k, label: p.label }))]} />
            <div className="flex items-end"><Toggle label="Edit pixel values" checked={edit} onChange={setEdit} /></div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Non-zero coefs" value={`${r.nonZero} / 64`} />
            <Stat label="DC coefficient" value={r.coef[0].toFixed(1)} hint={`= 8 × mean(shifted) = 8 × ${(r.shifted.reduce((a, b) => a + b, 0) / 64).toFixed(2)}`} />
            <Stat label="Block MSE" value={r.mse.toFixed(2)} />
            <Stat label="Block PSNR" value={formatPsnr(psnrFromMse(r.mse))} />
          </div>
          <TeX block>{String.raw`F(u,v)=\tfrac14 C(u)C(v)\sum_{x=0}^{7}\sum_{y=0}^{7}(f(x,y)-128)\cos\tfrac{(2x+1)u\pi}{16}\cos\tfrac{(2y+1)v\pi}{16},\quad C(0)=\tfrac{1}{\sqrt2}`}</TeX>
          <TeX block>{String.raw`Q_q=\Big\lfloor\tfrac{Q_{50}\cdot s+50}{100}\Big\rfloor\in[1,255],\qquad s=\begin{cases}5000/q & q<50\\ 200-2q & q\ge 50\end{cases}`}</TeX>
        </div>
      </div>

      <div className={grid}>
        <BlockTable title="1 · Input pixels f(x,y)" values={block} mode="pixel" editable={edit} onEdit={(i, v) => { const n = block.slice(); n[i] = v; setBlock(n); }} caption={edit ? 'Type values 0…255.' : 'Turn on “Edit pixel values” to type.'} />
        <BlockTable title="2 · Level shift f − 128" values={r.shifted} scale={128} />
        <BlockTable title="3 · DCT-II coefficients F(u,v)" values={r.coef} decimals={1} scale={maxCoef} highlight={hover} onHover={setHover} caption="Top-left = DC; right = higher horizontal, down = higher vertical frequency." />
        <BlockTable title={`4 · Quantisation table (q ${quality})`} values={r.table} mode="signed" scale={255} highlight={hover} onHover={setHover} caption="Standard luminance table (ITU-T T.81 Annex K), IJG-scaled, clamped 1…255." />
        <BlockTable title="5 · Quantised round(F / Q)" values={r.quantized} highlight={hover} onHover={setHover} />
        <BlockTable title="6 · Dequantised F̂ = q · Q" values={r.dequantized} scale={maxCoef} highlight={hover} onHover={setHover} />
        <BlockTable title="7 · Reconstruction IDCT + 128" values={r.reconstructed} mode="pixel" />
        <BlockTable title="8 · Error (reconstruction − input)" values={r.error} scale={Math.max(8, ...r.error.map(Math.abs))} caption={`max |error| = ${Math.max(...r.error.map(Math.abs))}`} />
      </div>

      <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-2')}>
        <Card title="Zig-zag scan and run-length coding">
          <ZigzagView zigzag={r.zigzag} rle={r.rle} hover={hover} onHover={setHover} order={ZIGZAG} />
        </Card>
        <Card title="The 64 DCT basis functions">
          <BasisGrid highlight={hover} quantized={r.quantized} />
        </Card>
      </div>
    </div>
  );
}
