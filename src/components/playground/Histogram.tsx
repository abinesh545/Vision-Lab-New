import { useMemo, useState } from 'react';
import { Toggle } from '@/components/ui';
import { fromRGBA, histStats, histogram, toGray, type Luma } from '@/lib/image/color';
import type { RGBAImage } from './canvasUtils';

const SERIES = [
  { key: 'R', color: '#e5484d' },
  { key: 'G', color: '#30a46c' },
  { key: 'B', color: '#3e63dd' },
  { key: 'Gray', color: 'var(--ink)' },
] as const;

/** Per-channel + gray histograms (SVG) with min/max/mean/std. */
export default function Histogram({ image, luma, markers = [] }: { image: RGBAImage; luma: Luma; markers?: { value: number; label: string }[] }) {
  const [show, setShow] = useState<Record<string, boolean>>({ R: true, G: true, B: true, Gray: true });
  const [log, setLog] = useState(false);
  const data = useMemo(() => {
    const img = fromRGBA(image.data, image.width, image.height);
    const hists = [histogram(img, 0), histogram(img, 1), histogram(img, 2), histogram(toGray(img, luma))];
    return hists.map((h) => ({ h, s: histStats(h) }));
  }, [image, luma]);

  const W = 512, H = 160;
  const f = (n: number) => (log ? Math.log10(1 + n) : n);
  let maxV = 1;
  data.forEach((d, i) => {
    if (show[SERIES[i].key]) for (let v = 0; v < 256; v++) maxV = Math.max(maxV, f(d.h[v]));
  });
  const path = (h: Uint32Array) => {
    let p = `M0 ${H}`;
    for (let v = 0; v < 256; v++) p += ` L${(v / 255) * W} ${H - (f(h[v]) / maxV) * H}`;
    return p + ` L${W} ${H}`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
        {SERIES.map((s) => (
          <Toggle key={s.key} label={<span style={{ color: s.color }}>{s.key}</span>} checked={show[s.key]} onChange={(v) => setShow({ ...show, [s.key]: v })} />
        ))}
        <Toggle label="Log scale" checked={log} onChange={setLog} />
      </div>
      <svg viewBox={`0 0 ${W} ${H + 14}`} className="h-auto w-full" role="img" aria-label="Histogram of pixel values 0 to 255">
        <rect x={0} y={0} width={W} height={H} fill="var(--panel-2)" />
        {data.map((d, i) =>
          show[SERIES[i].key] ? (
            <path key={i} d={path(d.h)} fill={SERIES[i].color} fillOpacity={0.12} stroke={SERIES[i].color} strokeWidth={1.2} />
          ) : null,
        )}
        {markers.map((m) => (
          <g key={m.label}>
            <line x1={(m.value / 255) * W} x2={(m.value / 255) * W} y1={0} y2={H} stroke="var(--accent)" strokeDasharray="4 3" strokeWidth={1.5} />
            <text x={(m.value / 255) * W + 3} y={12} fontSize={10} fill="var(--accent)">
              {m.label}
            </text>
          </g>
        ))}
        {[0, 64, 128, 192, 255].map((t) => (
          <text key={t} x={(t / 255) * W} y={H + 11} fontSize={9} fill="var(--muted)" textAnchor={t === 0 ? 'start' : t === 255 ? 'end' : 'middle'}>
            {t}
          </text>
        ))}
      </svg>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-muted">
            <tr>
              <th className="py-1 pr-3 font-medium">Channel</th>
              <th className="pr-3 font-medium">Min</th>
              <th className="pr-3 font-medium">Max</th>
              <th className="pr-3 font-medium">Mean</th>
              <th className="pr-3 font-medium">Std</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums text-ink">
            {data.map((d, i) => (
              <tr key={i} className="border-t border-line">
                <td className="py-1 pr-3 font-sans" style={{ color: SERIES[i].color }}>
                  {SERIES[i].key === 'Gray' ? `Gray (${luma === 'bt601' ? 'BT.601' : 'BT.709'})` : SERIES[i].key}
                </td>
                <td className="pr-3">{d.s.min}</td>
                <td className="pr-3">{d.s.max}</td>
                <td className="pr-3">{d.s.mean.toFixed(2)}</td>
                <td className="pr-3">{d.s.std.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
