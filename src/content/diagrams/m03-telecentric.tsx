/**
 * m03 – Entocentric (conventional) vs object-side telecentric chief rays.
 */
export default function M03Telecentric() {
  return (
    <figure>
      <svg viewBox="0 0 760 280" className="w-full h-auto" role="img" aria-label="In a conventional lens chief rays converge to the entrance pupil so a part closer to the lens looks larger; in a telecentric lens chief rays are parallel to the axis so apparent size does not change with distance">
        <defs>
          <marker id="m03tc-h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
        {/* ---------- Entocentric ---------- */}
        <text x={180} y={20} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">Conventional (entocentric) lens</text>
        <line x1={20} y1={130} x2={350} y2={130} stroke="var(--muted)" strokeDasharray="6 4" />
        <ellipse cx={250} cy={130} rx={8} ry={40} fill="var(--accent)" opacity={0.2} stroke="var(--accent)" />
        <circle cx={250} cy={130} r={3} fill="var(--ink)" />
        <text x={250} y={185} textAnchor="middle" fontSize={10} fill="var(--muted)">entrance pupil</text>
        {/* two objects of equal size 40 px at different depths */}
        <line x1={60} y1={130} x2={60} y2={90} stroke="var(--ok)" strokeWidth={3} />
        <line x1={140} y1={130} x2={140} y2={90} stroke="var(--warn)" strokeWidth={3} />
        <line x1={60} y1={90} x2={250} y2={130} stroke="var(--ok)" strokeWidth={1.4} />
        <line x1={140} y1={90} x2={250} y2={130} stroke="var(--warn)" strokeWidth={1.4} />
        {/* image side */}
        <line x1={250} y1={130} x2={330} y2={130 + 40 * (80 / 190)} stroke="var(--ok)" strokeWidth={1.4} />
        <line x1={250} y1={130} x2={330} y2={130 + 40 * (80 / 110)} stroke="var(--warn)" strokeWidth={1.4} />
        <line x1={330} y1={80} x2={330} y2={180} stroke="var(--info)" strokeWidth={3} />
        <text x={60} y={150} textAnchor="middle" fontSize={10} fill="var(--ok)">far</text>
        <text x={140} y={150} textAnchor="middle" fontSize={10} fill="var(--warn)">near</text>
        <text x={180} y={230} textAnchor="middle" fontSize={11} fill="var(--ink)">Same-size parts: the nearer one images larger.</text>
        <text x={180} y={247} textAnchor="middle" fontSize={11} fill="var(--ink)">Magnification ∝ 1 / (distance to entrance pupil)</text>

        {/* ---------- Telecentric ---------- */}
        <text x={570} y={20} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">Object-side telecentric lens</text>
        <line x1={400} y1={130} x2={750} y2={130} stroke="var(--muted)" strokeDasharray="6 4" />
        <ellipse cx={560} cy={130} rx={10} ry={70} fill="var(--accent)" opacity={0.2} stroke="var(--accent)" />
        <text x={560} y={52} textAnchor="middle" fontSize={10} fill="var(--accent)">front lens ≥ field of view</text>
        {/* stop at back focal point */}
        <line x1={660} y1={95} x2={660} y2={124} stroke="var(--ink)" strokeWidth={4} />
        <line x1={660} y1={136} x2={660} y2={165} stroke="var(--ink)" strokeWidth={4} />
        <text x={660} y={185} textAnchor="middle" fontSize={10} fill="var(--muted)">stop at back focal point F′</text>
        <line x1={430} y1={130} x2={430} y2={90} stroke="var(--ok)" strokeWidth={3} />
        <line x1={500} y1={130} x2={500} y2={90} stroke="var(--warn)" strokeWidth={3} />
        <line x1={430} y1={90} x2={560} y2={90} stroke="var(--ok)" strokeWidth={1.6} />
        <line x1={500} y1={90.5} x2={560} y2={90.5} stroke="var(--warn)" strokeWidth={1.2} strokeDasharray="4 3" />
        <line x1={560} y1={90} x2={660} y2={130} stroke="var(--ink)" strokeWidth={1.4} />
        <line x1={660} y1={130} x2={730} y2={158} stroke="var(--ink)" strokeWidth={1.4} />
        <line x1={730} y1={80} x2={730} y2={180} stroke="var(--info)" strokeWidth={3} />
        <text x={430} y={150} textAnchor="middle" fontSize={10} fill="var(--ok)">far</text>
        <text x={500} y={150} textAnchor="middle" fontSize={10} fill="var(--warn)">near</text>
        <text x={575} y={230} textAnchor="middle" fontSize={11} fill="var(--ink)">Chief rays parallel to the axis in object space:</text>
        <text x={575} y={247} textAnchor="middle" fontSize={11} fill="var(--ink)">image size independent of object distance (within the telecentric depth).</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Telecentricity removes perspective (parallax) error: the aperture stop is placed at the back focal point of the front group, so the entrance pupil is at infinity and only rays parallel to the axis pass the stop.
      </figcaption>
    </figure>
  );
}
