/**
 * m05 – Similar-triangle geometry linking sensor size, focal length, object
 * distance and field of view (thin-lens / pinhole model). Schematic, not to scale.
 */
export default function M05FovGeometry() {
  const L = 480;
  const A = 150;
  return (
    <figure>
      <svg viewBox="0 0 720 290" className="w-full h-auto" role="img" aria-label="Field of view geometry: the object field of view and the sensor dimension form similar triangles through the lens, with object distance u and image distance v">
        <defs>
          <marker id="m05f-h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
        <line x1={20} y1={A} x2={700} y2={A} stroke="var(--muted)" strokeDasharray="6 4" />
        {/* object / FOV */}
        <line x1={60} y1={40} x2={60} y2={260} stroke="var(--ok)" strokeWidth={4} />
        <text x={70} y={36} fontSize={12} fill="var(--ok)">object plane</text>
        <line x1={40} y1={40} x2={40} y2={260} stroke="var(--ink)" markerStart="url(#m05f-h)" markerEnd="url(#m05f-h)" />
        <text x={32} y={150} textAnchor="middle" fontSize={12} fill="var(--ink)" transform="rotate(-90 32 150)">FOV</text>
        {/* lens */}
        <ellipse cx={L} cy={A} rx={10} ry={60} fill="var(--accent)" opacity={0.2} stroke="var(--accent)" />
        <text x={L} y={80} textAnchor="middle" fontSize={11} fill="var(--accent)">lens (H, H′ merged)</text>
        {/* front of lens mechanical */}
        <line x1={440} y1={95} x2={440} y2={205} stroke="var(--line)" strokeWidth={2} />
        <text x={436} y={222} textAnchor="end" fontSize={10} fill="var(--muted)">front of lens</text>
        {/* sensor */}
        <line x1={640} y1={110} x2={640} y2={190} stroke="var(--info)" strokeWidth={4} />
        <text x={648} y={106} fontSize={12} fill="var(--info)">sensor</text>
        <line x1={660} y1={110} x2={660} y2={190} stroke="var(--ink)" markerStart="url(#m05f-h)" markerEnd="url(#m05f-h)" />
        <text x={672} y={154} fontSize={12} fill="var(--ink)">s</text>
        {/* chief rays */}
        <line x1={60} y1={40} x2={640} y2={190} stroke="var(--warn)" strokeWidth={1.6} />
        <line x1={60} y1={260} x2={640} y2={110} stroke="var(--warn)" strokeWidth={1.6} />
        {/* dimensions */}
        <line x1={60} y1={275} x2={L} y2={275} stroke="var(--ink)" markerStart="url(#m05f-h)" markerEnd="url(#m05f-h)" />
        <text x={270} y={270} textAnchor="middle" fontSize={12} fill="var(--ink)">u (object distance, to principal plane H)</text>
        <line x1={60} y1={240} x2={440} y2={240} stroke="var(--muted)" strokeDasharray="3 2" markerStart="url(#m05f-h)" markerEnd="url(#m05f-h)" />
        <text x={250} y={234} textAnchor="middle" fontSize={11} fill="var(--muted)">WD (working distance, to front of lens) &lt; u</text>
        <line x1={L} y1={275} x2={640} y2={275} stroke="var(--ink)" markerStart="url(#m05f-h)" markerEnd="url(#m05f-h)" />
        <text x={560} y={270} textAnchor="middle" fontSize={12} fill="var(--ink)">v = f (1 + m)</text>
        <text x={360} y={24} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">m = s / FOV = v / u    and    1/f = 1/u + 1/v</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Schematic (not to scale). The chief rays through the lens centre form similar triangles, so sensor size / FOV = v / u = magnification. Datasheet "working distance" is measured from the lens front, not from the principal plane, so WD and u differ by a lens-specific offset.
      </figcaption>
    </figure>
  );
}
