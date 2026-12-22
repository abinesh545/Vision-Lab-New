/**
 * Typical machine-vision measurement pipeline from acquisition to a validated
 * metric result, with representative algorithms per stage.
 */
const stages = [
  { title: 'Acquire', items: ['Mat / buffer', 'ROI view', 'BGR → Gray'] },
  { title: 'Pre-process', items: ['Gaussian', 'Median', 'Histogram'] },
  { title: 'Segment', items: ['Otsu / adaptive', 'Morphology', 'Components'] },
  { title: 'Features', items: ['Contours', 'Blobs / moments', 'Canny / Sobel'] },
  { title: 'Fit & match', items: ['Sub-pixel edges', 'LSQ / RANSAC', 'NCC / shape'] },
  { title: 'To world', items: ['Calibration', 'Homography', 'mm / px'] },
  { title: 'Validate', items: ['Gauge R&R', 'Golden samples', 'Bias / drift'] },
];

export default function M24MeasurementPipeline() {
  const w = 84;
  const gap = 6;
  return (
    <figure>
      <svg viewBox="0 0 640 170" className="w-full h-auto" role="img" aria-label="Measurement pipeline: acquire, pre-process, segment, features, fit and match, convert to world units, validate">
        <defs>
          <marker id="m24-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
          </marker>
        </defs>
        {stages.map((s, i) => {
          const x = 8 + i * (w + gap);
          const last = i === stages.length - 1;
          return (
            <g key={s.title}>
              <rect x={x} y="20" width={w} height="120" rx="6" fill={last ? 'var(--ok)' : 'var(--panel-2)'} fillOpacity={last ? 0.15 : 1} stroke={i === 4 || i === 5 ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + w / 2} y="42" fontSize="11" fontWeight="600" textAnchor="middle" fill="var(--ink)">{s.title}</text>
              {s.items.map((it, j) => (
                <text key={it} x={x + w / 2} y={70 + j * 22} fontSize="9.5" textAnchor="middle" fill="var(--muted)">{it}</text>
              ))}
              {!last && <line x1={x + w} y1="80" x2={x + w + gap} y2="80" stroke="var(--muted)" markerEnd="url(#m24-arrow)" />}
            </g>
          );
        })}
        <text x="320" y="162" fontSize="10" textAnchor="middle" fill="var(--muted)">Highlighted stages decide metric accuracy; all others mostly decide robustness.</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        A typical 2D measurement pipeline. Robust segmentation finds the feature; sub-pixel fitting and calibration determine how accurately it is measured; validation proves it.
      </figcaption>
    </figure>
  );
}
