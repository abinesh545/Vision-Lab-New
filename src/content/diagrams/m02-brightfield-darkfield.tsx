/**
 * m02 – Bright-field vs dark-field geometry with a scratch on a polished surface.
 */
function Camera({ cx }: { cx: number }) {
  return (
    <g>
      <rect x={cx - 22} y={14} width={44} height={34} rx={3} fill="var(--panel-2)" stroke="var(--ink)" />
      <rect x={cx - 12} y={48} width={24} height={12} fill="var(--panel-2)" stroke="var(--ink)" />
      <text x={cx} y={35} textAnchor="middle" fontSize={10} fill="var(--ink)">CAM</text>
    </g>
  );
}

function Surface({ cx }: { cx: number }) {
  return (
    <g>
      <path d={`M${cx - 170},220 L${cx - 6},220 L${cx},228 L${cx + 6},220 L${cx + 170},220 L${cx + 170},236 L${cx - 170},236 z`} fill="var(--panel-2)" stroke="var(--ink)" />
      <text x={cx + 12} y={250} fontSize={10} fill="var(--muted)">scratch</text>
    </g>
  );
}

export default function M02BrightfieldDarkfield() {
  const a = 190;
  const b = 560;
  return (
    <figure>
      <svg viewBox="0 0 750 290" className="w-full h-auto" role="img" aria-label="Bright-field illumination reflects specular light into the lens so the scratch appears dark; dark-field illumination at low angle misses the lens so only the scratch scatters light into it and appears bright">
        <defs>
          <marker id="m02bd-w" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--warn)" />
          </marker>
          <marker id="m02bd-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
          </marker>
        </defs>

        {/* ---------------- Bright field ---------------- */}
        <text x={a} y={275} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">Bright field: background bright, defect dark</text>
        <Camera cx={a} />
        <rect x={a - 60} y={54} width={22} height={10} fill="var(--warn)" />
        <rect x={a + 38} y={54} width={22} height={10} fill="var(--warn)" />
        <text x={a - 64} y={50} textAnchor="end" fontSize={10} fill="var(--muted)">ring light near axis</text>
        <line x1={a - 45} y1={64} x2={a - 22.5} y2={220} stroke="var(--warn)" strokeWidth={2} markerEnd="url(#m02bd-w)" />
        <line x1={a - 22.5} y1={220} x2={a - 2} y2={64} stroke="var(--warn)" strokeWidth={2} markerEnd="url(#m02bd-w)" />
        <line x1={a + 45} y1={64} x2={a + 22.5} y2={220} stroke="var(--warn)" strokeWidth={2} markerEnd="url(#m02bd-w)" />
        <line x1={a + 22.5} y1={220} x2={a + 2} y2={64} stroke="var(--warn)" strokeWidth={2} markerEnd="url(#m02bd-w)" />
        {/* light hitting scratch scatters away from lens */}
        <line x1={a - 45} y1={64} x2={a - 2} y2={222} stroke="var(--warn)" strokeWidth={1.5} strokeDasharray="4 3" />
        <line x1={a - 2} y1={222} x2={a - 120} y2={150} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#m02bd-a)" />
        <text x={a - 165} y={140} fontSize={10} fill="var(--accent)">scattered away</text>
        <Surface cx={a} />

        {/* ---------------- Dark field ---------------- */}
        <text x={b} y={275} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">Dark field: background dark, defect bright</text>
        <Camera cx={b} />
        <rect x={b - 178} y={190} width={12} height={22} fill="var(--warn)" />
        <rect x={b + 166} y={190} width={12} height={22} fill="var(--warn)" />
        <text x={b - 172} y={184} fontSize={10} fill="var(--muted)">low-angle ring</text>
        <line x1={b - 166} y1={198} x2={b - 60} y2={220} stroke="var(--warn)" strokeWidth={2} markerEnd="url(#m02bd-w)" />
        <line x1={b - 60} y1={220} x2={b + 60} y2={195} stroke="var(--warn)" strokeWidth={2} markerEnd="url(#m02bd-w)" />
        <text x={b + 20} y={186} fontSize={10} fill="var(--warn)">specular misses lens</text>
        <line x1={b - 166} y1={205} x2={b - 2} y2={223} stroke="var(--warn)" strokeWidth={1.5} strokeDasharray="4 3" />
        <line x1={b - 1} y1={222} x2={b - 1} y2={64} stroke="var(--accent)" strokeWidth={2} markerEnd="url(#m02bd-a)" />
        <line x1={b} y1={222} x2={b + 40} y2={120} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#m02bd-a)" />
        <line x1={b} y1={222} x2={b - 45} y2={130} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#m02bd-a)" />
        <text x={b + 8} y={110} fontSize={10} fill="var(--accent)">scatter from edge enters lens</text>
        <Surface cx={b} />
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        The same scratch gives opposite contrast. In bright field the flat surface's mirror reflection lands in the lens. In dark field the light is so oblique that the mirror reflection misses the lens, so only light scattered by surface irregularities reaches the sensor.
      </figcaption>
    </figure>
  );
}
