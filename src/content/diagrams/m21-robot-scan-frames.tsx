/**
 * Robot-mounted line scanner: coordinate frames (base, tool/flange, sensor),
 * successive profiles spaced by pitch Δy = v / f, and the pose-stamping chain.
 */
export default function M21RobotScanFrames() {
  const profiles = Array.from({ length: 9 }, (_, i) => 250 + i * 26);
  return (
    <figure>
      <svg viewBox="0 0 640 360" className="w-full h-auto" role="img" aria-label="Robot-mounted laser scanner frames and profile pitch">
        <defs>
          <marker id="m21rf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>

        {/* Robot base */}
        <rect x="40" y="290" width="80" height="30" fill="var(--panel-2)" stroke="var(--ink)" />
        <text x="80" y="340" fontSize="11" textAnchor="middle" fill="var(--ink)">robot base {'{B}'}</text>
        {/* Arm links */}
        <polyline points="80,290 110,180 220,110" fill="none" stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" />
        <circle cx="110" cy="180" r="7" fill="var(--panel)" stroke="var(--ink)" />
        {/* Flange / tool */}
        <rect x="215" y="95" width="30" height="28" fill="var(--panel)" stroke="var(--ink)" />
        <text x="230" y="86" fontSize="11" textAnchor="middle" fill="var(--ink)">flange / tool {'{T}'}</text>
        {/* Sensor */}
        <rect x="245" y="100" width="44" height="24" rx="3" fill="var(--panel)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="300" y="104" fontSize="11" fill="var(--accent)">sensor {'{S}'}</text>
        {/* Laser fan */}
        <polygon points="267,124 235,250 300,250" fill="var(--bad)" opacity="0.18" />
        <line x1="267" y1="124" x2="267" y2="250" stroke="var(--bad)" strokeWidth="1.5" />

        {/* Workpiece surface with profiles */}
        <rect x="200" y="250" width="420" height="40" fill="var(--panel-2)" stroke="var(--line)" />
        {profiles.map((x, i) => (
          <line key={x} x1={x} y1="252" x2={x} y2="288" stroke="var(--bad)" strokeWidth={i === 0 ? 2.5 : 1.5} />
        ))}
        <line x1={profiles[3]} y1="300" x2={profiles[4]} y2="300" stroke="var(--ink)" markerStart="url(#m21rf-arrow)" markerEnd="url(#m21rf-arrow)" />
        <text x={(profiles[3] + profiles[4]) / 2} y="316" fontSize="11" textAnchor="middle" fill="var(--ink)">Δy = v / f</text>

        {/* Motion arrow */}
        <line x1="300" y1="160" x2="440" y2="160" stroke="var(--accent)" strokeWidth="2" markerEnd="url(#m21rf-arrow)" />
        <text x="370" y="152" fontSize="12" textAnchor="middle" fill="var(--accent)">TCP speed v (e.g. 2500 mm/s)</text>

        {/* Transformation chain box */}
        <rect x="380" y="20" width="240" height="110" rx="6" fill="var(--panel)" stroke="var(--line)" />
        <text x="392" y="40" fontSize="11" fill="var(--ink)">For profile k with timestamp t_k:</text>
        <text x="392" y="60" fontSize="11" fill="var(--ink)">p_B = T_BT(t_k) · T_TS · p_S</text>
        <text x="392" y="80" fontSize="11" fill="var(--muted)">T_BT(t_k): robot pose interpolated at t_k</text>
        <text x="392" y="98" fontSize="11" fill="var(--muted)">T_TS: hand-eye calibration (constant)</text>
        <text x="392" y="116" fontSize="11" fill="var(--muted)">p_S = [x, 0, z, 1]ᵀ in the laser plane</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        A robot-mounted profiler. Each profile is a set of (x, z) points in the sensor frame. It is mapped to the robot base frame using the robot pose at the profile’s timestamp and the fixed hand-eye transform. The profile pitch is set by the TCP speed and the profile rate.
      </figcaption>
    </figure>
  );
}
