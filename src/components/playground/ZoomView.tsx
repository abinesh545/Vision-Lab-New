import { useEffect, useRef } from 'react';
import type { RGBAImage } from './canvasUtils';

/**
 * Nearest-neighbour magnified window of an image with the 8×8 JPEG block
 * grid (aligned to the image origin) drawn on top.
 */
export default function ZoomView({ image, cx, cy, win, label, grid = true }: { image: RGBAImage; cx: number; cy: number; win: number; label: string; grid?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scale = Math.max(2, Math.floor(256 / win));
  const x0 = Math.max(0, Math.min(image.width - win, cx - (win >> 1)));
  const y0 = Math.max(0, Math.min(image.height - win, cy - (win >> 1)));
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const size = win * scale;
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const out = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      const sy = Math.min(image.height - 1, y0 + Math.floor(y / scale));
      for (let x = 0; x < size; x++) {
        const sx = Math.min(image.width - 1, x0 + Math.floor(x / scale));
        const s = 4 * (sy * image.width + sx);
        const o = 4 * (y * size + x);
        out.data[o] = image.data[s];
        out.data[o + 1] = image.data[s + 1];
        out.data[o + 2] = image.data[s + 2];
        out.data[o + 3] = 255;
      }
    }
    ctx.putImageData(out, 0, 0);
    if (grid) {
      ctx.strokeStyle = 'rgba(255, 200, 0, 0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = Math.ceil(x0 / 8) * 8; gx <= x0 + win; gx += 8) {
        const px = (gx - x0) * scale + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, size);
      }
      for (let gy = Math.ceil(y0 / 8) * 8; gy <= y0 + win; gy += 8) {
        const py = (gy - y0) * scale + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(size, py);
      }
      ctx.stroke();
    }
  }, [image, x0, y0, win, scale, grid]);
  return (
    <figure className="min-w-0">
      <canvas ref={ref} className="h-auto w-full max-w-64 rounded border border-line" style={{ imageRendering: 'pixelated' }} aria-label={`${label}, zoomed ${scale}×`} role="img" />
      <figcaption className="mt-1 text-xs text-muted">
        {label} · x {x0}…{x0 + win - 1}, y {y0}…{y0 + win - 1} · {scale}×
      </figcaption>
    </figure>
  );
}
