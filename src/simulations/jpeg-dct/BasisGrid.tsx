import { useEffect, useRef } from 'react';
import { basisFunction } from '@/lib/image/dct';

/** The 64 DCT basis images (u horizontal, v vertical), 8×8 tiles of 8×8 pixels. Highlighted tile = hovered coefficient. */
export default function BasisGrid({ highlight, quantized }: { highlight: number | null; quantized: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const tile = 8, gap = 1, size = 8 * (tile + gap) + gap;
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    img.data.fill(128);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
    for (let v = 0; v < 8; v++)
      for (let u = 0; u < 8; u++) {
        const b = basisFunction(u, v);
        const mx = Math.max(...Array.from(b, Math.abs)) || 1;
        const dim = quantized[v * 8 + u] === 0;
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 8; x++) {
            let val = 128 + (b[y * 8 + x] / mx) * 127;
            if (dim) val = 128 + (val - 128) * 0.25;
            const px = gap + u * (tile + gap) + x, py = gap + v * (tile + gap) + y;
            const o = 4 * (py * size + px);
            img.data[o] = img.data[o + 1] = img.data[o + 2] = Math.round(val);
          }
      }
    ctx.putImageData(img, 0, 0);
  }, [quantized]);
  const hu = highlight != null ? highlight % 8 : -1, hv = highlight != null ? Math.floor(highlight / 8) : -1;
  return (
    <figure className="min-w-0">
      <div className="relative max-w-sm">
        <canvas ref={ref} className="block h-auto w-full rounded border border-line" style={{ imageRendering: 'pixelated' }} role="img" aria-label="64 DCT basis functions" />
        {highlight != null && (
          <div className="pointer-events-none absolute border-2 border-accent" style={{ left: `${(hu * 9 * 100) / 73}%`, top: `${(hv * 9 * 100) / 73}%`, width: `${(10 * 100) / 73}%`, height: `${(10 * 100) / 73}%` }} />
        )}
      </div>
      <figcaption className="mt-1 text-[11px] text-muted">
        Basis function (u, v): u = horizontal frequency (columns), v = vertical (rows). Faded tiles have a quantised coefficient of 0 and contribute nothing.
        {highlight != null && ` Hovered: (u ${hu}, v ${hv}).`}
      </figcaption>
    </figure>
  );
}
