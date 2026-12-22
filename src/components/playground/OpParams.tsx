import { NumberField, Segmented, SelectField, Slider, Toggle } from '@/components/ui';
import type { Op } from '@/lib/image/ops';

const num = (s: string, fallback: number) => (Number.isFinite(Number(s)) && s !== '' ? Number(s) : fallback);

/** Parameter controls for one pipeline operation. */
export default function OpParams({ op, onChange, inputSize }: { op: Op; onChange: (op: Op) => void; inputSize: { width: number; height: number } }) {
  switch (op.kind) {
    case 'grayscale':
    case 'sobel':
    case 'invert':
      return <p className="text-xs text-muted">No parameters{op.kind === 'grayscale' ? ' (uses the luma weights selected above)' : ''}.</p>;
    case 'threshold':
      return (
        <div className="space-y-2">
          <Segmented label="Threshold mode" value={op.mode} onChange={(mode) => onChange({ ...op, mode })} options={[{ value: 'otsu', label: 'Otsu (automatic)' }, { value: 'manual', label: 'Manual' }]} />
          {op.mode === 'manual' && <Slider label="Threshold T" min={0} max={255} value={op.value} onChange={(value) => onChange({ ...op, value })} />}
          <Toggle label="Invert (pixel ≤ T → 255)" checked={op.invert} onChange={(invert) => onChange({ ...op, invert })} />
        </div>
      );
    case 'adaptive':
      return (
        <div className="space-y-2">
          <Segmented label="Local mean" value={op.method} onChange={(method) => onChange({ ...op, method })} options={[{ value: 'mean', label: 'Mean' }, { value: 'gaussian', label: 'Gaussian' }]} />
          <Slider label="Block size" min={3} max={101} step={2} value={op.block} onChange={(block) => onChange({ ...op, block })} format={(v) => `${v}×${v}`} />
          <Slider label="C (subtracted from local mean)" min={-30} max={30} value={op.C} onChange={(C) => onChange({ ...op, C })} />
          <Toggle label="Invert" checked={op.invert} onChange={(invert) => onChange({ ...op, invert })} />
        </div>
      );
    case 'gaussian':
      return <Slider label="σ (px)" min={0.3} max={10} step={0.1} value={op.sigma} onChange={(sigma) => onChange({ ...op, sigma })} />;
    case 'median':
      return <Slider label="Kernel size k" min={3} max={15} step={2} value={op.k} onChange={(k) => onChange({ ...op, k })} format={(v) => `${v}×${v}`} />;
    case 'canny':
      return (
        <div className="space-y-2">
          <Slider label="Pre-blur σ" min={0} max={4} step={0.1} value={op.sigma} onChange={(sigma) => onChange({ ...op, sigma })} />
          <Slider label="Low threshold" min={0} max={600} value={op.low} onChange={(low) => onChange({ ...op, low })} />
          <Slider label="High threshold" min={0} max={600} value={op.high} onChange={(high) => onChange({ ...op, high })} />
          <p className="text-[11px] text-muted">Thresholds apply to the Sobel gradient magnitude (a full 0→255 step gives ≈1020).</p>
        </div>
      );
    case 'morph':
      return (
        <div className="space-y-2">
          <Segmented
            label="Morphological operation"
            value={op.op}
            onChange={(o) => onChange({ ...op, op: o })}
            options={[{ value: 'erode', label: 'Erode' }, { value: 'dilate', label: 'Dilate' }, { value: 'open', label: 'Open' }, { value: 'close', label: 'Close' }]}
          />
          <Slider label="Kernel size" min={3} max={21} step={2} value={op.size} onChange={(size) => onChange({ ...op, size })} format={(v) => `${v}×${v}`} />
          <Segmented label="Kernel shape" value={op.shape} onChange={(shape) => onChange({ ...op, shape })} options={[{ value: 'rect', label: 'Rectangle' }, { value: 'cross', label: 'Cross' }, { value: 'ellipse', label: 'Ellipse' }]} />
        </div>
      );
    case 'contours':
      return (
        <div className="space-y-2">
          <Segmented label="Connectivity" value={String(op.connectivity) as '4' | '8'} onChange={(v) => onChange({ ...op, connectivity: v === '4' ? 4 : 8 })} options={[{ value: '8', label: '8-connected' }, { value: '4', label: '4-connected' }]} />
          <Slider label="Minimum area" min={0} max={2000} step={5} value={op.minArea} onChange={(minArea) => onChange({ ...op, minArea })} unit="px" />
          <div className="flex flex-wrap gap-4">
            <Toggle label="Bounding boxes" checked={op.showBoxes} onChange={(showBoxes) => onChange({ ...op, showBoxes })} />
            <Toggle label="Centroids" checked={op.showCentroids} onChange={(showCentroids) => onChange({ ...op, showCentroids })} />
          </div>
        </div>
      );
    case 'crop':
      return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <NumberField label="x" value={op.x} min={0} step={1} onChange={(v) => onChange({ ...op, x: num(v, op.x) })} />
          <NumberField label="y" value={op.y} min={0} step={1} onChange={(v) => onChange({ ...op, y: num(v, op.y) })} />
          <NumberField label="width" value={op.w} min={1} step={1} onChange={(v) => onChange({ ...op, w: num(v, op.w) })} />
          <NumberField label="height" value={op.h} min={1} step={1} onChange={(v) => onChange({ ...op, h: num(v, op.h) })} />
        </div>
      );
    case 'resize':
      return (
        <div className="space-y-2">
          <Segmented label="Interpolation" value={op.method} onChange={(method) => onChange({ ...op, method })} options={[{ value: 'nearest', label: 'Nearest' }, { value: 'bilinear', label: 'Bilinear' }]} />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Width" value={op.width} min={1} max={8192} step={1} unit="px" onChange={(v) => onChange({ ...op, width: num(v, op.width) })} />
            <NumberField
              label="Height"
              value={op.keepAspect ? Math.max(1, Math.round((op.width * inputSize.height) / inputSize.width)) : op.height}
              min={1}
              max={8192}
              step={1}
              unit="px"
              onChange={(v) => onChange({ ...op, height: num(v, op.height), keepAspect: false })}
            />
          </div>
          <Toggle label="Keep aspect ratio" checked={op.keepAspect} onChange={(keepAspect) => onChange({ ...op, keepAspect })} />
          <SelectField
            label="Preset scale"
            value=""
            onChange={(s) => s && onChange({ ...op, width: Math.max(1, Math.round(inputSize.width * Number(s))), height: Math.max(1, Math.round(inputSize.height * Number(s))) })}
            options={[{ value: '', label: 'Choose…' }, ...[0.125, 0.25, 0.5, 2, 4].map((s) => ({ value: String(s), label: `${s}× of input` }))]}
          />
        </div>
      );
  }
}
