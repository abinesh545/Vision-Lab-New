import type { ReactElement } from 'react';
/**
 * m01 – Specular, diffuse (Lambertian) and mixed reflection.
 */
function Panel({ x, title, kind }: { x: number; title: string; kind: 'specular' | 'diffuse' | 'mixed' }) {
  const cx = x + 120;
  const sy = 190;
  const lobe: ReactElement[] = [];
  if (kind !== 'specular') {
    // Lambertian: intensity ∝ cos θ → rays of length L·cos θ
    for (let a = -75; a <= 75; a += 15) {
      const r = (a * Math.PI) / 180;
      const L = (kind === 'mixed' ? 55 : 90) * Math.cos(r);
      lobe.push(<line key={a} x1={cx} y1={sy} x2={cx + L * Math.sin(r)} y2={sy - L * Math.cos(r)} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#m01r-a)" />);
    }
  }
  return (
    <g>
      <text x={cx} y={24} textAnchor="middle" fontSize={14} fontWeight={600} fill="var(--ink)">{title}</text>
      <rect x={x + 10} y={sy} width={220} height={14} fill="var(--panel-2)" stroke="var(--line)" />
      <line x1={cx} y1={sy} x2={cx} y2={60} stroke="var(--muted)" strokeDasharray="4 4" />
      {/* incident ray at 45° */}
      <line x1={cx - 100} y1={sy - 100} x2={cx} y2={sy} stroke="var(--warn)" strokeWidth={2.5} markerEnd="url(#m01r-w)" />
      {kind !== 'diffuse' && (
        <line x1={cx} y1={sy} x2={cx + (kind === 'mixed' ? 80 : 100)} y2={sy - (kind === 'mixed' ? 80 : 100)} stroke="var(--warn)" strokeWidth={kind === 'mixed' ? 2 : 2.5} markerEnd="url(#m01r-w)" />
      )}
      {lobe}
      <text x={cx} y={228} textAnchor="middle" fontSize={11} fill="var(--muted)">
        {kind === 'specular' ? 'θr = θi (mirror, polished metal, glass)' : kind === 'diffuse' ? 'I(θ) = I₀·cos θ (paper, matte plastic)' : 'diffuse + specular lobe (machined metal)'}
      </text>
    </g>
  );
}

export default function M01ReflectionTypes() {
  return (
    <figure>
      <svg viewBox="0 0 740 240" className="w-full h-auto" role="img" aria-label="Three panels comparing specular, Lambertian diffuse and mixed reflection">
        <defs>
          <marker id="m01r-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
          </marker>
          <marker id="m01r-w" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--warn)" />
          </marker>
        </defs>
        <Panel x={0} title="Specular" kind="specular" />
        <Panel x={250} title="Diffuse (Lambertian)" kind="diffuse" />
        <Panel x={500} title="Mixed (real surfaces)" kind="mixed" />
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Orange: incident and specularly reflected light. Blue: diffusely scattered light (arrow length ∝ radiant intensity, cos θ for a Lambertian surface). Where the camera sits relative to these lobes decides whether the surface looks bright or dark.
      </figcaption>
    </figure>
  );
}
