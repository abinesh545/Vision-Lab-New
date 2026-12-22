import clsx from 'clsx';
import { toBin, toHex, type PixelFormat } from '@/lib/pixelFormats';
import { channelNames } from '@/lib/image/raw';
import { ownerColor } from './formats';

/** Logical pixel grid: coordinates and values in decimal / hex / binary. */
export default function PixelGrid({ w, h, fmt, samples, sel, onSelect }: {
  w: number;
  h: number;
  fmt: PixelFormat;
  samples: number[];
  sel: number;
  onSelect: (p: number) => void;
}) {
  const spp = fmt.channels;
  const names = channelNames(fmt);
  const bits = fmt.validBits;
  const hexW = Math.ceil(bits / 4);
  return (
    <div className="overflow-x-auto">
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${w}, minmax(${spp > 1 ? 74 : 92}px, 1fr))` }} role="grid" aria-label="Pixel values">
        {Array.from({ length: h }, (_, y) => (
          <div key={y} role="row" className="contents">
            {Array.from({ length: w }, (_, x) => {
              const p = y * w + x;
              return (
                <button
                  key={x}
                  type="button"
                  role="gridcell"
                  aria-selected={p === sel}
                  onClick={() => onSelect(p)}
                  className={clsx('rounded border p-1 text-left font-mono text-[10px] leading-tight tabular-nums', p === sel ? 'border-accent ring-2 ring-accent' : 'border-line hover:bg-panel-2')}
                  style={{ boxShadow: `inset 4px 0 0 ${ownerColor(p, 0.9)}` }}
                >
                  <div className="pl-1 text-muted">
                    ({x},{y})
                  </div>
                  {Array.from({ length: spp }, (_, c) => {
                    const v = samples[p * spp + c];
                    return (
                      <div key={c} className="pl-1 text-ink">
                        {spp > 1 && <span className="text-muted">{names[c]} </span>}
                        {v} <span className="text-muted">{toHex(v, hexW)}</span>
                        {spp === 1 && <div className="text-[9px] text-muted">{toBin(v, bits)}</div>}
                      </div>
                    );
                  })}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
