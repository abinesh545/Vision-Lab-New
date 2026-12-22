import { Badge, Callout } from '@/components/ui';
import { toBin, toHex } from '@/lib/pixelFormats';
import { CHANNEL_NAMES, cfaColor, reconstructionTaps, type CfaPattern, type Channel, type DemosaicMethod } from '@/lib/image/demosaic';
import type { BayerModel } from './model';

const fmtW = (w: number) => {
  const r = Math.round(w * 16) / 16;
  if (!Number.isInteger(r * 16)) return r.toFixed(4);
  let n = Math.abs(r * 16), d = 16;
  while (n % 2 === 0 && d > 1) {
    n /= 2;
    d /= 2;
  }
  return `${r < 0 ? '−' : ''}${d === 1 ? n : `${n}/${d}`}`;
};

/** What the selected photosite measured, and how its two missing channels are estimated. */
export default function SiteInspector({ model, sel, captured, decoded, method, bits }: {
  model: BayerModel;
  sel: { x: number; y: number };
  captured: CfaPattern;
  decoded: CfaPattern;
  method: DemosaicMethod;
  bits: number;
}) {
  const { size, raw, truth, recon } = model;
  const i = sel.y * size + sel.x;
  const v = raw[i];
  const real = cfaColor(captured, sel.x, sel.y);
  const assumed = cfaColor(decoded, sel.x, sel.y);
  const hexW = Math.ceil(bits / 4);
  return (
    <div className="space-y-3 text-sm">
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        <span className="text-muted">Photosite</span>
        <span className="font-mono">
          (x {sel.x}, y {sel.y})
        </span>
        <span className="text-muted">Colour filter</span>
        <span>
          <Badge tone={real === 0 ? 'bad' : real === 1 ? 'ok' : 'info'}>{CHANNEL_NAMES[real]}</Badge>{' '}
          {real !== assumed && <Badge tone="warn">decoder assumes {CHANNEL_NAMES[assumed]}</Badge>}
        </span>
        <span className="text-muted">Measured ({bits}-bit)</span>
        <span className="font-mono tabular-nums">
          {v} · {toHex(v, hexW)} · {toBin(v, bits)}
        </span>
        <span className="text-muted">True scene RGB</span>
        <span className="font-mono tabular-nums">{[0, 1, 2].map((c) => truth[3 * i + c]).join(', ')}</span>
      </div>
      <Callout kind="principle" title="One photosite = one number">
        This photosite measured <strong>only {CHANNEL_NAMES[real]}</strong> ({v}). Its{' '}
        {[0, 1, 2].filter((c) => c !== real).map((c) => CHANNEL_NAMES[c]).join(' and ')} values were never measured here: they are estimated from
        neighbours.
      </Callout>
      {([0, 1, 2] as Channel[]).map((c) => {
        const taps = reconstructionTaps(method, decoded, sel.x, sel.y, size, size, c);
        const est = recon[method][3 * i + c];
        const isOwn = c === assumed;
        return (
          <div key={c} className="rounded-md border border-line p-2">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <strong>{CHANNEL_NAMES[c]}</strong>
              {isOwn ? <Badge tone="ok">measured (copied)</Badge> : <Badge tone="accent">interpolated</Badge>}
              <span className="ml-auto font-mono text-xs tabular-nums">
                estimate {est} · truth {truth[3 * i + c]} · error {est - truth[3 * i + c] > 0 ? '+' : ''}
                {est - truth[3 * i + c]}
              </span>
            </div>
            {!isOwn && (
              <table className="w-full text-left text-xs">
                <thead className="text-muted">
                  <tr>
                    <th className="font-medium">Neighbour</th>
                    <th className="font-medium">Filter (real)</th>
                    <th className="font-medium">Value</th>
                    <th className="font-medium">Weight</th>
                    <th className="font-medium">w · v</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {taps.map((t) => {
                    const tv = raw[t.y * size + t.x];
                    const tc = cfaColor(captured, t.x, t.y);
                    const wrong = tc !== cfaColor(decoded, t.x, t.y);
                    return (
                      <tr key={`${t.x},${t.y}`} className={t.weight < 0 ? 'text-bad' : 'text-ink'}>
                        <td>
                          ({t.x}, {t.y})
                        </td>
                        <td className={wrong ? 'text-warn' : ''} title={wrong ? 'The decoder believes this photosite has a different filter' : undefined}>
                          {CHANNEL_NAMES[tc]}
                          {wrong ? ' (wrong!)' : ''}
                        </td>
                        <td>{tv}</td>
                        <td>{fmtW(t.weight)}</td>
                        <td>{(t.weight * tv).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {!isOwn && (
              <p className="mt-1 text-[11px] text-muted">
                Σ w·v = {taps.reduce((s, t) => s + t.weight * raw[t.y * size + t.x], 0).toFixed(2)} → rounded and clipped to 0…{model.max}
                {method === 'malvar' ? ' (Malvar adds a same-colour Laplacian correction; negative weights shown in red)' : ''}.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
