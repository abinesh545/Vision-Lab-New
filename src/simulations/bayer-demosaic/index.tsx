import { useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Upload } from 'lucide-react';
import { Badge, Button, Card, Segmented, SelectField, Toggle } from '@/components/ui';
import PixelCanvas from '@/components/playground/PixelCanvas';
import { decodeBlob } from '@/components/playground/canvasUtils';
import { CFA_PATTERNS, DEMOSAIC_LABELS, cfaColor, reconstructionTaps, type CfaPattern, type Channel, type DemosaicMethod } from '@/lib/image/demosaic';
import { cfaToRGBA } from '@/lib/image/isp';
import { formatPsnr } from '@/lib/image/metrics';
import { makeColorScene } from '@/lib/image/synthetic';
import type { SimulationProps } from '../types';
import MosaicGrid from './MosaicGrid';
import SiteInspector from './SiteInspector';
import { METHODS, buildModel, grayRGBA, rgbToRGBA, rgbaToScene } from './model';

export default function BayerDemosaic({ embedded }: SimulationProps) {
  const [size, setSize] = useState(embedded ? 16 : 24);
  const [bits, setBits] = useState(8);
  const [captured, setCaptured] = useState<CfaPattern>('RGGB');
  const [decoded, setDecoded] = useState<CfaPattern>('RGGB');
  const [method, setMethod] = useState<DemosaicMethod>('bilinear');
  const [sel, setSel] = useState({ x: 5, y: 4 });
  const [letters, setLetters] = useState(true);
  const [upload, setUpload] = useState<{ data: Uint8ClampedArray; w: number; h: number; name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const scene = useMemo(() => (upload ? rgbaToScene(upload.data, upload.w, upload.h, size) : makeColorScene(size, size, 'bayer')), [upload, size]);
  const model = useMemo(() => buildModel(scene, size, bits, captured, decoded), [scene, size, bits, captured, decoded]);
  const s = { x: Math.min(sel.x, size - 1), y: Math.min(sel.y, size - 1) };
  const taps = useMemo(
    () => ([0, 1, 2] as Channel[]).filter((c) => c !== cfaColor(decoded, s.x, s.y)).flatMap((c) => reconstructionTaps(method, decoded, s.x, s.y, size, size, c)),
    [method, decoded, s.x, s.y, size],
  );
  const wrong = captured !== decoded;

  const views = [
    { key: 'truth', label: 'Ground truth (full RGB scene)', rgba: rgbToRGBA(model.truth, model.max) },
    { key: 'raw', label: 'RAW mosaic as gray (what the sensor delivers)', rgba: cfaToRGBA(model.raw, size, size, captured, model.max, false) },
    ...METHODS.map((m) => ({ key: m, label: `${DEMOSAIC_LABELS[m]} · PSNR ${formatPsnr(model.psnr[m])}`, rgba: rgbToRGBA(model.recon[m], model.max) })),
    { key: 'gray', label: `Grayscale of ${DEMOSAIC_LABELS[method].toLowerCase()} result (BT.601)`, rgba: grayRGBA(model.recon[method], model.max) },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <SelectField label="Captured CFA pattern" value={captured} onChange={(v) => setCaptured(v as CfaPattern)} options={CFA_PATTERNS.map((p) => ({ value: p, label: p }))} />
        <SelectField label="Decoder assumes" value={decoded} onChange={(v) => setDecoded(v as CfaPattern)} options={CFA_PATTERNS.map((p) => ({ value: p, label: p + (p === captured ? ' (correct)' : ' (wrong)') }))} />
        <SelectField label="Bit depth" value={String(bits)} onChange={(v) => setBits(Number(v))} options={[8, 10, 12].map((b) => ({ value: String(b), label: `${b}-bit (0…${2 ** b - 1})` }))} />
        <SelectField label="Grid size" value={String(size)} onChange={(v) => setSize(Number(v))} options={[12, 16, 24, 32].map((n) => ({ value: String(n), label: `${n}×${n}` }))} />
        <SelectField label="Inspector method" value={method} onChange={(v) => setMethod(v as DemosaicMethod)} options={METHODS.map((m) => ({ value: m, label: DEMOSAIC_LABELS[m] }))} />
        <div className="flex flex-col justify-end gap-2">
          <Button size="sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Use my image
          </Button>
          {upload && (
            <Button size="sm" variant="ghost" onClick={() => setUpload(null)}>
              Back to synthetic
            </Button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Use my image as scene"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              const r = await decodeBlob(f, 512 * 512).catch(() => null);
              if (r) setUpload({ data: r.data, w: r.width, h: r.height, name: f.name });
            }}
          />
        </div>
      </div>
      {upload && <p className="text-xs text-muted">Scene: centre square of “{upload.name}”, box-averaged to {size}×{size} (processed locally).</p>}
      {wrong && (
        <Badge tone="warn" className="text-xs">
          Wrong pattern: captured {captured}, decoded as {decoded}. Channels are swapped or mixed; look for colour casts and zipper artefacts.
        </Badge>
      )}

      <div className={clsx('grid gap-4', !embedded && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]')}>
        <Card
          title="Photosite mosaic (click a cell, or focus and use arrow keys)"
          actions={<Toggle label="Letters" checked={letters} onChange={setLetters} />}
        >
          <MosaicGrid raw={model.raw} size={size} max={model.max} pattern={captured} sel={s} onSelect={(x, y) => setSel({ x, y })} taps={taps} showLetters={letters && size <= 24} />
          <p className="mt-2 text-xs text-muted">
            Cell colour = the real filter, brightness = measured value. Solid accent outline = neighbour with positive weight, dashed red = negative
            weight (Malvar).
          </p>
        </Card>
        <Card title="Selected photosite">
          <SiteInspector model={model} sel={s} captured={captured} decoded={decoded} method={method} bits={bits} />
        </Card>
      </div>

      <Card title="Reconstruction vs ground truth">
        <div className="mb-3 flex flex-wrap gap-2">
          <Segmented label="Highlight method" value={method} onChange={setMethod} options={METHODS.map((m) => ({ value: m, label: DEMOSAIC_LABELS[m].split(' (')[0] }))} />
        </div>
        <div className={clsx('grid gap-3', embedded ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6')}>
          {views.map((v) => (
            <PixelCanvas key={v.key} rgba={v.rgba} width={size} height={size} label={v.label} onPick={(x, y) => setSel({ x, y })} className={v.key === method ? 'ring-2 ring-accent rounded' : undefined} />
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">
          PSNR uses peak {model.max} ({bits}-bit) over all three channels. Bilinear and nearest-neighbour blur or “zipper” sharp edges and create false
          colour on the fine stripes at the bottom; Malvar-He-Cutler uses the measured channel's local Laplacian to correct the estimate.
        </p>
      </Card>
    </div>
  );
}
