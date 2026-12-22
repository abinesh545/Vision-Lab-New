/**
 * m11 – Four ways to store two 12-bit pixels P0 = 0xABC, P1 = 0x123.
 */
interface Row {
  label: string;
  bytes: { v: string; note: string }[];
}

const ROWS: Row[] = [
  {
    label: 'Mono12 (16-bit LE container)',
    bytes: [
      { v: 'BC', note: 'P0[7:0]' },
      { v: '0A', note: '0000 P0[11:8]' },
      { v: '23', note: 'P1[7:0]' },
      { v: '01', note: '0000 P1[11:8]' },
    ],
  },
  {
    label: 'Mono12p (PFNC, LSB-first)',
    bytes: [
      { v: 'BC', note: 'P0[7:0]' },
      { v: '3A', note: 'P1[3:0] P0[11:8]' },
      { v: '12', note: 'P1[11:4]' },
    ],
  },
  {
    label: 'RAW12 (MIPI CSI-2)',
    bytes: [
      { v: 'AB', note: 'P0[11:4]' },
      { v: '12', note: 'P1[11:4]' },
      { v: '3C', note: 'P1[3:0] P0[3:0]' },
    ],
  },
  {
    label: 'Mono12Packed (GigE legacy)',
    bytes: [
      { v: 'AB', note: 'P0[11:4]' },
      { v: '3C', note: 'P1[3:0] P0[3:0]' },
      { v: '12', note: 'P1[11:4]' },
    ],
  },
];

export default function M11PackingLayouts() {
  const bw = 88;
  return (
    <figure>
      <svg viewBox="0 0 600 290" className="w-full h-auto" role="img" aria-label="Byte layouts of two 12-bit pixels in unpacked 16-bit, PFNC packed, MIPI RAW12 and GigE legacy packed formats">
        <text x={10} y={22} fontSize={12} fill="var(--ink)">Two 12-bit samples: P0 = 0xABC (2748), P1 = 0x123 (291)</text>
        {ROWS.map((r, i) => {
          const y = 45 + i * 60;
          return (
            <g key={r.label}>
              <text x={10} y={y + 24} fontSize={11} fill="var(--ink)">{r.label}</text>
              {r.bytes.map((b, k) => (
                <g key={k}>
                  <rect x={220 + k * (bw + 6)} y={y} width={bw} height={38} rx={4}
                    fill="var(--panel-2)" stroke={r.bytes.length === 4 && (k === 1 || k === 3) ? 'var(--muted)' : 'var(--accent)'} strokeWidth={1.5} />
                  <text x={220 + k * (bw + 6) + bw / 2} y={y + 17} fontSize={13} textAnchor="middle" fontFamily="monospace" fill="var(--ink)">0x{b.v}</text>
                  <text x={220 + k * (bw + 6) + bw / 2} y={y + 31} fontSize={9} textAnchor="middle" fontFamily="monospace" fill="var(--muted)">{b.note}</text>
                  <text x={220 + k * (bw + 6) + bw / 2} y={y - 3} fontSize={9} textAnchor="middle" fill="var(--muted)">byte {k}</text>
                </g>
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        The same two 12-bit pixels stored four ways. The unpacked container costs 4 bytes; the three packed variants cost 3 bytes but put the bits in different places, so a decoder for one silently produces garbage on the others.
      </figcaption>
    </figure>
  );
}
