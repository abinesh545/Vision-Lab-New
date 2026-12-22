/**
 * m02 – Coaxial (on-axis) illumination with a 50/50 beam splitter.
 */
export default function M02Coaxial() {
  return (
    <figure>
      <svg viewBox="0 0 560 300" className="w-full h-auto" role="img" aria-label="Coaxial illumination: light from a side LED is folded down by a beam splitter, reflects off a flat surface and returns through the splitter into the camera">
        <defs>
          <marker id="m02c-w" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--warn)" />
          </marker>
          <marker id="m02c-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
          </marker>
        </defs>
        {/* camera */}
        <rect x={170} y={10} width={60} height={44} rx={3} fill="var(--panel-2)" stroke="var(--ink)" />
        <rect x={180} y={54} width={40} height={36} fill="var(--panel-2)" stroke="var(--ink)" />
        <text x={200} y={36} textAnchor="middle" fontSize={11} fill="var(--ink)">Camera</text>
        <text x={240} y={76} fontSize={10} fill="var(--muted)">lens</text>
        {/* housing */}
        <rect x={150} y={100} width={100} height={100} fill="none" stroke="var(--line)" strokeDasharray="5 4" />
        {/* beam splitter */}
        <line x1={160} y1={110} x2={240} y2={190} stroke="var(--info)" strokeWidth={4} />
        <text x={150} y={214} fontSize={10} fill="var(--info)">50/50 beam splitter at 45°</text>
        {/* LED + diffuser */}
        <rect x={330} y={110} width={16} height={80} fill="var(--warn)" />
        <rect x={318} y={110} width={6} height={80} fill="var(--panel-2)" stroke="var(--line)" />
        <text x={352} y={150} fontSize={11} fill="var(--ink)">LED + diffuser</text>
        {/* rays */}
        {[135, 150, 165].map((y) => {
          const x = 200 + (y - 150);
          return (
            <g key={y}>
              <line x1={318} y1={y} x2={x} y2={y} stroke="var(--warn)" strokeWidth={2} markerEnd="url(#m02c-w)" />
              <line x1={x} y1={y} x2={x} y2={245} stroke="var(--warn)" strokeWidth={2} markerEnd="url(#m02c-w)" />
              <line x1={x + 3} y1={245} x2={x + 3} y2={94} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#m02c-a)" />
            </g>
          );
        })}
        {/* transmitted (lost) half */}
        <line x1={170} y1={120} x2={90} y2={120} stroke="var(--warn)" strokeWidth={1.5} strokeDasharray="4 3" markerEnd="url(#m02c-w)" />
        <text x={20} y={112} fontSize={10} fill="var(--muted)">50 % transmitted (lost)</text>
        {/* part with flat area and tilted defect */}
        <path d="M60,245 L330,245 L345,232 L360,245 L470,245 L470,262 L60,262 z" fill="var(--panel-2)" stroke="var(--ink)" />
        <text x={70} y={282} fontSize={11} fill="var(--ink)">flat specular area → returns along the axis → BRIGHT</text>
        <text x={300} y={224} fontSize={10} fill="var(--bad)">tilted dent → reflects off-axis → DARK</text>
        <text x={360} y={60} fontSize={11} fill="var(--muted)">Throughput ≤ 0.5 × 0.5 = 25 %</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Coaxial illumination: the beam splitter makes the light arrive along the optical axis, so flat mirror-like regions return light straight into the lens while any tilt, dent or scratch sends it elsewhere. The splitter costs at least 75 % of the source light.
      </figcaption>
    </figure>
  );
}
