import clsx from 'clsx';
import type { BitOwner, Layout } from '@/lib/image/raw';
import { ownerColor } from './formats';

/** Hex dump of the frame buffer; bytes are coloured by the pixel(s) whose bits they hold. */
export default function ByteView({ bytes, map, layout, w, h, selPixel, selByte, onSelectByte }: {
  bytes: Uint8Array;
  map: BitOwner[][];
  layout: Layout;
  w: number;
  h: number;
  selPixel: number;
  selByte: number | null;
  onSelectByte: (i: number) => void;
}) {
  const spp = layout.samplesPerPixel;
  const perLine = layout.continuous ? Math.max(4, Math.min(16, layout.rowBytes)) : layout.stride;
  const lines = Math.ceil(bytes.length / perLine);
  // Bit position of each row start in the continuous case.
  const rowStartByte = (y: number) => (layout.continuous ? Math.floor((y * w * layout.format.bitsPerPixel) / 8) : y * layout.stride);
  const rowStarts = new Map(Array.from({ length: h }, (_, y) => [rowStartByte(y), y]));
  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-0.5 font-mono text-[11px]">
        <tbody>
          {Array.from({ length: lines }, (_, li) => (
            <tr key={li}>
              <th scope="row" className="pr-2 text-right font-normal text-muted">
                {(li * perLine).toString().padStart(3, '0')}
              </th>
              {Array.from({ length: Math.min(perLine, bytes.length - li * perLine) }, (_, k) => {
                const i = li * perLine + k;
                const owners = [...new Set(map[i].filter((o) => o.s >= 0).map((o) => Math.floor(o.s / spp)))];
                const padding = owners.length === 0;
                const mine = owners.includes(selPixel);
                const rowY = rowStarts.get(i);
                const bg =
                  owners.length === 1
                    ? ownerColor(owners[0])
                    : owners.length > 1
                      ? `linear-gradient(135deg, ${owners.map((o, j) => `${ownerColor(o)} ${(j * 100) / owners.length}% ${((j + 1) * 100) / owners.length}%`).join(', ')})`
                      : undefined;
                return (
                  <td key={k} className="p-0">
                    <button
                      type="button"
                      onClick={() => onSelectByte(i)}
                      title={`byte ${i}${padding ? ' · padding' : ` · pixel(s) ${owners.map((o) => `(${o % w},${Math.floor(o / w)})`).join(' ')}`}${rowY !== undefined ? ` · row ${rowY} starts here` : ''}`}
                      aria-label={`Byte ${i}, value ${bytes[i]}${padding ? ', padding' : ''}`}
                      aria-pressed={selByte === i}
                      className={clsx(
                        'relative h-7 w-8 rounded text-center tabular-nums',
                        padding ? 'border border-dashed border-warn bg-warn-soft text-warn' : 'border border-line text-ink',
                        mine && 'ring-2 ring-accent',
                        selByte === i && 'outline outline-2 outline-ink',
                      )}
                      style={{ background: bg }}
                    >
                      {bytes[i].toString(16).toUpperCase().padStart(2, '0')}
                      {rowY !== undefined && <span className="absolute -top-1 left-0 rounded bg-accent px-0.5 text-[8px] leading-none text-accent-ink">y{rowY}</span>}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
