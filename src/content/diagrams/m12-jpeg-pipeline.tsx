/**
 * m12 – Baseline JPEG encoder pipeline, marking the lossy stages.
 */
interface Stage {
  label: string;
  sub: string;
  lossy: boolean;
}

const TOP: Stage[] = [
  { label: 'RGB', sub: '8 bit / channel', lossy: false },
  { label: 'YCbCr', sub: 'colour transform', lossy: false },
  { label: 'Subsample', sub: '4:2:0 / 4:2:2', lossy: true },
  { label: '8×8 blocks', sub: 'level shift −128', lossy: false },
];
const BOTTOM: Stage[] = [
  { label: 'DCT', sub: '64 coefficients', lossy: false },
  { label: 'Quantise', sub: 'round(F / Q)', lossy: true },
  { label: 'Zig-zag', sub: 'low → high freq.', lossy: false },
  { label: 'RLE + Huffman', sub: 'entropy coding', lossy: false },
];

function Box({ s, x, y }: { s: Stage; x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={112} height={54} rx={6} fill="var(--panel-2)"
        stroke={s.lossy ? 'var(--warn)' : 'var(--accent)'} strokeWidth={s.lossy ? 2.5 : 1.5} />
      <text x={x + 56} y={y + 23} fontSize={12} textAnchor="middle" fill="var(--ink)">{s.label}</text>
      <text x={x + 56} y={y + 40} fontSize={10} textAnchor="middle" fill={s.lossy ? 'var(--warn)' : 'var(--muted)'}>{s.sub}</text>
    </g>
  );
}

export default function M12JpegPipeline() {
  const xs = [20, 160, 300, 440];
  return (
    <figure>
      <svg viewBox="0 0 580 250" className="w-full h-auto" role="img" aria-label="JPEG encoder pipeline: RGB to YCbCr, chroma subsampling, 8 by 8 blocks, DCT, quantisation, zig-zag scan, run-length and Huffman coding. Subsampling and quantisation are the lossy stages">
        <defs>
          <marker id="m12j-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
        {TOP.map((s, i) => <Box key={s.label} s={s} x={xs[i]} y={20} />)}
        {BOTTOM.map((s, i) => <Box key={s.label} s={s} x={xs[i]} y={130} />)}
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <line x1={xs[i] + 112} y1={47} x2={xs[i + 1] - 2} y2={47} stroke="var(--ink)" markerEnd="url(#m12j-a)" />
            <line x1={xs[i] + 112} y1={157} x2={xs[i + 1] - 2} y2={157} stroke="var(--ink)" markerEnd="url(#m12j-a)" />
          </g>
        ))}
        <path d="M496,74 L496,102 L76,102 L76,128" fill="none" stroke="var(--ink)" markerEnd="url(#m12j-a)" />
        <line x1={552} y1={184} x2={552} y2={214} stroke="var(--ink)" markerEnd="url(#m12j-a)" />
        <text x={552} y={232} fontSize={11} textAnchor="end" fill="var(--ink)">.jpg bitstream (SOI … EOI)</text>
        <rect x={20} y={212} width={14} height={10} fill="none" stroke="var(--warn)" strokeWidth={2.5} />
        <text x={40} y={221} fontSize={10} fill="var(--muted)">lossy stage (information discarded)</text>
        <rect x={20} y={230} width={14} height={10} fill="none" stroke="var(--accent)" strokeWidth={1.5} />
        <text x={40} y={239} fontSize={10} fill="var(--muted)">reversible up to rounding</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Baseline JPEG (ITU-T T.81). The DCT itself is invertible; information is thrown away by chroma subsampling and, above all, by quantisation. The decoder runs the same chain backwards.
      </figcaption>
    </figure>
  );
}
