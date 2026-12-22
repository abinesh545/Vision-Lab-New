/** Bytes per megapixel for common pixel formats (no padding, decimal MB). */
const ROWS: { name: string; bytes: number; note: string; color: string }[] = [
  { name: 'Mono8 / BayerRG8', bytes: 1, note: '1.00 MB', color: 'var(--ok)' },
  { name: 'Mono10p / BayerRG10p', bytes: 1.25, note: '1.25 MB', color: 'var(--ok)' },
  { name: 'Mono12p / BayerRG12p', bytes: 1.5, note: '1.50 MB', color: 'var(--ok)' },
  { name: 'YCbCr 4:2:2 (8-bit)', bytes: 2, note: '2.00 MB', color: 'var(--info)' },
  { name: 'Mono12 unpacked (16-bit)', bytes: 2, note: '2.00 MB (25 % padding)', color: 'var(--warn)' },
  { name: 'Mono16 / BayerRG16', bytes: 2, note: '2.00 MB', color: 'var(--info)' },
  { name: 'RGB24 (RGB8 / BGR8)', bytes: 3, note: '3.00 MB', color: 'var(--accent)' },
  { name: 'RGB48 (RGB16)', bytes: 6, note: '6.00 MB', color: 'var(--bad)' },
];

export default function FormatSizeBars() {
  const x0 = 210;
  const scale = 75; // px per byte/pixel
  const rowH = 30;
  const top = 40;
  return (
    <figure>
      <svg viewBox="0 0 720 320" className="w-full h-auto" role="img" aria-label="Bar chart of bytes per megapixel for common pixel formats">
        <text x={360} y={22} textAnchor="middle" fontSize={14} fill="var(--ink)" fontWeight={600}>
          Frame size per 1 MP (1,000,000 px) by pixel format
        </text>
        {[0, 1, 2, 3, 4, 5, 6].map((b) => (
          <g key={b}>
            <line x1={x0 + b * scale} x2={x0 + b * scale} y1={top - 6} y2={top + ROWS.length * rowH} stroke="var(--line)" strokeDasharray="3 3" />
            <text x={x0 + b * scale} y={top + ROWS.length * rowH + 16} textAnchor="middle" fontSize={11} fill="var(--muted)">
              {b} B/px
            </text>
          </g>
        ))}
        {ROWS.map((r, i) => {
          const y = top + i * rowH;
          return (
            <g key={r.name}>
              <text x={x0 - 8} y={y + 18} textAnchor="end" fontSize={12} fill="var(--ink)">
                {r.name}
              </text>
              <rect x={x0} y={y + 5} width={r.bytes * scale} height={rowH - 10} rx={3} fill={r.color} opacity={0.85} />
              <text x={x0 + r.bytes * scale + 6} y={y + 18} fontSize={11} fill="var(--muted)">
                {r.note}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Bytes per pixel = stored bits per pixel ÷ 8. Packed formats (green) carry only valid bits; unpacked 10/12-bit formats pad each sample to 16 bits.
      </figcaption>
    </figure>
  );
}
