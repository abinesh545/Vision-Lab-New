/**
 * m08 — The four Bayer 2x2 phases and the colour-filter position in the pixel stack.
 */
const COLORS: Record<string, string> = { R: 'var(--bad)', G: 'var(--ok)', B: 'var(--info)' };

const PATTERNS: { name: string; tile: string[] }[] = [
  { name: 'RGGB', tile: ['R', 'G', 'G', 'B'] },
  { name: 'BGGR', tile: ['B', 'G', 'G', 'R'] },
  { name: 'GBRG', tile: ['G', 'B', 'R', 'G'] },
  { name: 'GRBG', tile: ['G', 'R', 'B', 'G'] },
];

function Mosaic({ x, y, tile, name }: { x: number; y: number; tile: string[]; name: string }) {
  const s = 26;
  const cells = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const ch = tile[(r % 2) * 2 + (c % 2)];
      const first = r < 2 && c < 2;
      cells.push(
        <g key={`${r}-${c}`}>
          <rect x={x + c * s} y={y + r * s} width={s} height={s} fill={COLORS[ch]} opacity={first ? 0.75 : 0.3} stroke="var(--ink)" strokeWidth={first ? 1.2 : 0.4} />
          <text x={x + c * s + s / 2} y={y + r * s + 17} textAnchor="middle" fontSize="11" fill="var(--ink)" fontWeight={first ? 700 : 400}>{ch}</text>
        </g>,
      );
    }
  return (
    <g>
      {cells}
      <text x={x + 2 * s} y={y + 4 * s + 16} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink)">{name}</text>
    </g>
  );
}

export default function M08BayerPatterns() {
  return (
    <figure className="my-6">
      <svg viewBox="0 0 760 360" className="w-full h-auto" role="img" aria-label="Four Bayer phases RGGB, BGGR, GBRG and GRBG shown as 4 by 4 mosaics with the defining top-left 2 by 2 tile highlighted, plus a cross-section of three photosites showing microlens above colour filter above photodiode">
        <text x="250" y="20" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">The four Bayer phases (named by the top-left 2×2 tile)</text>
        {PATTERNS.map((p, i) => (
          <Mosaic key={p.name} x={20 + i * 122} y={36} tile={p.tile} name={p.name} />
        ))}
        <text x="250" y="190" textAnchor="middle" fontSize="11" fill="var(--muted)">Shift the read-out origin by one column: RGGB → GRBG; by one row: RGGB → GBRG; by both: RGGB → BGGR.</text>

        {/* stack cross-section */}
        <text x="250" y="222" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">Where the filter sits (cross-section of one row: R G R)</text>
        {['R', 'G', 'R'].map((ch, i) => {
          const x = 120 + i * 90;
          return (
            <g key={i}>
              <path d={`M ${x} 262 Q ${x + 40} 226 ${x + 80} 262 Z`} fill="var(--panel-2)" stroke="var(--accent)" />
              <rect x={x} y="262" width="80" height="16" fill={COLORS[ch]} opacity="0.55" stroke="var(--ink)" strokeWidth="0.6" />
              <text x={x + 40} y="274" textAnchor="middle" fontSize="10" fill="var(--ink)">{ch} filter</text>
              <rect x={x} y="278" width="80" height="50" fill="var(--panel-2)" stroke="var(--ink)" strokeWidth="0.6" />
              <rect x={x + 12} y="286" width="56" height="30" rx="4" fill="var(--info)" opacity="0.2" stroke="var(--info)" strokeDasharray="3 2" />
              <text x={x + 40} y="305" textAnchor="middle" fontSize="10" fill="var(--ink)">photodiode</text>
              <text x={x + 40} y="344" textAnchor="middle" fontSize="10" fill="var(--muted)">1 ADC sample</text>
            </g>
          );
        })}
        <text x="400" y="250" fontSize="11" fill="var(--ink)">← microlens (top)</text>
        <text x="400" y="274" fontSize="11" fill="var(--ink)">← colour filter (below lens, above silicon)</text>
        <text x="400" y="306" fontSize="11" fill="var(--ink)">← silicon photodiode: counts electrons only,</text>
        <text x="416" y="320" fontSize="11" fill="var(--ink)">it has no idea which colour they came from</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Each photosite sits under exactly one filter and produces exactly one number. Colour is reconstructed later by demosaicing.
      </figcaption>
    </figure>
  );
}
