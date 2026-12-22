/** Four GigE cameras through a switch: 1 GbE uplink oversubscribed vs 10 GbE uplink. */
export default function MulticamTopology() {
  const cams = [0, 1, 2, 3];
  return (
    <figure>
      <svg viewBox="0 0 720 300" className="w-full h-auto" role="img" aria-label="Four GigE cameras at 92 MB/s each feeding a switch; a 1 GbE uplink is oversubscribed 3.2 to 1 while a 10 GbE uplink is at 32 percent">
        {cams.map((i) => {
          const y = 30 + i * 62;
          return (
            <g key={i}>
              <rect x={20} y={y} width={110} height={40} rx={6} fill="var(--panel-2)" stroke="var(--ink)" />
              <text x={75} y={y + 18} textAnchor="middle" fontSize={12} fill="var(--ink)">
                Camera {i + 1}
              </text>
              <text x={75} y={y + 32} textAnchor="middle" fontSize={10} fill="var(--muted)">
                2.3 MP Mono8 @ 40 fps
              </text>
              <line x1={130} y1={y + 20} x2={260} y2={150} stroke="var(--accent)" strokeWidth={2} />
              <text x={150} y={y + 14} fontSize={10} fill="var(--accent)">
                92.2 MB/s (80 %)
              </text>
            </g>
          );
        })}
        <rect x={260} y={115} width={110} height={70} rx={8} fill="var(--panel-2)" stroke="var(--ink)" strokeWidth={1.5} />
        <text x={315} y={145} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">
          Switch
        </text>
        <text x={315} y={163} textAnchor="middle" fontSize={10} fill="var(--muted)">
          Σ = 368.6 MB/s
        </text>

        <line x1={370} y1={135} x2={540} y2={70} stroke="var(--bad)" strokeWidth={3} />
        <text x={400} y={78} fontSize={11} fill="var(--bad)" fontWeight={600}>
          1 GbE uplink ≈ 115 MB/s
        </text>
        <text x={400} y={93} fontSize={11} fill="var(--bad)">
          368.6 / 115 = 3.2 : 1 → drops
        </text>
        <line x1={370} y1={165} x2={540} y2={230} stroke="var(--ok)" strokeWidth={6} />
        <text x={392} y={238} fontSize={11} fill="var(--ok)" fontWeight={600}>
          10 GbE uplink ≈ 1,150 MB/s
        </text>
        <text x={392} y={253} fontSize={11} fill="var(--ok)">
          368.6 / 1,150 = 32 % ✓
        </text>

        <rect x={540} y={40} width={160} height={60} rx={6} fill="var(--panel-2)" stroke="var(--bad)" />
        <text x={620} y={66} textAnchor="middle" fontSize={12} fill="var(--ink)">
          PC with 1 GbE NIC
        </text>
        <text x={620} y={84} textAnchor="middle" fontSize={10} fill="var(--bad)">
          lost packets, resends
        </text>
        <rect x={540} y={200} width={160} height={60} rx={6} fill="var(--panel-2)" stroke="var(--ok)" />
        <text x={620} y={226} textAnchor="middle" fontSize={12} fill="var(--ink)">
          PC with 10 GbE NIC
        </text>
        <text x={620} y={244} textAnchor="middle" fontSize={10} fill="var(--ok)">
          stagger bursts (GevSCFTD)
        </text>
        <text x={360} y={290} textAnchor="middle" fontSize={10.5} fill="var(--muted)">
          Usable-throughput figures are estimates; compute utilisation at every shared stage.
        </text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Each camera port is within budget, but the shared uplink is not: oversubscription, not the camera link, decides whether frames survive.
      </figcaption>
    </figure>
  );
}
