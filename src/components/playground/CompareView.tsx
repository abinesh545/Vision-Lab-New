import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { Button, Segmented, Slider } from '@/components/ui';
import type { Luma } from '@/lib/image/color';
import type { Rect } from '@/lib/image/geometry';
import InspectableCanvas from './InspectableCanvas';
import { canvasToBlob, downloadBlob, drawToCanvas, imageToCanvas, type RGBAImage } from './canvasUtils';

/** Original vs processed: side by side, or a wipe overlay with a slider. */
export default function CompareView({ original, processed, luma, roiMode, roi, onRoi, name }: {
  original: RGBAImage;
  processed: RGBAImage;
  luma: Luma;
  roiMode: boolean;
  roi: Rect | null;
  onRoi: (r: Rect) => void;
  name: string;
}) {
  const [mode, setMode] = useState<'side' | 'wipe'>('side');
  const [wipe, setWipe] = useState(50);
  const [jpegQ, setJpegQ] = useState(90);
  const aRef = useRef<HTMLCanvasElement>(null);
  const bRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (mode !== 'wipe') return;
    drawToCanvas(aRef.current, original);
    drawToCanvas(bRef.current, processed);
  }, [mode, original, processed]);
  const sameSize = original.width === processed.width && original.height === processed.height;

  const save = async (type: 'image/png' | 'image/jpeg') => {
    const blob = await canvasToBlob(imageToCanvas(processed), type, type === 'image/jpeg' ? jpegQ / 100 : undefined);
    if (blob) downloadBlob(blob, `${name.replace(/\.[^.]+$/, '')}-processed.${type === 'image/png' ? 'png' : 'jpg'}`);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Compare mode" value={mode} onChange={setMode} options={[{ value: 'side', label: 'Side by side' }, { value: 'wipe', label: 'Wipe overlay' }]} />
        <div className="flex flex-wrap items-end gap-2">
          <Button size="sm" onClick={() => save('image/png')}>
            <Download size={14} /> Save PNG
          </Button>
          <Button size="sm" onClick={() => save('image/jpeg')}>
            <Download size={14} /> Save JPEG (q {jpegQ})
          </Button>
          <div className="w-32">
            <Slider label="JPEG q" min={1} max={100} value={jpegQ} onChange={setJpegQ} />
          </div>
        </div>
      </div>
      {mode === 'side' ? (
        <div className="grid gap-3 md:grid-cols-2">
          <InspectableCanvas image={original} luma={luma} label="Original" roiMode={roiMode} roi={roi} onRoi={onRoi} />
          <InspectableCanvas image={processed} luma={luma} label="Processed" />
        </div>
      ) : (
        <div className="space-y-2">
          <div className="relative inline-block max-w-full">
            <canvas ref={aRef} className="block h-auto max-h-[70vh] max-w-full rounded border border-line" aria-label="Original (left of the wipe line)" />
            <canvas
              ref={bRef}
              className="absolute inset-0 h-full w-full rounded"
              style={{ clipPath: `inset(0 0 0 ${wipe}%)` }}
              aria-label="Processed (right of the wipe line)"
            />
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-accent" style={{ left: `${wipe}%` }} />
          </div>
          <Slider label="Wipe position (left = original, right = processed)" min={0} max={100} value={wipe} onChange={setWipe} unit="%" />
          {!sameSize && (
            <p className="text-xs text-warn">
              The processed image is {processed.width}×{processed.height} and is stretched to the original's {original.width}×{original.height} frame in
              this view.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
