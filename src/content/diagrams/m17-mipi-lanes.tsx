/**
 * MIPI CSI-2 over D-PHY: one port = one clock lane + N data lanes; C-PHY uses 3-wire trios.
 */
export default function M17MipiLanes() {
  const lane = (y: number, label: string, color: string, clock = false) => (
    <g key={label}>
      <line x1={190} y1={y - 5} x2={560} y2={y - 5} stroke={color} strokeWidth={2} />
      <line x1={190} y1={y + 5} x2={560} y2={y + 5} stroke={color} strokeWidth={2} strokeDasharray={clock ? undefined : '0'} />
      <text x={375} y={y - 10} textAnchor="middle" fontSize={10.5} fill="var(--muted)">{label}</text>
    </g>
  );
  return (
    <figure>
      <svg viewBox="0 0 760 330" className="w-full h-auto" role="img" aria-label="MIPI D-PHY port with one clock lane and four data lanes, compared with a C-PHY port of three trios">
        <rect x={30} y={30} width={150} height={180} rx={8} fill="var(--panel-2)" stroke="var(--ink)" strokeWidth={1.4} />
        <text x={105} y={110} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">Image sensor</text>
        <text x={105} y={128} textAnchor="middle" fontSize={10} fill="var(--muted)">CSI-2 transmitter</text>
        <rect x={570} y={30} width={160} height={180} rx={8} fill="var(--panel-2)" stroke="var(--ink)" strokeWidth={1.4} />
        <text x={650} y={110} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">SoC / FPGA / VPU</text>
        <text x={650} y={128} textAnchor="middle" fontSize={10} fill="var(--muted)">CSI-2 receiver</text>
        {lane(55, 'Clock lane (DDR clock, differential pair)', 'var(--warn)', true)}
        {lane(90, 'Data lane 0 (differential pair)', 'var(--accent)')}
        {lane(125, 'Data lane 1', 'var(--accent)')}
        {lane(160, 'Data lane 2', 'var(--accent)')}
        {lane(195, 'Data lane 3', 'var(--accent)')}
        <text x={375} y={232} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="var(--ink)">D-PHY: 1 port = 1 clock lane + 1…4 data lanes = up to 10 wires</text>

        <rect x={30} y={255} width={700} height={60} rx={8} fill="var(--panel)" stroke="var(--line)" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            {[0, 1, 2].map((k) => (
              <line key={k} x1={60 + i * 230} y1={272 + k * 8} x2={230 + i * 230} y2={272 + k * 8} stroke="var(--info)" strokeWidth={1.8} />
            ))}
            <text x={145 + i * 230} y={308} textAnchor="middle" fontSize={10} fill="var(--muted)">trio {i} (3 wires, embedded clock)</text>
          </g>
        ))}
        <text x={375} y={250} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="var(--info)">C-PHY: 1 port = 1…3 trios, no separate clock lane</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        A CSI-2 <em>port</em> is one logical link; its <em>lanes</em> are the physical pairs (D-PHY) or trios (C-PHY) that carry it. Pixel data are striped byte-by-byte across the data lanes.
      </figcaption>
    </figure>
  );
}
