/**
 * Airport baggage dimensioning cell: conveyor with encoder, light-curtain gate,
 * overhead 3D sensor, and a top-view inset showing AABB vs OBB of a rotated bag.
 */
export default function M25BaggageDimensioning() {
  return (
    <figure>
      <svg viewBox="0 0 640 330" className="w-full h-auto" role="img" aria-label="Baggage dimensioning cell with conveyor, encoder, light curtain, overhead 3D sensor and AABB versus OBB inset">
        <defs>
          <marker id="m25-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>

        {/* Conveyor (side view) */}
        <rect x="20" y="250" width="400" height="14" rx="7" fill="var(--panel-2)" stroke="var(--ink)" />
        <circle cx="40" cy="257" r="10" fill="var(--panel)" stroke="var(--ink)" />
        <circle cx="400" cy="257" r="10" fill="var(--panel)" stroke="var(--ink)" />
        <rect x="380" y="270" width="40" height="18" rx="3" fill="var(--panel)" stroke="var(--info)" />
        <text x="400" y="300" fontSize="10" textAnchor="middle" fill="var(--info)">encoder</text>
        <line x1="150" y1="235" x2="230" y2="235" stroke="var(--ink)" markerEnd="url(#m25-arrow)" />
        <text x="190" y="228" fontSize="10" textAnchor="middle" fill="var(--ink)">belt v</text>

        {/* Bag */}
        <rect x="230" y="180" width="110" height="70" rx="8" fill="var(--warn)" fillOpacity="0.25" stroke="var(--warn)" />
        <text x="285" y="220" fontSize="11" textAnchor="middle" fill="var(--ink)">bag</text>

        {/* Light curtain gate */}
        <rect x="100" y="90" width="8" height="160" fill="var(--panel)" stroke="var(--accent)" />
        <rect x="120" y="90" width="8" height="160" fill="var(--panel)" stroke="var(--accent)" opacity="0.5" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <line key={i} x1="108" y1={100 + i * 19} x2="120" y2={100 + i * 19} stroke="var(--accent)" strokeDasharray="2 2" />
        ))}
        <text x="114" y="82" fontSize="10" textAnchor="middle" fill="var(--accent)">light curtain (height)</text>

        {/* Overhead 3D sensor */}
        <rect x="262" y="30" width="46" height="22" rx="4" fill="var(--panel)" stroke="var(--ok)" strokeWidth="1.5" />
        <text x="285" y="24" fontSize="10" textAnchor="middle" fill="var(--ok)">3D sensor (top view)</text>
        <polygon points="270,52 300,52 410,250 160,250" fill="var(--ok)" opacity="0.08" stroke="var(--ok)" strokeDasharray="4 3" />
        <line x1="440" y1="52" x2="440" y2="250" stroke="var(--ink)" markerEnd="url(#m25-arrow)" />
        <text x="446" y="150" fontSize="10" fill="var(--ink)">mount height H</text>

        {/* Top-view inset: AABB vs OBB */}
        <g transform="translate(470 40)">
          <rect x="0" y="0" width="160" height="170" fill="var(--panel)" stroke="var(--line)" />
          <text x="80" y="16" fontSize="10.5" textAnchor="middle" fill="var(--ink)">top view of the height map</text>
          <rect x="30" y="40" width="100" height="100" fill="none" stroke="var(--bad)" strokeDasharray="5 3" />
          <text x="80" y="155" fontSize="9.5" textAnchor="middle" fill="var(--bad)">AABB (too large)</text>
          <polygon points="80,40 130,90 80,140 30,90" fill="none" stroke="var(--ok)" strokeWidth="1.5" />
          <polygon points="80,50 120,90 80,130 40,90" fill="var(--warn)" fillOpacity="0.3" stroke="var(--warn)" />
          <text x="80" y="94" fontSize="9" textAnchor="middle" fill="var(--ink)">bag</text>
          <text x="80" y="32" fontSize="9.5" textAnchor="middle" fill="var(--ok)">OBB / min-area rect</text>
        </g>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        A baggage dimensioning cell. A light curtain gives a robust height and silhouette, and an overhead 3D sensor builds a height map above the calibrated belt plane. The encoder ties every profile or frame to belt position. A bag lying at an angle makes the axis-aligned box (AABB) overestimate length and width; the oriented or minimum-area box (OBB) does not.
      </figcaption>
    </figure>
  );
}
