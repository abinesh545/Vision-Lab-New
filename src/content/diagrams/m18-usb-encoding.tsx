/**
 * NRZI with bit stuffing (USB 2.0): 0 = transition, 1 = no transition; a 0 is stuffed after six 1s.
 */
export default function M18UsbEncoding() {
  // data bits including a run of seven 1s
  const data = [0, 1, 1, 1, 1, 1, 1, 1, 0, 1];
  // after stuffing: insert 0 after six consecutive 1s
  const stuffed: { b: number; stuffed?: boolean }[] = [];
  let ones = 0;
  for (const b of data) {
    stuffed.push({ b });
    ones = b === 1 ? ones + 1 : 0;
    if (ones === 6) {
      stuffed.push({ b: 0, stuffed: true });
      ones = 0;
    }
  }
  const w = 60;
  const x0 = 70;
  const hi = 150;
  const lo = 200;
  let level = 1; // idle J state modelled as high
  const pts: string[] = [`${x0},${level ? hi : lo}`];
  stuffed.forEach((s, i) => {
    const x = x0 + i * w;
    if (s.b === 0) {
      level = 1 - level;
      pts.push(`${x},${level ? lo : hi}`, `${x},${level ? hi : lo}`);
    }
    pts.push(`${x + w},${level ? hi : lo}`);
  });
  return (
    <figure>
      <svg viewBox="0 0 780 250" className="w-full h-auto" role="img" aria-label="NRZI encoding with bit stuffing: a zero bit causes a line transition, a one bit holds the level, and a stuffed zero follows six ones">
        <text x={10} y={40} fontSize={11} fill="var(--muted)">data</text>
        <text x={10} y={90} fontSize={11} fill="var(--muted)">on wire</text>
        <text x={10} y={180} fontSize={11} fill="var(--muted)">NRZI</text>
        {data.map((b, i) => (
          <text key={i} x={x0 + i * w + w / 2} y={40} textAnchor="middle" fontSize={14} fill="var(--ink)">{b}</text>
        ))}
        {stuffed.map((s, i) => (
          <g key={i}>
            <rect x={x0 + i * w + 2} y={70} width={w - 4} height={28} rx={4} fill={s.stuffed ? 'var(--warn)' : 'var(--panel-2)'} opacity={s.stuffed ? 0.35 : 1} stroke="var(--line)" />
            <text x={x0 + i * w + w / 2} y={90} textAnchor="middle" fontSize={14} fill="var(--ink)">{s.b}</text>
            <line x1={x0 + i * w} y1={115} x2={x0 + i * w} y2={225} stroke="var(--line)" strokeDasharray="2 4" />
          </g>
        ))}
        <polyline points={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth={2.5} />
        <text x={x0 + 7 * w + w / 2} y={62} textAnchor="middle" fontSize={10} fill="var(--warn)">stuffed 0</text>
        <text x={390} y={243} textAnchor="middle" fontSize={10.5} fill="var(--muted)">0 → level changes · 1 → level holds · after six 1s the transmitter inserts a 0 so the receiver PLL still sees an edge</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        USB 2.0 NRZI + bit stuffing. The receiver removes the stuffed bit; seven consecutive 1s on the wire is a bit-stuff error.
      </figcaption>
    </figure>
  );
}
