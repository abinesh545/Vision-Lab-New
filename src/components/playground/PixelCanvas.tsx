import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { eventToPixel } from './canvasUtils';

/** Small RGBA image magnified with nearest-neighbour rendering (for simulations). */
export default function PixelCanvas({ rgba, width, height, label, caption, onPick, className }: {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  label: string;
  caption?: React.ReactNode;
  onPick?: (x: number, y: number) => void;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !width || !height) return;
    c.width = width;
    c.height = height;
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  }, [rgba, width, height]);
  return (
    <figure className={clsx('min-w-0', className)}>
      <canvas
        ref={ref}
        role="img"
        aria-label={label}
        className={clsx('block h-auto w-full rounded border border-line bg-panel-2', onPick && 'cursor-crosshair')}
        style={{ imageRendering: 'pixelated', aspectRatio: `${width} / ${height}` }}
        onClick={(e) => {
          if (!onPick || !ref.current) return;
          const p = eventToPixel(e, ref.current, width, height);
          onPick(p.x, p.y);
        }}
      />
      <figcaption className="mt-1 text-xs text-muted">{caption ?? label}</figcaption>
    </figure>
  );
}
