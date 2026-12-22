import { decodeFrame } from '@/lib/image/raw';
import { DECODER_FORMATS } from './presets';

/** The same bytes decoded under every format (first samples of row 0). */
export default function CompareTable({ bytes, width, height, stride, current, onPick }: {
  bytes: Uint8Array;
  width: number;
  height: number;
  stride: number;
  current: string;
  onPick: (f: string) => void;
}) {
  return (
    <div className="max-h-96 overflow-auto rounded border border-line">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-panel text-muted">
          <tr>
            <th className="px-2 py-1 font-medium">Format</th>
            <th className="px-2 font-medium">First samples (row 0)</th>
          </tr>
        </thead>
        <tbody>
          {DECODER_FORMATS.map((f) => {
            const r = decodeFrame(bytes, f, width, height, stride);
            const spp = r.layout?.samplesPerPixel ?? 1;
            return (
              <tr key={f} className={f === current ? 'bg-accent-soft/50' : 'border-t border-line'}>
                <td className="px-2 py-1">
                  <button type="button" className="text-accent hover:underline" onClick={() => onPick(f)}>
                    {f}
                  </button>
                </td>
                <td className="px-2 font-mono tabular-nums">
                  {r.samples ? r.samples.slice(0, Math.min(8, width) * spp).join(', ') + (width * spp > 8 * spp ? ' …' : '') : <span className="text-bad">{r.errors[0]}</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
