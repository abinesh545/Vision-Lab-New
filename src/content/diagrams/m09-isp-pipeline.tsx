/**
 * m09 — Canonical ISP pipeline from RAW Bayer to RGB to grayscale.
 */
const STAGES: { label: string; sub: string; domain: 'raw' | 'rgb' | 'out' }[] = [
  { label: 'Black level', sub: 'subtract offset', domain: 'raw' },
  { label: 'Defect corr.', sub: 'hot/dead px', domain: 'raw' },
  { label: 'Lens shading', sub: 'gain map', domain: 'raw' },
  { label: 'White balance', sub: 'R,B gains', domain: 'raw' },
  { label: 'Demosaic', sub: '1 → 3 samples', domain: 'raw' },
  { label: 'Colour matrix', sub: '3×3 CCM', domain: 'rgb' },
  { label: 'Noise reduct.', sub: 'spatial/temporal', domain: 'rgb' },
  { label: 'Gamma', sub: 'sRGB OETF', domain: 'rgb' },
  { label: 'Sharpen', sub: 'unsharp mask', domain: 'rgb' },
  { label: 'Output', sub: 'RGB / YUV / Mono', domain: 'out' },
];

const FILL = { raw: 'var(--warn)', rgb: 'var(--accent)', out: 'var(--ok)' } as const;

export default function M09IspPipeline() {
  const bw = 132;
  const bh = 50;
  const gap = 18;
  return (
    <figure className="my-6">
      <svg viewBox="0 0 760 400" className="w-full h-auto" role="img" aria-label="ISP pipeline: RAW Bayer passes through black level, defect correction, lens shading, white balance and demosaicing in the Bayer domain, then colour matrix, noise reduction, gamma and sharpening in the RGB domain, then output as RGB, YUV or grayscale">
        <text x="380" y="20" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">Canonical ISP order (one common arrangement — vendors differ)</text>
        {STAGES.map((s, i) => {
          const row = i < 5 ? 0 : 1;
          const col = row === 0 ? i : 9 - i;
          const x = 20 + col * (bw + gap);
          const y = 50 + row * 110;
          return (
            <g key={s.label}>
              <rect x={x} y={y} width={bw} height={bh} rx="6" fill={FILL[s.domain]} opacity="0.18" stroke={FILL[s.domain]} strokeWidth="1.5" />
              <text x={x + bw / 2} y={y + 21} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink)">{s.label}</text>
              <text x={x + bw / 2} y={y + 38} textAnchor="middle" fontSize="10" fill="var(--muted)">{s.sub}</text>
              {row === 0 && i < 4 && <line x1={x + bw} y1={y + bh / 2} x2={x + bw + gap} y2={y + bh / 2} stroke="var(--ink)" markerEnd="url(#m09a)" />}
              {row === 1 && i < 9 && <line x1={x} y1={y + bh / 2} x2={x - gap} y2={y + bh / 2} stroke="var(--ink)" markerEnd="url(#m09a)" />}
            </g>
          );
        })}
        <path d={`M ${20 + 4 * (bw + gap) + bw / 2} 100 L ${20 + 4 * (bw + gap) + bw / 2} 160`} stroke="var(--ink)" markerEnd="url(#m09a)" />
        <text x="20" y="122" fontSize="11" fill="var(--warn)">Bayer domain: 1 sample / pixel, linear</text>
        <text x="20" y="232" fontSize="11" fill="var(--accent)">RGB domain: 3 samples / pixel</text>

        {/* RAW -> RGB -> gray visual */}
        {(() => {
          const s = 16;
          const tile = ['R', 'G', 'G', 'B'];
          const col: Record<string, string> = { R: 'var(--bad)', G: 'var(--ok)', B: 'var(--info)' };
          const els = [];
          for (let r = 0; r < 4; r++)
            for (let c = 0; c < 4; c++) {
              const ch = tile[(r % 2) * 2 + (c % 2)];
              els.push(<rect key={`a${r}${c}`} x={80 + c * s} y={270 + r * s} width={s} height={s} fill={col[ch]} opacity="0.55" stroke="var(--ink)" strokeWidth="0.3" />);
              els.push(
                <g key={`b${r}${c}`}>
                  <rect x={320 + c * s} y={270 + r * s} width={s / 3} height={s} fill="var(--bad)" opacity="0.55" />
                  <rect x={320 + c * s + s / 3} y={270 + r * s} width={s / 3} height={s} fill="var(--ok)" opacity="0.55" />
                  <rect x={320 + c * s + (2 * s) / 3} y={270 + r * s} width={s / 3} height={s} fill="var(--info)" opacity="0.55" />
                </g>,
              );
              els.push(<rect key={`c${r}${c}`} x={560 + c * s} y={270 + r * s} width={s} height={s} fill="var(--muted)" opacity={0.25 + 0.1 * ((r + c) % 3)} stroke="var(--ink)" strokeWidth="0.3" />);
            }
          return els;
        })()}
        <line x1="160" y1="302" x2="310" y2="302" stroke="var(--ink)" markerEnd="url(#m09a)" />
        <text x="235" y="296" textAnchor="middle" fontSize="10" fill="var(--ink)">demosaic</text>
        <line x1="400" y1="302" x2="550" y2="302" stroke="var(--ink)" markerEnd="url(#m09a)" />
        <text x="475" y="296" textAnchor="middle" fontSize="10" fill="var(--ink)">Y = wR·R + wG·G + wB·B</text>
        <text x="112" y="356" textAnchor="middle" fontSize="11" fill="var(--ink)">RAW Bayer (1 B/px @ 8 bit)</text>
        <text x="352" y="356" textAnchor="middle" fontSize="11" fill="var(--ink)">RGB24 (3 B/px)</text>
        <text x="592" y="356" textAnchor="middle" fontSize="11" fill="var(--ink)">Grayscale (1 B/px)</text>
        <text x="380" y="386" textAnchor="middle" fontSize="10" fill="var(--muted)">Gray from a colour camera is interpolated luma — not the same as a native monochrome sensor.</text>
        <defs>
          <marker id="m09a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
          </marker>
        </defs>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Stages before demosaicing operate on the linear one-sample-per-pixel mosaic; stages after it operate on three-channel RGB. The bottom strip shows the data shape at each step.
      </figcaption>
    </figure>
  );
}
