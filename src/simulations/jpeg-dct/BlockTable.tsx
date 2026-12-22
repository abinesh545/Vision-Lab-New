import clsx from 'clsx';

/**
 * 8×8 numeric grid with a heat-map background. Signed data use accent for
 * positive and bad-red for negative values; unsigned data use a gray ramp.
 */
export default function BlockTable({ title, values, decimals = 0, mode = 'signed', scale, editable, onEdit, highlight, onHover, caption }: {
  title: string;
  values: ArrayLike<number>;
  decimals?: number;
  mode?: 'signed' | 'pixel';
  scale?: number;
  editable?: boolean;
  onEdit?: (i: number, v: number) => void;
  highlight?: number | null;
  onHover?: (i: number | null) => void;
  caption?: React.ReactNode;
}) {
  const arr = Array.from(values);
  const s = scale ?? Math.max(1e-9, ...arr.map(Math.abs));
  return (
    <figure className="min-w-0">
      <figcaption className="mb-1 text-xs font-semibold text-ink">{title}</figcaption>
      <div className="grid grid-cols-8 gap-px overflow-hidden rounded border border-line bg-line" role="table" aria-label={title} onMouseLeave={() => onHover?.(null)}>
        {arr.map((v, i) => {
          const bg =
            mode === 'pixel'
              ? `rgb(${Math.round(v)}, ${Math.round(v)}, ${Math.round(v)})`
              : v === 0
                ? 'var(--panel)'
                : `color-mix(in srgb, ${v > 0 ? 'var(--accent)' : 'var(--bad)'} ${Math.round(Math.min(1, Math.abs(v) / s) * 70) + 8}%, var(--panel))`;
          const fg = mode === 'pixel' ? (v > 128 ? '#000' : '#fff') : 'var(--ink)';
          return (
            <div
              key={i}
              role="cell"
              onMouseEnter={() => onHover?.(i)}
              className={clsx('flex h-8 min-w-0 items-center justify-center font-mono text-[10px] tabular-nums sm:text-[11px]', highlight === i && 'outline outline-2 -outline-offset-2 outline-ink')}
              style={{ background: bg, color: fg }}
            >
              {editable ? (
                <input
                  type="number"
                  min={0}
                  max={255}
                  aria-label={`Pixel row ${Math.floor(i / 8)} column ${i % 8}`}
                  value={v}
                  onChange={(e) => {
                    const n = Math.round(Number(e.target.value));
                    if (Number.isFinite(n)) onEdit?.(i, Math.min(255, Math.max(0, n)));
                  }}
                  className="h-full w-full bg-transparent text-center font-mono text-[10px] [appearance:textfield] focus:bg-panel focus:text-ink focus:outline-none"
                  style={{ color: fg }}
                />
              ) : (
                v.toFixed(Math.abs(v) >= 100 ? 0 : decimals).replace(/^-0(\.0+)?$/, '0')
              )}
            </div>
          );
        })}
      </div>
      {caption && <p className="mt-1 text-[11px] text-muted">{caption}</p>}
    </figure>
  );
}
