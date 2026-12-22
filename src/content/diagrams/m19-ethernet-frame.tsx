/**
 * Ethernet frame on the wire carrying a GVSP payload packet (standard, non-extended IDs).
 */
const fields: { label: string; bytes: string; w: number; kind: 'wire' | 'mac' | 'ip' | 'data' }[] = [
  { label: 'Preamble + SFD', bytes: '8', w: 70, kind: 'wire' },
  { label: 'Dst MAC', bytes: '6', w: 55, kind: 'mac' },
  { label: 'Src MAC', bytes: '6', w: 55, kind: 'mac' },
  { label: 'EtherType', bytes: '2', w: 55, kind: 'mac' },
  { label: 'IPv4 hdr', bytes: '20', w: 60, kind: 'ip' },
  { label: 'UDP hdr', bytes: '8', w: 55, kind: 'ip' },
  { label: 'GVSP hdr', bytes: '8', w: 60, kind: 'ip' },
  { label: 'Image data', bytes: '1464 or 8964', w: 190, kind: 'data' },
  { label: 'FCS (CRC-32)', bytes: '4', w: 70, kind: 'mac' },
  { label: 'IFG', bytes: '12', w: 50, kind: 'wire' },
];

const fill = { wire: 'var(--panel)', mac: 'var(--panel-2)', ip: 'var(--panel-2)', data: 'var(--panel-2)' } as const;
const stroke = { wire: 'var(--muted)', mac: 'var(--info)', ip: 'var(--warn)', data: 'var(--ok)' } as const;

export default function M19EthernetFrame() {
  let x = 20;
  const xs = fields.map((f) => {
    const s = x;
    x += f.w;
    return s;
  });
  const ipStart = xs[4];
  const ipEnd = xs[8];
  return (
    <figure>
      <svg viewBox="0 0 760 250" className="w-full h-auto" role="img" aria-label="Ethernet frame layout carrying a GigE Vision streaming packet: preamble, MAC header, IP, UDP and GVSP headers, image data, FCS and inter-frame gap">
        {fields.map((f, i) => (
          <g key={f.label}>
            <rect x={xs[i]} y={70} width={f.w} height={60} fill={fill[f.kind]} stroke={stroke[f.kind]} strokeWidth={1.6} strokeDasharray={f.kind === 'wire' ? '4 3' : undefined} />
            <text x={xs[i] + f.w / 2} y={96} textAnchor="middle" fontSize={10} fontWeight={600} fill="var(--ink)">{f.label}</text>
            <text x={xs[i] + f.w / 2} y={114} textAnchor="middle" fontSize={10} fill="var(--muted)">{f.bytes} B</text>
          </g>
        ))}
        {/* MTU bracket */}
        <path d={`M ${ipStart} 150 L ${ipStart} 160 L ${ipEnd} 160 L ${ipEnd} 150`} fill="none" stroke="var(--warn)" strokeWidth={1.5} />
        <text x={(ipStart + ipEnd) / 2} y={178} textAnchor="middle" fontSize={11} fill="var(--warn)">IP packet = MTU (1500 standard / 9000 jumbo)</text>
        {/* Frame bracket */}
        <path d={`M ${xs[1]} 55 L ${xs[1]} 45 L ${xs[9]} 45 L ${xs[9]} 55`} fill="none" stroke="var(--info)" strokeWidth={1.5} />
        <text x={(xs[1] + xs[9]) / 2} y={38} textAnchor="middle" fontSize={11} fill="var(--info)">Ethernet frame (MTU + 18 B: 14 B header + 4 B FCS)</text>
        <text x={380} y={210} textAnchor="middle" fontSize={11} fill="var(--ink)">Wire cost per packet = MTU + 38 B (8 preamble/SFD + 14 header + 4 FCS + 12 IFG)</text>
        <text x={380} y={230} textAnchor="middle" fontSize={11} fill="var(--ink)">Image bytes per packet = MTU − 36 B (20 IP + 8 UDP + 8 GVSP)</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Byte budget of one GVSP payload packet. Dashed fields occupy line time but are not part of the frame. Assumes IPv4 without options, no VLAN tag, standard (non-extended) GVSP header.
      </figcaption>
    </figure>
  );
}
