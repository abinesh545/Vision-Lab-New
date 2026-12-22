/**
 * m14 – Acquisition timing: non-overlapped vs overlapped exposure/readout and
 * the pipelined acquisition → readout → transmission → processing chain.
 * Time unit u = 1 ms (illustrative): t_exp = 4, t_readout = 8, transmission streams
 * during readout and ends 1 u after it, processing = 6 u.
 * Non-overlapped period = t_exp + t_readout = 12 u. Overlapped period = max(t_exp, t_readout) = 8 u.
 */
const X0 = 150;
const S = 14; // px per time unit

interface Bar {
  lane: number;
  start: number;
  len: number;
  k: number;
}

const LANES_A = ['Exposure', 'Readout'];
const LANES_B = ['Exposure', 'Readout', 'Transmission', 'Processing'];
const COLORS = ['var(--warn)', 'var(--accent)', 'var(--info)', 'var(--ok)'];

function barsNonOverlapped(): Bar[] {
  const out: Bar[] = [];
  for (let k = 0; k < 3; k++) {
    out.push({ lane: 0, start: 12 * k, len: 4, k });
    out.push({ lane: 1, start: 12 * k + 4, len: 8, k });
  }
  return out;
}

function barsOverlapped(): Bar[] {
  const out: Bar[] = [];
  for (let k = 0; k < 4; k++) {
    const r = 4 + 8 * k;
    out.push({ lane: 0, start: r - 4, len: 4, k });
    out.push({ lane: 1, start: r, len: 8, k });
    out.push({ lane: 2, start: r + 1, len: 8, k });
    out.push({ lane: 3, start: r + 9, len: 6, k });
  }
  return out;
}

function Panel({ y0, title, lanes, bars, note }: { y0: number; title: string; lanes: string[]; bars: Bar[]; note: string }) {
  const H = 26;
  return (
    <g>
      <text x={12} y={y0} fontSize={12} fontWeight={600} fill="var(--ink)">{title}</text>
      {lanes.map((l, i) => (
        <g key={l}>
          <text x={X0 - 8} y={y0 + 22 + i * (H + 6) + H / 2} textAnchor="end" fontSize={11} fill={COLORS[i]}>{l}</text>
          <line x1={X0} y1={y0 + 22 + i * (H + 6) + H} x2={X0 + 46 * S} y2={y0 + 22 + i * (H + 6) + H} stroke="var(--line)" />
        </g>
      ))}
      {bars.map((b, i) => (
        <g key={i}>
          <rect
            x={X0 + b.start * S}
            y={y0 + 14 + b.lane * (H + 6)}
            width={b.len * S - 2}
            height={H - 4}
            rx={3}
            fill={COLORS[b.lane]}
            opacity={0.25}
            stroke={COLORS[b.lane]}
          />
          <text x={X0 + b.start * S + (b.len * S) / 2} y={y0 + 14 + b.lane * (H + 6) + 15} textAnchor="middle" fontSize={10} fill="var(--ink)">
            F{b.k}
          </text>
        </g>
      ))}
      <text x={X0} y={y0 + 22 + lanes.length * (H + 6) + 12} fontSize={10.5} fill="var(--muted)">{note}</text>
    </g>
  );
}

export default function M14PipelineTiming() {
  const axisY = 425;
  return (
    <figure>
      <svg
        viewBox="0 0 800 455"
        className="w-full h-auto"
        role="img"
        aria-label="Timing diagram comparing non-overlapped exposure and readout with overlapped, pipelined exposure, readout, transmission and processing of successive frames"
      >
        <Panel
          y0={20}
          title="A · Non-overlapped (sequential) exposure and readout"
          lanes={LANES_A}
          bars={barsNonOverlapped()}
          note="Frame period = t_exp + t_readout = 4 + 8 = 12 ms  →  83.3 fps"
        />
        <Panel
          y0={150}
          title="B · Overlapped global-shutter pipeline (exposure of F(n+1) during readout of F(n))"
          lanes={LANES_B}
          bars={barsOverlapped()}
          note="Frame period = max(t_exp, t_readout) = 8 ms → 125 fps; latency per frame = 4 + 8 + 1 + 6 = 19 ms"
        />
        {/* period marker in panel B */}
        <line x1={X0 + 4 * S} y1={342} x2={X0 + 12 * S} y2={342} stroke="var(--bad)" strokeWidth={1.2} />
        <line x1={X0 + 4 * S} y1={337} x2={X0 + 4 * S} y2={347} stroke="var(--bad)" />
        <line x1={X0 + 12 * S} y1={337} x2={X0 + 12 * S} y2={347} stroke="var(--bad)" />
        <text x={X0 + 8 * S} y={358} textAnchor="middle" fontSize={10} fill="var(--bad)">frame period 8 ms</text>
        {/* latency marker for F0 */}
        <line x1={X0} y1={378} x2={X0 + 19 * S} y2={378} stroke="var(--info)" strokeWidth={1.2} />
        <line x1={X0} y1={373} x2={X0} y2={383} stroke="var(--info)" />
        <line x1={X0 + 19 * S} y1={373} x2={X0 + 19 * S} y2={383} stroke="var(--info)" />
        <text x={X0 + 9.5 * S} y={394} textAnchor="middle" fontSize={10} fill="var(--info)">latency of F0 = 19 ms (throughput set by the slowest stage, latency by the sum)</text>
        {/* time axis */}
        <line x1={X0} y1={axisY} x2={X0 + 46 * S} y2={axisY} stroke="var(--ink)" />
        {Array.from({ length: 24 }, (_, i) => i * 2).map((t) => (
          <g key={t}>
            <line x1={X0 + t * S} y1={axisY - 4} x2={X0 + t * S} y2={axisY + 4} stroke="var(--ink)" />
            {t % 4 === 0 && (
              <text x={X0 + t * S} y={axisY + 16} textAnchor="middle" fontSize={10} fill="var(--muted)">{t}</text>
            )}
          </g>
        ))}
        <text x={X0 + 46 * S} y={axisY - 8} textAnchor="end" fontSize={10} fill="var(--muted)">time (ms)</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Illustrative timing (not to any specific camera): t_exp = 4 ms, sensor readout = 8 ms, transmission streams while the sensor is read and
        finishes 1 ms later, host processing = 6 ms. Overlap raises the frame rate from 83.3 fps to 125 fps without reducing per-frame latency.
      </figcaption>
    </figure>
  );
}
