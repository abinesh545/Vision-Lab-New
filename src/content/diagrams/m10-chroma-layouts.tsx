/**
 * m10 — Chroma subsampling (4:4:4, 4:2:2, 4:2:0) and planar vs interleaved byte layouts.
 */
function Grid({ x, y, title, cw, ch, bpp }: { x: number; y: number; title: string; cw: number; ch: number; bpp: string }) {
  const s = 26;
  const els = [];
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++) {
      els.push(<rect key={`y${r}${c}`} x={x + c * s} y={y + r * s} width={s} height={s} fill="var(--panel-2)" stroke="var(--ink)" strokeWidth="0.6" />);
      els.push(<text key={`t${r}${c}`} x={x + c * s + 6} y={y + r * s + 12} fontSize="9" fill="var(--ink)">Y</text>);
    }
  for (let r = 0; r < 2; r += ch)
    for (let c = 0; c < 4; c += cw) {
      const cx = x + (c + cw / 2) * s;
      const cy = y + (r + ch / 2) * s;
      els.push(<circle key={`c${r}${c}`} cx={cx + (cw === 1 ? 4 : 0)} cy={cy + (ch === 1 ? 4 : 0)} r="5" fill="var(--accent)" opacity="0.7" />);
    }
  return (
    <g>
      <text x={x + 2 * s} y={y - 8} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--ink)">{title}</text>
      {els}
      <text x={x + 2 * s} y={y + 2 * s + 16} textAnchor="middle" fontSize="10" fill="var(--muted)">{bpp}</text>
    </g>
  );
}

function Bytes({ x, y, label, cells }: { x: number; y: number; label: string; cells: { t: string; k: 'y' | 'u' | 'v' }[] }) {
  const w = 34;
  const fill = { y: 'var(--panel-2)', u: 'var(--info)', v: 'var(--bad)' } as const;
  return (
    <g>
      <text x={x} y={y + 15} fontSize="11" fontWeight="600" fill="var(--ink)">{label}</text>
      {cells.map((c, i) => (
        <g key={i}>
          <rect x={x + 110 + i * w} y={y} width={w} height="22" fill={fill[c.k]} opacity={c.k === 'y' ? 1 : 0.35} stroke="var(--ink)" strokeWidth="0.5" />
          <text x={x + 110 + i * w + w / 2} y={y + 15} textAnchor="middle" fontSize="10" fill="var(--ink)">{c.t}</text>
        </g>
      ))}
    </g>
  );
}

export default function M10ChromaLayouts() {
  const yuyv = ['Y0', 'U0', 'Y1', 'V0', 'Y2', 'U2', 'Y3', 'V2'].map((t) => ({ t, k: (t[0] === 'Y' ? 'y' : t[0] === 'U' ? 'u' : 'v') as 'y' | 'u' | 'v' }));
  const uyvy = ['U0', 'Y0', 'V0', 'Y1', 'U2', 'Y2', 'V2', 'Y3'].map((t) => ({ t, k: (t[0] === 'Y' ? 'y' : t[0] === 'U' ? 'u' : 'v') as 'y' | 'u' | 'v' }));
  const nv12 = ['Y…', 'Y…', 'Y…', '|', 'U', 'V', 'U', 'V'].map((t) => ({ t, k: (t === 'U' ? 'u' : t === 'V' ? 'v' : 'y') as 'y' | 'u' | 'v' }));
  const i420 = ['Y…', 'Y…', '|', 'U…', 'U…', '|', 'V…', 'V…'].map((t) => ({ t, k: (t[0] === 'U' ? 'u' : t[0] === 'V' ? 'v' : 'y') as 'y' | 'u' | 'v' }));
  return (
    <figure className="my-6">
      <svg viewBox="0 0 760 330" className="w-full h-auto" role="img" aria-label="Chroma subsampling grids for 4:4:4, 4:2:2 and 4:2:0 showing where chroma samples sit relative to luma samples, plus byte layouts of YUYV, UYVY, NV12 and I420">
        <Grid x={40} y={40} title="4:4:4" cw={1} ch={1} bpp="3 B/px (8-bit)" />
        <Grid x={300} y={40} title="4:2:2" cw={2} ch={1} bpp="2 B/px" />
        <Grid x={560} y={40} title="4:2:0" cw={2} ch={2} bpp="1.5 B/px" />
        <text x="380" y="140" textAnchor="middle" fontSize="10" fill="var(--muted)">square = Y (luma) sample, dot = one Cb + one Cr pair (chroma siting varies by standard)</text>
        <Bytes x={40} y={170} label="YUYV (YUY2)" cells={yuyv} />
        <Bytes x={40} y={200} label="UYVY" cells={uyvy} />
        <Bytes x={40} y={240} label="NV12" cells={nv12} />
        <Bytes x={40} y={270} label="I420 (YU12)" cells={i420} />
        <text x="440" y="185" fontSize="10" fill="var(--muted)">packed / interleaved 4:2:2: 4 bytes per 2 pixels</text>
        <text x="440" y="255" fontSize="10" fill="var(--muted)">semi-planar 4:2:0: Y plane, then interleaved UV plane</text>
        <text x="440" y="285" fontSize="10" fill="var(--muted)">planar 4:2:0: Y plane, U plane, V plane</text>
        <text x="380" y="318" textAnchor="middle" fontSize="10" fill="var(--muted)">U ≡ Cb, V ≡ Cr in common digital usage. NV21 swaps the order to V,U.</text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-muted">
        Top: how many chroma samples are kept per 4×2 block of pixels. Bottom: the byte order of common 8-bit YUV buffers in memory.
      </figcaption>
    </figure>
  );
}
