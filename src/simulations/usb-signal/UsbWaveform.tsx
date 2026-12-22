import type { CdrResult } from '@/lib/sim/cdr';
import type { LineState } from '@/lib/sim/usb';

const PX_PER_UI = 22;
const L = 56;

interface Props {
  /** Transmitted levels (after optional error injection). */
  levels: LineState[];
  lineBits: number[];
  stuffed: Set<number>;
  syncLen: number;
  errorIdx: number | null;
  cdr: CdrResult<LineState>;
  os: number;
}

/** D+/D− differential waveform with TX bit timing (incl. clock offset/jitter) and the RX DPLL sampling instants. */
export default function UsbWaveform({ levels, lineBits, stuffed, syncLen, errorIdx, cdr, os }: Props) {
  const k = PX_PER_UI / os; // px per RX sample
  const total = cdr.samples.length;
  const W = L + total * k + 10;
  const H = 210;
  const X = (sample: number) => L + sample * k;
  const yHi = (row: number) => 44 + row * 46;
  const yLo = (row: number) => yHi(row) + 26;
  // Build D+ (row 0) and D− (row 1) traces from the TX edge times; idle J before and after.
  const trace = (row: number, isDplus: boolean) => {
    const lvl = (s: LineState) => ((s === 'J') === isDplus ? yHi(row) : yLo(row));
    let d = `M${X(0)},${lvl('J')}`;
    let prev: LineState = 'J';
    levels.forEach((s, i) => {
      const xe = X(cdr.edges[i]);
      d += ` L${xe},${lvl(prev)} L${xe},${lvl(s)}`;
      prev = s;
    });
    const xEnd = X(cdr.edges[levels.length] ?? 0);
    d += ` L${xEnd},${lvl(prev)} L${xEnd},${lvl('J')} L${X(total)},${lvl('J')}`;
    return d;
  };
  const recovered = cdr.recovered;
  return (
    <div className="overflow-x-auto rounded-md border border-line bg-panel">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block" role="img" aria-label="USB D+ and D− waveform with receiver sampling instants">
        <text x={4} y={20} fontSize={11} fill="var(--muted)">bit</text>
        <text x={4} y={yHi(0) + 17} fontSize={11} fill="var(--ink)">D+</text>
        <text x={4} y={yHi(1) + 17} fontSize={11} fill="var(--ink)">D−</text>
        <text x={4} y={yHi(2) + 8} fontSize={11} fill="var(--muted)">RX</text>
        <text x={4} y={yHi(2) + 22} fontSize={11} fill="var(--muted)">sample</text>
        {levels.map((s, i) => {
          const x0 = X(cdr.edges[i]);
          const x1 = X(cdr.edges[i + 1]);
          const cx = (x0 + x1) / 2;
          const isStuff = stuffed.has(i);
          const isSync = i < syncLen;
          return (
            <g key={i}>
              {(isStuff || isSync || errorIdx === i) && (
                <rect x={x0} y={28} width={x1 - x0} height={yLo(1) - 22} fill={errorIdx === i ? 'var(--bad)' : isStuff ? 'var(--warn)' : 'var(--info)'} opacity={0.13} />
              )}
              <line x1={x0} x2={x0} y1={28} y2={yLo(1) + 4} stroke="var(--grid)" />
              <text x={cx} y={20} fontSize={11} textAnchor="middle" fontFamily="var(--font-mono)" fill={isStuff ? 'var(--warn)' : 'var(--ink)'} fontWeight={isStuff ? 700 : 400}>
                {lineBits[i]}
              </text>
              <text x={cx} y={yHi(0) - 4} fontSize={9} textAnchor="middle" fill="var(--muted)">{s}</text>
            </g>
          );
        })}
        <path d={trace(0, true)} fill="none" stroke="var(--accent)" strokeWidth={2} />
        <path d={trace(1, false)} fill="none" stroke="var(--info)" strokeWidth={2} />
        {/* Received oversampled signal as a strip of dots, plus DPLL sampling instants */}
        {cdr.samples.map((s, i) => (
          <rect key={i} x={X(i) + 0.5} y={s === 'J' ? yHi(2) : yHi(2) + 14} width={Math.max(1, k - 1)} height={4} fill="var(--muted)" opacity={0.6} />
        ))}
        {cdr.sampleTimes.map((t, j) => {
          const ok = recovered[j] === levels[j];
          return (
            <g key={j}>
              <line x1={X(t)} x2={X(t)} y1={yHi(0) - 2} y2={yHi(2) + 26} stroke={ok ? 'var(--ok)' : 'var(--bad)'} strokeWidth={1} strokeDasharray="2 2" opacity={0.8} />
              <circle cx={X(t)} cy={yHi(2) + 26} r={3} fill={ok ? 'var(--ok)' : 'var(--bad)'} />
            </g>
          );
        })}
        <text x={L} y={H - 6} fontSize={11} fill="var(--muted)">
          blue band: SYNC · amber: stuff bit · red: injected error · dashed: receiver sampling instants (green = correct level, red = wrong)
        </text>
      </svg>
    </div>
  );
}
