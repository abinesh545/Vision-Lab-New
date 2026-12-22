/**
 * m16 – Storage data path and a 30-slot (one slot per day) retention ring buffer.
 * Left: cameras → RAM event buffer → NVMe hot tier → HDD RAID archive.
 * Right: ring of 30 daily segments; write pointer at the newest slot, the oldest
 * slot is deleted before it is overwritten.
 */
const CX = 590;
const CY = 158;
const R_OUT = 125;
const R_IN = 80;
const N = 30;
const NEWEST = 21; // index of the slot currently being written

function segPath(i: number): string {
  const a0 = (i / N) * 2 * Math.PI - Math.PI / 2;
  const a1 = ((i + 1) / N) * 2 * Math.PI - Math.PI / 2 - 0.02;
  const p = (r: number, a: number) => `${(CX + r * Math.cos(a)).toFixed(1)},${(CY + r * Math.sin(a)).toFixed(1)}`;
  return `M${p(R_OUT, a0)} A${R_OUT},${R_OUT} 0 0 1 ${p(R_OUT, a1)} L${p(R_IN, a1)} A${R_IN},${R_IN} 0 0 0 ${p(R_IN, a0)} Z`;
}

function midPoint(i: number, r: number) {
  const a = ((i + 0.5) / N) * 2 * Math.PI - Math.PI / 2;
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
}

const BOXES = [
  { y: 20, t: '4 cameras × 5 MP Mono8 × 20 fps', s: '400 MB/s sustained', c: 'var(--accent)' },
  { y: 90, t: 'RAM ring buffer (pre/post event)', s: '10 s × 400 MB/s = 4 GB', c: 'var(--info)' },
  { y: 160, t: 'NVMe hot tier (write cache)', s: 'sustained write ≥ 1.3 × 400 MB/s', c: 'var(--warn)' },
  { y: 230, t: 'HDD RAID 6 archive', s: '30-day retention ≈ 346 TB + margin', c: 'var(--ok)' },
];

export default function M16RingBuffer() {
  const oldest = (NEWEST + 1) % N;
  const pNew = midPoint(NEWEST, (R_OUT + R_IN) / 2);
  const pOld = midPoint(oldest, (R_OUT + R_IN) / 2);
  return (
    <figure>
      <svg
        viewBox="0 0 760 340"
        className="w-full h-auto"
        role="img"
        aria-label="Storage data path from cameras through a RAM buffer and NVMe hot tier to an HDD RAID archive, and a 30-day retention ring buffer whose oldest day is deleted before the newest is written"
      >
        <defs>
          <marker id="m16rb-h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
        {BOXES.map((b, i) => (
          <g key={b.t}>
            <rect x={20} y={b.y} width={300} height={50} rx={8} fill="var(--panel-2)" stroke={b.c} strokeWidth={1.5} />
            <text x={34} y={b.y + 21} fontSize={12} fontWeight={600} fill="var(--ink)">{b.t}</text>
            <text x={34} y={b.y + 39} fontSize={11} fill="var(--muted)">{b.s}</text>
            {i < BOXES.length - 1 && (
              <line x1={170} y1={b.y + 50} x2={170} y2={b.y + 68} stroke="var(--ink)" markerEnd="url(#m16rb-h)" />
            )}
          </g>
        ))}
        <text x={20} y={310} fontSize={11} fill="var(--muted)">Each tier must sustain the full input rate,</text>
        <text x={20} y={326} fontSize={11} fill="var(--muted)">not just its burst (cache) rate.</text>
        <line x1={320} y1={255} x2={440} y2={200} stroke="var(--ink)" strokeDasharray="4 3" markerEnd="url(#m16rb-h)" />

        {Array.from({ length: N }, (_, i) => {
          const age = (NEWEST - i + N) % N; // 0 = newest
          const isOld = i === oldest;
          const fill = isOld ? 'var(--bad)' : i === NEWEST ? 'var(--accent)' : 'var(--ok)';
          const op = isOld ? 0.35 : i === NEWEST ? 0.6 : 0.15 + 0.4 * (1 - age / N);
          return <path key={i} d={segPath(i)} fill={fill} opacity={op} stroke="var(--line)" />;
        })}
        <text x={CX} y={CY - 6} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">30 daily slots</text>
        <text x={CX} y={CY + 12} textAnchor="middle" fontSize={11} fill="var(--muted)">11.52 TB each</text>
        <text x={CX} y={CY + 28} textAnchor="middle" fontSize={11} fill="var(--muted)">(1 shift/day)</text>
        <text x={pNew.x} y={pNew.y + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--ink)">W</text>
        <text x={pOld.x} y={pOld.y + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--ink)">D</text>
        <rect x={470} y={296} width={12} height={12} fill="var(--bad)" opacity={0.35} />
        <text x={488} y={306} fontSize={11} fill="var(--ink)">D = oldest slot, deleted next</text>
        <rect x={470} y={314} width={12} height={12} fill="var(--accent)" opacity={0.6} />
        <text x={488} y={324} fontSize={11} fill="var(--ink)">W = slot being written (today)</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Retention as a ring buffer: storage is sized for N days of data; before day N+1 is written the oldest day is deleted. A RAM buffer captures
        pre/post-event frames, an NVMe tier absorbs bursts, and the archive must sustain the average write rate indefinitely.
      </figcaption>
    </figure>
  );
}
