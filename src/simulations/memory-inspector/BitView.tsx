import type { BitOwner } from '@/lib/image/raw';
import { ownerColor } from './formats';

/** Bit-level view (bit 7 … bit 0) of every byte that stores part of the selected pixel. */
export default function BitView({ bytes, map, spp, w, selPixel, names }: {
  bytes: Uint8Array;
  map: BitOwner[][];
  spp: number;
  w: number;
  selPixel: number;
  names: string[];
}) {
  const idx: number[] = [];
  map.forEach((b, i) => {
    if (b.some((o) => o.s >= 0 && Math.floor(o.s / spp) === selPixel)) idx.push(i);
  });
  return (
    <div className="space-y-1.5 overflow-x-auto">
      {idx.map((i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-20 shrink-0 font-mono text-[11px] text-muted">
            byte {i} = {bytes[i].toString(16).toUpperCase().padStart(2, '0')}h
          </span>
          <div className="flex gap-0.5">
            {[7, 6, 5, 4, 3, 2, 1, 0].map((k) => {
              const o = map[i][k];
              const px = o.s >= 0 ? Math.floor(o.s / spp) : -1;
              const ch = o.s >= 0 ? o.s % spp : 0;
              const label = o.s < 0 ? 'pad' : o.b < 0 ? 'unused' : `${spp > 1 ? names[ch] : ''}b${o.b}`;
              const bit = (bytes[i] >> k) & 1;
              return (
                <div
                  key={k}
                  title={o.s < 0 ? `bit ${k}: padding` : `bit ${k}: pixel (${px % w},${Math.floor(px / w)})${spp > 1 ? ` ${names[ch]}` : ''} ${o.b < 0 ? 'unused container bit' : `bit ${o.b}`}`}
                  className={`flex h-10 w-10 flex-col items-center justify-center rounded border text-[10px] leading-tight ${px === selPixel ? 'border-accent border-2' : 'border-line'} ${o.s < 0 ? 'bg-warn-soft text-warn' : 'text-ink'}`}
                  style={{ background: px >= 0 ? ownerColor(px, o.b < 0 ? 0.1 : 0.3) : undefined }}
                >
                  <span className="font-mono text-sm font-semibold">{bit}</span>
                  <span className="text-muted">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-[11px] text-muted">Each box: stored bit value (top) and which sample bit it holds (bottom). Bit 7 is the MSB of the byte.</p>
    </div>
  );
}
