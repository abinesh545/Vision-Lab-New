/**
 * Rectified stereo geometry: similar triangles give Z = f·B / d.
 */
export default function M20StereoGeometry() {
  const P = { x: 380, y: 50 };
  const L = { x: 260, y: 300 };
  const R = { x: 500, y: 300 };
  const imgY = 250; // image plane (drawn in front of centres)
  // intersection of ray C->P with image plane y=imgY
  const hit = (C: { x: number; y: number }) => C.x + ((P.x - C.x) * (imgY - C.y)) / (P.y - C.y);
  const uL = hit(L);
  const uR = hit(R);
  return (
    <figure>
      <svg viewBox="0 0 760 380" className="w-full h-auto" role="img" aria-label="Rectified stereo geometry showing a scene point P, two camera centres separated by baseline B, image planes at focal length f, and the disparity between the two image positions">
        <defs>
          <marker id="m20-a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
          </marker>
        </defs>
        {/* image planes */}
        <line x1={190} y1={imgY} x2={330} y2={imgY} stroke="var(--info)" strokeWidth={3} />
        <line x1={430} y1={imgY} x2={570} y2={imgY} stroke="var(--info)" strokeWidth={3} />
        <text x={180} y={imgY - 8} textAnchor="end" fontSize={11} fill="var(--info)">left image row</text>
        <text x={580} y={imgY - 8} fontSize={11} fill="var(--info)">right image row (same row after rectification)</text>
        {/* rays */}
        <line x1={L.x} y1={L.y} x2={P.x} y2={P.y} stroke="var(--accent)" strokeWidth={1.8} />
        <line x1={R.x} y1={R.y} x2={P.x} y2={P.y} stroke="var(--accent)" strokeWidth={1.8} />
        {/* optical axes */}
        <line x1={L.x} y1={L.y} x2={L.x} y2={40} stroke="var(--line)" strokeDasharray="4 4" />
        <line x1={R.x} y1={R.y} x2={R.x} y2={40} stroke="var(--line)" strokeDasharray="4 4" />
        {/* point */}
        <circle cx={P.x} cy={P.y} r={6} fill="var(--warn)" />
        <text x={P.x + 12} y={P.y + 4} fontSize={12} fill="var(--ink)">P (X, Y, Z)</text>
        {/* centres */}
        <circle cx={L.x} cy={L.y} r={5} fill="var(--ink)" />
        <circle cx={R.x} cy={R.y} r={5} fill="var(--ink)" />
        <text x={L.x} y={L.y + 22} textAnchor="middle" fontSize={11} fill="var(--ink)">left centre O_L</text>
        <text x={R.x} y={R.y + 22} textAnchor="middle" fontSize={11} fill="var(--ink)">right centre O_R</text>
        {/* image points */}
        <circle cx={uL} cy={imgY} r={4} fill="var(--ok)" />
        <circle cx={uR} cy={imgY} r={4} fill="var(--ok)" />
        <text x={uL + 4} y={imgY + 16} fontSize={10.5} fill="var(--ok)">u_L</text>
        <text x={uR - 22} y={imgY + 16} fontSize={10.5} fill="var(--ok)">u_R</text>
        {/* baseline */}
        <line x1={L.x} y1={345} x2={R.x} y2={345} stroke="var(--muted)" markerStart="url(#m20-a)" markerEnd="url(#m20-a)" />
        <text x={380} y={340} textAnchor="middle" fontSize={12} fill="var(--ink)">baseline B</text>
        {/* f */}
        <line x1={170} y1={imgY} x2={170} y2={L.y} stroke="var(--muted)" markerStart="url(#m20-a)" markerEnd="url(#m20-a)" />
        <text x={160} y={(imgY + L.y) / 2 + 4} textAnchor="end" fontSize={12} fill="var(--ink)">f</text>
        {/* Z */}
        <line x1={660} y1={P.y} x2={660} y2={R.y} stroke="var(--muted)" markerStart="url(#m20-a)" markerEnd="url(#m20-a)" />
        <text x={670} y={(P.y + R.y) / 2} fontSize={12} fill="var(--ink)">Z</text>
        <text x={380} y={372} textAnchor="middle" fontSize={11.5} fill="var(--accent)">disparity d = u_L − u_R (pixels)   ·   Z = f·B / d</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Rectified (fronto-parallel) stereo pair. Image planes are drawn in front of the projection centres. Triangles P–O_L–O_R and P–u_L–u_R are similar, which gives the triangulation law.
      </figcaption>
    </figure>
  );
}
