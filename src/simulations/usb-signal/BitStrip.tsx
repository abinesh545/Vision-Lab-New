/** NRZ view of an 8b/10b bit stream with symbol boundaries and the running digital sum. */
export default function BitStrip({ stream, flipAt, start }: { stream: string; flipAt: number; start: number }) {
  const px = 12;
  const L = 44;
  const W = L + stream.length * px + 10;
  const H = 120;
  const hi = 20;
  const lo = 46;
  let d = `M${L},${stream[0] === '1' ? hi : lo}`;
  let sum = start;
  let rds = `M${L},${80 - sum * 6}`;
  for (let i = 0; i < stream.length; i++) {
    const y = stream[i] === '1' ? hi : lo;
    d += ` L${L + i * px},${y} L${L + (i + 1) * px},${y}`;
    sum += stream[i] === '1' ? 1 : -1;
    rds += ` L${L + (i + 1) * px},${80 - sum * 6}`;
  }
  if (!stream.length) return null;
  return (
    <div className="overflow-x-auto rounded-md border border-line bg-panel">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block" role="img" aria-label="Serial 8b/10b bit stream and running digital sum">
        <text x={4} y={36} fontSize={11} fill="var(--ink)">line</text>
        <text x={4} y={84} fontSize={11} fill="var(--muted)">Σ</text>
        {Array.from({ length: Math.ceil(stream.length / 10) + 1 }, (_, s) => (
          <line key={s} x1={L + s * 10 * px} x2={L + s * 10 * px} y1={10} y2={104} stroke="var(--line)" strokeWidth={1.5} />
        ))}
        {Array.from({ length: Math.ceil(stream.length / 10) }, (_, s) => (
          <line key={'h' + s} x1={L + (s * 10 + 6) * px} x2={L + (s * 10 + 6) * px} y1={14} y2={52} stroke="var(--grid)" strokeDasharray="2 2" />
        ))}
        {flipAt >= 0 && <rect x={L + flipAt * px} y={10} width={px} height={46} fill="var(--bad)" opacity={0.25} />}
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth={2} />
        {[-3, 0, 3].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - 10} y1={80 - v * 6} y2={80 - v * 6} stroke="var(--grid)" />
            <text x={L - 4} y={80 - v * 6 + 3} fontSize={9} textAnchor="end" fill="var(--muted)">{v > 0 ? `+${v}` : v}</text>
          </g>
        ))}
        <path d={rds} fill="none" stroke="var(--warn)" strokeWidth={1.5} />
        <text x={L} y={H - 4} fontSize={10} fill="var(--muted)">
          solid lines: symbol boundaries, dashed: 6b|4b split. Running digital sum stays within ±3 for valid 8b/10b (DC balance).
        </text>
      </svg>
    </div>
  );
}
