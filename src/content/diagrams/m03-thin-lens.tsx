/**
 * m03 – Thin-lens ray diagram, drawn to scale.
 * f = 100 px, u = 250 px → v = 1/(1/100 − 1/250) = 166.7 px, m = −v/u = −0.667.
 * Lens at x = 400, axis at y = 150, object height 60 px.
 */
export default function M03ThinLens() {
  const L = 400;
  const A = 150;
  const vX = L + 500 / 3; // 566.67
  return (
    <figure>
      <svg viewBox="0 0 720 270" className="w-full h-auto" role="img" aria-label="Thin lens ray diagram showing the parallel ray, the chief ray through the optical centre and the focal ray forming a real inverted reduced image">
        <defs>
          <marker id="m03tl-h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
        {/* optical axis */}
        <line x1={20} y1={A} x2={700} y2={A} stroke="var(--muted)" strokeDasharray="6 4" />
        <text x={700} y={A - 6} textAnchor="end" fontSize={10} fill="var(--muted)">optical axis</text>
        {/* lens */}
        <ellipse cx={L} cy={A} rx={12} ry={90} fill="var(--accent)" opacity={0.18} stroke="var(--accent)" />
        <text x={L} y={50} textAnchor="middle" fontSize={11} fill="var(--accent)">thin lens (principal planes H = H′)</text>
        {/* focal points */}
        {[{ x: 300, t: 'F' }, { x: 500, t: 'F′' }, { x: 200, t: '2F' }, { x: 600, t: '2F′' }].map((p) => (
          <g key={p.t}>
            <circle cx={p.x} cy={A} r={3.5} fill="var(--ink)" />
            <text x={p.x} y={A + 18} textAnchor="middle" fontSize={11} fill="var(--ink)">{p.t}</text>
          </g>
        ))}
        <circle cx={L} cy={A} r={3} fill="var(--accent)" />
        <text x={L + 6} y={A + 30} fontSize={10} fill="var(--accent)">optical centre</text>
        {/* object */}
        <line x1={150} y1={A} x2={150} y2={90} stroke="var(--ok)" strokeWidth={3} markerEnd="url(#m03tl-h)" />
        <text x={150} y={82} textAnchor="middle" fontSize={11} fill="var(--ok)">object</text>
        {/* image */}
        <line x1={vX} y1={A} x2={vX} y2={190} stroke="var(--bad)" strokeWidth={3} markerEnd="url(#m03tl-h)" />
        <text x={vX} y={206} textAnchor="middle" fontSize={11} fill="var(--bad)">real, inverted image</text>
        {/* sensor plane */}
        <line x1={vX} y1={60} x2={vX} y2={240} stroke="var(--info)" strokeWidth={1.5} strokeDasharray="3 3" />
        <text x={vX + 6} y={70} fontSize={10} fill="var(--info)">image plane = sensor plane</text>
        {/* ray 1 – parallel then through F' */}
        <polyline points={`150,90 ${L},90 ${vX},190`} fill="none" stroke="var(--warn)" strokeWidth={1.8} />
        {/* ray 2 – chief ray through centre */}
        <line x1={150} y1={90} x2={vX} y2={190} stroke="var(--ink)" strokeWidth={1.5} />
        {/* ray 3 – through F then parallel */}
        <polyline points={`150,90 ${L},190 ${vX},190`} fill="none" stroke="var(--accent)" strokeWidth={1.8} />
        {/* dimensions */}
        <line x1={150} y1={250} x2={L} y2={250} stroke="var(--muted)" markerEnd="url(#m03tl-h)" markerStart="url(#m03tl-h)" />
        <text x={275} y={264} textAnchor="middle" fontSize={11} fill="var(--ink)">u (object distance) = 2.5 f</text>
        <line x1={L} y1={250} x2={vX} y2={250} stroke="var(--muted)" markerEnd="url(#m03tl-h)" markerStart="url(#m03tl-h)" />
        <text x={(L + vX) / 2} y={264} textAnchor="middle" fontSize={11} fill="var(--ink)">v = 1.667 f</text>
        <text x={30} y={24} fontSize={11} fill="var(--warn)">① parallel ray → through F′</text>
        <text x={210} y={24} fontSize={11} fill="var(--ink)">② chief ray → undeviated</text>
        <text x={390} y={24} fontSize={11} fill="var(--accent)">③ ray through F → exits parallel</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Drawn to scale: with u = 2.5 f the thin-lens equation gives v = 1.667 f and magnification m = −v/u = −0.667 (inverted, reduced). Any two of the three construction rays locate the image.
      </figcaption>
    </figure>
  );
}
