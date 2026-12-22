/**
 * m03 – Depth of field / circle of confusion, drawn to scale.
 * Lens at x = 340, f = 120 px, aperture half-height 50 px, axis y = 150.
 * Focus object u = 280 → v = 210 (sensor x = 550).
 * Near object u = 230 → v = 250.9 (x = 590.9).  Far object u = 330 → v = 188.6 (x = 528.6).
 */
export default function M03DepthOfField() {
  const L = 340;
  const A = 150;
  const S = 550;
  const near = 590.9;
  const far = 528.6;
  // y-offset of marginal rays at the sensor plane
  const nearOff = 50 * (near - S) / (near - L); // 8.15
  const farOff = 50 * (S - far) / (far - L); // 5.67
  return (
    <figure>
      <svg viewBox="0 0 720 260" className="w-full h-auto" role="img" aria-label="Rays from objects nearer and farther than the focus distance converge behind and in front of the sensor, forming blur circles; depth of field is the range where the blur stays below the acceptable circle of confusion">
        {/* axis */}
        <line x1={0} y1={A} x2={710} y2={A} stroke="var(--muted)" strokeDasharray="6 4" />
        {/* lens + aperture */}
        <ellipse cx={L} cy={A} rx={10} ry={75} fill="var(--accent)" opacity={0.15} stroke="var(--accent)" />
        <line x1={L} y1={70} x2={L} y2={98} stroke="var(--ink)" strokeWidth={5} />
        <line x1={L} y1={202} x2={L} y2={230} stroke="var(--ink)" strokeWidth={5} />
        <text x={L} y={60} textAnchor="middle" fontSize={11} fill="var(--ink)">iris: aperture D = f / N</text>
        {/* sensor */}
        <line x1={S} y1={95} x2={S} y2={205} stroke="var(--info)" strokeWidth={3} />
        <text x={S} y={88} textAnchor="middle" fontSize={11} fill="var(--info)">sensor</text>
        {/* focus object rays (green) */}
        <polyline points={`60,${A} ${L},100 ${S},${A}`} fill="none" stroke="var(--ok)" strokeWidth={1.6} />
        <polyline points={`60,${A} ${L},200 ${S},${A}`} fill="none" stroke="var(--ok)" strokeWidth={1.6} />
        <circle cx={60} cy={A} r={4} fill="var(--ok)" />
        <text x={60} y={A + 20} textAnchor="middle" fontSize={11} fill="var(--ok)">in focus</text>
        {/* near object rays (orange) – focus behind sensor */}
        <polyline points={`110,${A} ${L},100 ${near},${A}`} fill="none" stroke="var(--warn)" strokeWidth={1.4} strokeDasharray="5 3" />
        <polyline points={`110,${A} ${L},200 ${near},${A}`} fill="none" stroke="var(--warn)" strokeWidth={1.4} strokeDasharray="5 3" />
        <circle cx={110} cy={A} r={4} fill="var(--warn)" />
        <text x={110} y={A - 12} textAnchor="middle" fontSize={11} fill="var(--warn)">near</text>
        {/* far object rays (red) – focus in front of sensor */}
        <polyline points={`10,${A} ${L},100 ${S},${A + farOff}`} fill="none" stroke="var(--bad)" strokeWidth={1.2} />
        <polyline points={`10,${A} ${L},200 ${S},${A - farOff}`} fill="none" stroke="var(--bad)" strokeWidth={1.2} />
        <circle cx={14} cy={A} r={4} fill="var(--bad)" />
        <text x={18} y={A + 20} fontSize={11} fill="var(--bad)">far</text>
        {/* blur circle bracket */}
        <line x1={S + 14} y1={A - nearOff} x2={S + 14} y2={A + nearOff} stroke="var(--warn)" strokeWidth={3} />
        <text x={S + 22} y={A - 14} fontSize={11} fill="var(--ink)">blur spot at the sensor</text>
        <text x={S + 22} y={A + 22} fontSize={11} fill="var(--ink)">acceptable if ≤ c</text>
        {/* labels */}
        <text x={400} y={250} textAnchor="middle" fontSize={11} fill="var(--muted)">Smaller aperture (larger N) → narrower ray cones → smaller blur → larger depth of field (until diffraction dominates)</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Geometric origin of depth of field (to scale, f = 120 px). Only one object distance focuses exactly on the sensor; nearer points focus behind it, farther points in front of it. Their marginal-ray cones intersect the sensor as blur spots whose size is set by the aperture diameter.
      </figcaption>
    </figure>
  );
}
