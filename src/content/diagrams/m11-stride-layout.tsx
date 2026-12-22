/**
 * m11 – Row stride and padding: a 3×4 RGB24 image stored with 4-byte row alignment.
 */
const ROWS = 4;
const CELL = 34;
const X0 = 70;
const Y0 = 50;
const CH = ['R', 'G', 'B'];
const CH_FILL = ['var(--bad)', 'var(--ok)', 'var(--info)'];

export default function M11StrideLayout() {
  return (
    <figure>
      <svg viewBox="0 0 560 300" className="w-full h-auto" role="img" aria-label="Memory layout of a 3 pixel wide RGB24 image: each row holds 9 bytes of pixel data followed by 3 padding bytes, so the stride is 12 bytes">
        <defs>
          <marker id="m11s-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
          </marker>
          <pattern id="m11s-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--muted)" strokeWidth="1.5" />
          </pattern>
        </defs>
        <text x={X0} y={20} fontSize={12} fill="var(--ink)">byte index within row →</text>
        {Array.from({ length: 12 }, (_, i) => (
          <text key={i} x={X0 + i * CELL + CELL / 2} y={40} fontSize={10} textAnchor="middle" fill="var(--muted)">{i}</text>
        ))}
        {Array.from({ length: ROWS }, (_, y) => (
          <g key={y}>
            <text x={X0 - 8} y={Y0 + y * (CELL + 10) + CELL / 2 + 4} fontSize={11} textAnchor="end" fill="var(--ink)">
              y={y} @{y * 12}
            </text>
            {Array.from({ length: 12 }, (_, i) => {
              const pad = i >= 9;
              const cx = X0 + i * CELL;
              const cy = Y0 + y * (CELL + 10);
              return (
                <g key={i}>
                  <rect x={cx} y={cy} width={CELL - 2} height={CELL} rx={3}
                    fill={pad ? 'url(#m11s-hatch)' : 'var(--panel-2)'}
                    stroke={pad ? 'var(--muted)' : CH_FILL[i % 3]} strokeWidth={pad ? 1 : 2} />
                  <text x={cx + CELL / 2 - 1} y={cy + 15} fontSize={10} textAnchor="middle" fill={pad ? 'var(--muted)' : CH_FILL[i % 3]}>
                    {pad ? 'pad' : CH[i % 3]}
                  </text>
                  {!pad && (
                    <text x={cx + CELL / 2 - 1} y={cy + 28} fontSize={9} textAnchor="middle" fill="var(--muted)">
                      x{Math.floor(i / 3)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        ))}
        {/* row bytes bracket */}
        <line x1={X0} y1={Y0 + 4 * (CELL + 10) + 4} x2={X0 + 9 * CELL - 2} y2={Y0 + 4 * (CELL + 10) + 4} stroke="var(--ink)" markerStart="url(#m11s-a)" markerEnd="url(#m11s-a)" />
        <text x={X0 + 4.5 * CELL} y={Y0 + 4 * (CELL + 10) + 20} fontSize={11} textAnchor="middle" fill="var(--ink)">row bytes = 3 px × 3 B = 9 B</text>
        <line x1={X0} y1={Y0 + 4 * (CELL + 10) + 30} x2={X0 + 12 * CELL - 2} y2={Y0 + 4 * (CELL + 10) + 30} stroke="var(--accent)" markerStart="url(#m11s-a)" markerEnd="url(#m11s-a)" />
        <text x={X0 + 6 * CELL} y={Y0 + 4 * (CELL + 10) + 46} fontSize={11} textAnchor="middle" fill="var(--accent)">stride = alignUp(9, 4) = 12 B → 3 padding bytes per row</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        A 3×4 RGB24 image with 4-byte row alignment (as in BMP). Each row starts at y × stride, not y × width × 3. Reading with stride 9 instead of 12 shifts every subsequent row by 3 more bytes and shears the picture.
      </figcaption>
    </figure>
  );
}
