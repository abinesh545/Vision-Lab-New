import { Stat } from '@/components/ui';
import { formatBytes, grouped } from '@/lib/units';
import type { LoadedImage } from './ImageLoader';

/** File / buffer size facts for the loaded image. */
export default function ImageInfo({ loaded }: { loaded: LoadedImage }) {
  const { width: w, height: h } = loaded.image;
  const px = w * h;
  const mp = px / 1e6;
  const fileBytes = loaded.fileSize;
  // File bits/px refer to the original (natural) resolution that the file encodes.
  const natPx = loaded.naturalWidth * loaded.naturalHeight;
  const buffers = [
    { label: 'Mono8', bpp: 1 },
    { label: 'RGB24', bpp: 3 },
    { label: 'RGBA32', bpp: 4 },
    { label: 'RGB48', bpp: 6 },
  ];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Dimensions" value={`${w}×${h}`} hint={loaded.downscaled ? `downscaled from ${loaded.naturalWidth}×${loaded.naturalHeight}` : undefined} />
        <Stat label="Megapixels" value={mp.toFixed(3)} unit="MP" hint={`${grouped(px)} px`} />
        <Stat label="File size" value={fileBytes != null ? formatBytes(fileBytes) : '—'} hint={loaded.fileType} />
        <Stat
          label="File bits / px"
          value={fileBytes != null ? ((fileBytes * 8) / natPx).toFixed(2) : '—'}
          hint={fileBytes != null ? `${((fileBytes / 1e3) / (natPx / 1e6)).toFixed(1)} KB/MP` : 'no file (generated)'}
        />
      </div>
      <div>
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Uncompressed buffer size (w × h × bytes/px)</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {buffers.map((b) => (
            <div key={b.label} className="rounded-md border border-line px-3 py-1.5 text-sm">
              <span className="text-muted">{b.label}</span>{' '}
              <span className="font-mono tabular-nums text-ink">{formatBytes(px * b.bpp)}</span>
              {fileBytes != null && loaded.naturalWidth === w && (
                <span className="block text-[11px] text-muted">file is {((fileBytes / (px * b.bpp)) * 100).toFixed(1)} % of this</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
