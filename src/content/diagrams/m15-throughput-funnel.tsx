/** Nominal line rate → usable payload → design budget, for a USB 5Gbps link. */
const STAGES: { label: string; sub: string; mbs: number; color: string; kind: string }[] = [
  { label: 'Nominal line rate', sub: '5 Gbit/s ÷ 8', mbs: 625, color: 'var(--muted)', kind: 'verified spec' },
  { label: 'After 8b/10b line coding', sub: '× 8/10', mbs: 500, color: 'var(--info)', kind: 'calculated' },
  { label: 'After packets, flow control, host', sub: 'headers, link commands, scheduling', mbs: 380, color: 'var(--accent)', kind: 'estimate' },
  { label: 'Design budget (≈ 75 %)', sub: 'headroom for bursts, resends, jitter', mbs: 285, color: 'var(--ok)', kind: 'design rule' },
];

export default function ThroughputFunnel() {
  const x0 = 250;
  const scale = 0.6; // px per MB/s
  const rowH = 58;
  const top = 44;
  return (
    <figure>
      <svg viewBox="0 0 720 300" className="w-full h-auto" role="img" aria-label="Funnel from nominal USB 5Gbps line rate to usable payload throughput and design budget">
        <text x={360} y={24} textAnchor="middle" fontSize={14} fontWeight={600} fill="var(--ink)">
          USB 5Gbps: from the number on the box to bytes you can plan with
        </text>
        {STAGES.map((s, i) => {
          const y = top + i * rowH;
          const w = s.mbs * scale;
          return (
            <g key={s.label}>
              <text x={x0 - 10} y={y + 20} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--ink)">
                {s.label}
              </text>
              <text x={x0 - 10} y={y + 36} textAnchor="end" fontSize={10.5} fill="var(--muted)">
                {s.sub}
              </text>
              <rect x={x0} y={y + 8} width={w} height={32} rx={4} fill={s.color} opacity={0.85} />
              <text x={x0 + w + 8} y={y + 22} fontSize={12} fontWeight={600} fill="var(--ink)">
                {s.mbs} MB/s
              </text>
              <text x={x0 + w + 8} y={y + 37} fontSize={10} fill="var(--muted)">
                {s.kind}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Only the bottom two bars are comparable with a camera data rate. The 380 MB/s value is a representative estimate; real hosts range roughly 350–420 MB/s.
      </figcaption>
    </figure>
  );
}
