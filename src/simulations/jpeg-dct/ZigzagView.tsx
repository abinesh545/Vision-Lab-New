import clsx from 'clsx';
import { sizeCategory, type RleSymbol } from '@/lib/image/dct';

/** Zig-zag path, the 64 quantised values in scan order, and their (run, size)/amplitude symbols. */
export default function ZigzagView({ zigzag, rle, hover, onHover, order }: {
  zigzag: number[];
  rle: RleSymbol[];
  hover: number | null;
  onHover: (i: number | null) => void;
  order: number[];
}) {
  const pts = order.map((i) => `${(i % 8) * 10 + 5},${Math.floor(i / 8) * 10 + 5}`).join(' ');
  const hk = hover != null ? order.indexOf(hover) : -1;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start gap-4">
        <svg viewBox="0 0 80 80" className="h-32 w-32 shrink-0 rounded border border-line" role="img" aria-label="Zig-zag scan order over the 8 by 8 block">
          {order.map((i, k) => (
            <rect key={i} x={(i % 8) * 10} y={Math.floor(i / 8) * 10} width={10} height={10} fill={zigzag[k] !== 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke="var(--line)" strokeWidth={0.3} />
          ))}
          <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={0.8} />
          {hk >= 0 && <rect x={(hover! % 8) * 10} y={Math.floor(hover! / 8) * 10} width={10} height={10} fill="none" stroke="var(--ink)" strokeWidth={1.2} />}
        </svg>
        <p className="min-w-48 flex-1 text-xs text-muted">
          The scan visits low frequencies first, so the many zeros produced by quantising high frequencies form long runs at the end, which a single
          EOB (end of block) symbol replaces. Shaded cells are non-zero.
        </p>
      </div>
      <div className="flex flex-wrap gap-1" onMouseLeave={() => onHover(null)}>
        {zigzag.map((v, k) => (
          <span
            key={k}
            onMouseEnter={() => onHover(order[k])}
            title={`zig-zag index ${k} → (u ${order[k] % 8}, v ${Math.floor(order[k] / 8)})`}
            className={clsx('rounded px-1 font-mono text-[10px] tabular-nums', v ? 'bg-accent-soft text-ink' : 'bg-panel-2 text-muted', hk === k && 'ring-2 ring-ink')}
          >
            {v}
          </span>
        ))}
      </div>
      <div>
        <div className="mb-1 text-xs font-semibold text-ink">Entropy-coder symbols</div>
        <div className="flex flex-wrap gap-1 font-mono text-[11px]">
          <span className="rounded border border-line px-1.5 py-0.5">DC {zigzag[0]} (size {sizeCategory(zigzag[0])}, coded as difference to previous block)</span>
          {rle.map((s, i) => (
            <span key={i} className={clsx('rounded border px-1.5 py-0.5', s.kind === 'ac' ? 'border-line' : 'border-accent text-accent')}>
              {s.kind === 'ac' ? `(${s.run}/${s.size}) ${s.value}` : s.kind}
            </span>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-muted">
          AC symbol (run/size) value: run = zeros skipped, size = bits for the amplitude. ZRL = 16 zeros. {rle.length} AC symbols instead of 63 coefficients.
          Huffman coding of these symbols is not shown.
        </p>
      </div>
    </div>
  );
}
