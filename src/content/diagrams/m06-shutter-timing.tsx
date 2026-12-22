/**
 * m06 — Rolling vs global shutter exposure timing (rows vs time).
 */
const ROWS = 6;

export default function M06ShutterTiming() {
  const rowH = 18;
  const x0 = 70;
  const expW = 150;
  const readW = 22;
  const skew = 26;
  return (
    <figure className="my-6">
      <svg viewBox="0 0 760 330" className="w-full h-auto" role="img" aria-label="Timing diagram comparing rolling shutter, where each row's exposure window is offset by one line time, and global shutter, where all rows integrate simultaneously and are read out afterwards from in-pixel storage">
        <text x="190" y="20" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">Rolling shutter</text>
        <text x="570" y="20" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">Global shutter</text>
        {Array.from({ length: ROWS }, (_, r) => {
          const y = 40 + r * (rowH + 8);
          const rs = x0 + r * skew;
          const gs = 450;
          return (
            <g key={r}>
              <text x={x0 - 10} y={y + 13} textAnchor="end" fontSize="10" fill="var(--muted)">row {r}</text>
              <rect x={rs} y={y} width={expW} height={rowH} fill="var(--accent)" opacity="0.35" stroke="var(--accent)" />
              <rect x={rs + expW} y={y} width={readW} height={rowH} fill="var(--warn)" opacity="0.7" />
              <text x={gs - 10} y={y + 13} textAnchor="end" fontSize="10" fill="var(--muted)">row {r}</text>
              <rect x={gs} y={y} width={expW} height={rowH} fill="var(--accent)" opacity="0.35" stroke="var(--accent)" />
              <rect x={gs + expW} y={y} width={8 + r * readW} height={rowH} fill="var(--line)" opacity="0.6" />
              <rect x={gs + expW + 8 + r * readW} y={y} width={readW} height={rowH} fill="var(--warn)" opacity="0.7" />
            </g>
          );
        })}
        {/* skew annotation */}
        <line x1={x0} y1="205" x2={x0 + (ROWS - 1) * skew} y2="205" stroke="var(--bad)" strokeWidth="1.5" />
        <text x={x0} y="222" fontSize="11" fill="var(--bad)">skew = (rows − 1) × t_line</text>
        <text x="450" y="222" fontSize="11" fill="var(--ok)">all rows start/stop together</text>
        {/* legend */}
        <rect x="70" y="250" width="18" height="12" fill="var(--accent)" opacity="0.35" stroke="var(--accent)" />
        <text x="94" y="260" fontSize="11" fill="var(--ink)">integration (exposure)</text>
        <rect x="260" y="250" width="18" height="12" fill="var(--warn)" opacity="0.7" />
        <text x="284" y="260" fontSize="11" fill="var(--ink)">row readout (≈ one line time)</text>
        <rect x="490" y="250" width="18" height="12" fill="var(--line)" opacity="0.6" />
        <text x="514" y="260" fontSize="11" fill="var(--ink)">charge held in in-pixel storage</text>
        <line x1="70" y1="290" x2="720" y2="290" stroke="var(--muted)" markerEnd="url(#m06t)" />
        <text x="700" y="308" fontSize="11" fill="var(--muted)">time</text>
        <defs>
          <marker id="m06t" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
          </marker>
        </defs>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Rolling shutter: each row's exposure window starts one line time after the previous row, so a moving object is sampled at different instants top-to-bottom. Global shutter: every row integrates in the same window; charge is parked in a storage node and read out row by row afterwards.
      </figcaption>
    </figure>
  );
}
