import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import clsx from 'clsx';
import { grayValue, type Luma } from '@/lib/image/color';
import type { Rect } from '@/lib/image/geometry';
import { drawToCanvas, eventToPixel, type RGBAImage } from './canvasUtils';

const hex2 = (v: number) => v.toString(16).toUpperCase().padStart(2, '0');

/**
 * Canvas showing an RGBA image at its native resolution (CSS-scaled to fit),
 * with a hover pixel inspector and optional ROI rectangle drawing.
 */
export default function InspectableCanvas({ image, luma, label, roiMode = false, roi, onRoi, pixelated, className }: {
  image: RGBAImage;
  luma: Luma;
  label: string;
  roiMode?: boolean;
  roi?: Rect | null;
  onRoi?: (r: Rect) => void;
  pixelated?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  useEffect(() => drawToCanvas(canvasRef.current, image), [image]);

  const px = (e: RPointerEvent) => eventToPixel(e, canvasRef.current!, image.width, image.height);
  const onMove = (e: RPointerEvent) => {
    const p = px(e);
    setHover(p);
    if (drag) setDrag({ ...drag, x1: p.x, y1: p.y });
  };
  const finish = () => {
    if (drag && onRoi) {
      const x = Math.min(drag.x0, drag.x1), y = Math.min(drag.y0, drag.y1);
      const w = Math.abs(drag.x1 - drag.x0) + 1, h = Math.abs(drag.y1 - drag.y0) + 1;
      if (w > 1 && h > 1) onRoi({ x, y, w, h });
    }
    setDrag(null);
  };
  const shown = drag
    ? { x: Math.min(drag.x0, drag.x1), y: Math.min(drag.y0, drag.y1), w: Math.abs(drag.x1 - drag.x0) + 1, h: Math.abs(drag.y1 - drag.y0) + 1 }
    : roi ?? null;

  let info: string | null = null;
  if (hover) {
    const i = 4 * (hover.y * image.width + hover.x);
    const [r, g, b, a] = [image.data[i], image.data[i + 1], image.data[i + 2], image.data[i + 3]];
    info = `(${hover.x}, ${hover.y})  RGBA ${r}, ${g}, ${b}, ${a}  gray ${grayValue(r, g, b, luma)}  #${hex2(r)}${hex2(g)}${hex2(b)}`;
  }

  return (
    <figure className={clsx('min-w-0', className)}>
      <div className="relative inline-block max-w-full align-top">
        <canvas
          ref={canvasRef}
          aria-label={label}
          role="img"
          className={clsx('block h-auto max-h-[70vh] max-w-full rounded border border-line bg-panel-2', roiMode ? 'cursor-crosshair touch-none' : 'cursor-default')}
          style={{ imageRendering: pixelated ? 'pixelated' : 'auto' }}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
          onPointerDown={(e) => {
            if (!roiMode) return;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            const p = px(e);
            setDrag({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
          }}
          onPointerUp={finish}
        />
        {shown && (
          <div
            className="pointer-events-none absolute border-2 border-dashed border-accent bg-accent/10"
            style={{
              left: `${(shown.x / image.width) * 100}%`,
              top: `${(shown.y / image.height) * 100}%`,
              width: `${(shown.w / image.width) * 100}%`,
              height: `${(shown.h / image.height) * 100}%`,
            }}
          />
        )}
      </div>
      <figcaption className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs text-muted">
        <span>
          {label} · {image.width}×{image.height}
        </span>
        <span className="font-mono tabular-nums text-ink" aria-live="polite">
          {info ?? (roiMode ? 'Drag to draw a ROI' : 'Hover to inspect pixels')}
        </span>
      </figcaption>
    </figure>
  );
}
