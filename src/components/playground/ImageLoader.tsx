import { useRef, useState } from 'react';
import clsx from 'clsx';
import { ImagePlus, Sparkles, Upload } from 'lucide-react';
import { Button, Callout } from '@/components/ui';
import { toRGBA } from '@/lib/image/color';
import { makeSampleImage } from '@/lib/image/synthetic';
import { decodeBlob, probeSize, type RGBAImage } from './canvasUtils';

export const MAX_PIXELS = 12e6;

export interface LoadedImage {
  image: RGBAImage;
  name: string;
  /** Bytes of the original file (null for the generated sample). */
  fileSize: number | null;
  fileType: string;
  naturalWidth: number;
  naturalHeight: number;
  downscaled: boolean;
}

export function sampleImage(): LoadedImage {
  const img = makeSampleImage(640, 480, 4);
  return {
    image: { width: img.width, height: img.height, data: toRGBA(img) },
    name: 'synthetic-sample',
    fileSize: null,
    fileType: 'generated in memory',
    naturalWidth: img.width,
    naturalHeight: img.height,
    downscaled: false,
  };
}

export default function ImageLoader({ onLoad, compact = false }: { onLoad: (img: LoadedImage) => void; compact?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState<{ file: File; width: number; height: number } | null>(null);

  const load = async (file: File, maxPixels: number) => {
    setLoading(true);
    setError(null);
    try {
      const r = await decodeBlob(file, maxPixels);
      onLoad({
        image: { width: r.width, height: r.height, data: r.data },
        name: file.name,
        fileSize: file.size,
        fileType: file.type || 'unknown',
        naturalWidth: r.naturalWidth,
        naturalHeight: r.naturalHeight,
        downscaled: r.width !== r.naturalWidth,
      });
      setPending(null);
    } catch {
      setError(`Could not decode "${file.name}". Use a browser-supported format (PNG, JPEG, WebP, GIF, BMP, AVIF…).`);
    } finally {
      setLoading(false);
    }
  };

  const handle = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && file.type !== '') {
      setError(`"${file.name}" is not an image (${file.type}).`);
      return;
    }
    try {
      const s = await probeSize(file);
      if (s.width * s.height > MAX_PIXELS) setPending({ file, ...s });
      else await load(file, Infinity);
    } catch {
      setError(`Could not decode "${file.name}".`);
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handle(e.dataTransfer.files[0]);
        }}
        className={clsx(
          'flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-4 text-center transition-colors',
          compact ? 'py-4' : 'py-8',
          drag ? 'border-accent bg-accent-soft/40' : 'border-line',
        )}
      >
        <ImagePlus className="text-muted" size={compact ? 22 : 30} aria-hidden />
        <p className="text-sm text-muted">Drop an image here, or</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={() => inputRef.current?.click()} disabled={loading}>
            <Upload size={15} /> Choose file
          </Button>
          <Button onClick={() => onLoad(sampleImage())} disabled={loading}>
            <Sparkles size={15} /> Load sample
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Choose image file"
          onChange={(e) => {
            handle(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {loading && <p className="text-xs text-muted">Decoding…</p>}
      </div>
      {error && <p className="text-sm text-bad">{error}</p>}
      {pending && (
        <Callout kind="warning" title="Large image">
          <p>
            {pending.file.name} is {pending.width}×{pending.height} = {((pending.width * pending.height) / 1e6).toFixed(1)} MP. Above{' '}
            {MAX_PIXELS / 1e6} MP every RGBA copy needs ≈{((pending.width * pending.height * 4) / 1e6).toFixed(0)} MB and operations such as
            median or morphology become slow. Downscaling is recommended.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="primary" size="sm" onClick={() => load(pending.file, MAX_PIXELS)}>
              Downscale to ≤ {MAX_PIXELS / 1e6} MP
            </Button>
            <Button size="sm" onClick={() => load(pending.file, Infinity)}>
              Load full resolution anyway
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
              Cancel
            </Button>
          </div>
        </Callout>
      )}
    </div>
  );
}
