/**
 * Laser line triangulation geometry: laser plane perpendicular to the
 * reference surface, camera viewing at triangulation angle θ, a height step
 * Δz shifting the imaged line, and a Scheimpflug-tilted sensor.
 */
export default function M21TriangulationGeometry() {
  return (
    <figure>
      <svg viewBox="0 0 640 380" className="w-full h-auto" role="img" aria-label="Laser triangulation geometry with laser, camera at triangulation angle, height step and Scheimpflug-tilted sensor">
        <defs>
          <marker id="m21tg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>

        {/* Reference surface / conveyor */}
        <rect x="40" y="300" width="560" height="18" fill="var(--panel-2)" stroke="var(--line)" />
        <text x="50" y="340" fontSize="12" fill="var(--muted)">Reference plane (z = 0) — conveyor / part moves along y (into the page)</text>

        {/* Object with height step */}
        <rect x="250" y="240" width="150" height="60" fill="var(--panel-2)" stroke="var(--ink)" />
        <text x="410" y="275" fontSize="12" fill="var(--ink)">object, height Δz</text>

        {/* Laser projector */}
        <rect x="265" y="20" width="50" height="34" rx="4" fill="var(--panel)" stroke="var(--bad)" strokeWidth="1.5" />
        <text x="290" y="41" fontSize="11" textAnchor="middle" fill="var(--bad)">laser</text>
        {/* Laser plane (side view = line) */}
        <line x1="290" y1="54" x2="290" y2="300" stroke="var(--bad)" strokeWidth="2.5" />
        <text x="298" y="120" fontSize="11" fill="var(--bad)">laser plane (fan)</text>

        {/* Points: laser hits base plane at (290,300), top of object at (290,240) */}
        <circle cx="290" cy="300" r="4" fill="var(--bad)" />
        <circle cx="290" cy="240" r="4" fill="var(--bad)" />

        {/* Camera */}
        <g transform="translate(110 70) rotate(35)">
          <rect x="-30" y="-20" width="60" height="40" rx="4" fill="var(--panel)" stroke="var(--accent)" strokeWidth="1.5" />
        </g>
        <text x="60" y="52" fontSize="11" fill="var(--accent)">camera + lens</text>

        {/* Viewing rays from camera to both points */}
        <line x1="128" y1="96" x2="290" y2="300" stroke="var(--accent)" strokeDasharray="5 4" />
        <line x1="128" y1="96" x2="290" y2="240" stroke="var(--accent)" strokeDasharray="5 4" />

        {/* Triangulation angle arc */}
        <path d="M290 200 A 100 100 0 0 0 232 222" fill="none" stroke="var(--ink)" />
        <text x="240" y="196" fontSize="13" fill="var(--ink)">θ</text>

        {/* Δz dimension */}
        <line x1="225" y1="240" x2="225" y2="300" stroke="var(--ink)" markerStart="url(#m21tg-arrow)" markerEnd="url(#m21tg-arrow)" />
        <text x="196" y="276" fontSize="12" fill="var(--ink)">Δz</text>

        {/* Occlusion zone (camera shadow) on the far side of the object */}
        <polygon points="400,240 400,300 470,300" fill="var(--warn)" opacity="0.25" />
        <text x="430" y="232" fontSize="11" fill="var(--warn)">laser occlusion /</text>
        <text x="430" y="246" fontSize="11" fill="var(--warn)">camera shadow zone</text>

        {/* Scheimpflug inset */}
        <g transform="translate(470 40)">
          <rect x="0" y="0" width="150" height="150" fill="var(--panel)" stroke="var(--line)" />
          <text x="75" y="16" fontSize="11" textAnchor="middle" fill="var(--ink)">Scheimpflug condition</text>
          {/* lens plane */}
          <line x1="70" y1="30" x2="70" y2="135" stroke="var(--accent)" strokeWidth="2" />
          <text x="74" y="40" fontSize="10" fill="var(--accent)">lens plane</text>
          {/* object (laser) plane */}
          <line x1="140" y1="40" x2="100" y2="140" stroke="var(--bad)" strokeWidth="2" />
          <text x="100" y="62" fontSize="10" fill="var(--bad)">laser</text>
          {/* image plane (tilted sensor) */}
          <line x1="20" y1="40" x2="45" y2="140" stroke="var(--info)" strokeWidth="2" />
          <text x="6" y="34" fontSize="10" fill="var(--info)">sensor</text>
          <text x="75" y="146" fontSize="9" textAnchor="middle" fill="var(--muted)">extended planes meet in one line</text>
        </g>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Laser line triangulation (side view). A height change Δz moves the laser line by ≈ Δz·sin θ across the camera’s view. Larger θ gives better z resolution but more occlusion. Inset: tilting the sensor so that the lens, sensor and laser planes meet in one line (Scheimpflug) keeps the whole laser plane in focus.
      </figcaption>
    </figure>
  );
}
