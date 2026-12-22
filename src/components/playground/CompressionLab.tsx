import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, NumberField, Segmented, Slider, Stat } from '@/components/ui';
import { diffMapRGBA, formatPsnr } from '@/lib/image/metrics';
import { formatBytes } from '@/lib/units';
import InspectableCanvas from './InspectableCanvas';
import ZoomView from './ZoomView';
import { imageToCanvas, supportsEncode, type RGBAImage } from './canvasUtils';
import { CODEC_LABEL, encodeAndMeasure, type Codec, type EncodeResult } from './compression';

/** Browser codec lab: size, compression ratio, PSNR, difference map and zoom on 8×8 blocks. */
export default function CompressionLab({ source }: { source: RGBAImage }) {
  const webp = useMemo(() => supportsEncode('image/webp'), []);
  const [codec, setCodec] = useState<Codec>('image/jpeg');
  const [quality, setQuality] = useState(50);
  const [gain, setGain] = useState(8);
  const [res, setRes] = useState<EncodeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<{ x: number; y: number }>({ x: source.width >> 1, y: source.height >> 1 });
  const [win, setWin] = useState(32);
  const [sweep, setSweep] = useState<EncodeResult[] | null>(null);
  const srcCanvas = useMemo(() => imageToCanvas(source), [source]);

  useEffect(() => {
    setZoom({ x: source.width >> 1, y: source.height >> 1 });
    setSweep(null);
  }, [source]);

  useEffect(() => {
    let cancelled = false;
    setBusy(true);
    const t = setTimeout(() => {
      encodeAndMeasure(source, codec, quality, srcCanvas)
        .then((r) => !cancelled && (setRes(r), setError(null)))
        .catch((e) => !cancelled && setError(String(e)))
        .finally(() => !cancelled && setBusy(false));
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [source, srcCanvas, codec, quality]);

  const diff = useMemo(() => (res ? { width: source.width, height: source.height, data: diffMapRGBA(source.data, res.decoded.data, gain).data } : null), [res, source, gain]);
  const px = source.width * source.height;
  const rgb24 = px * 3;

  const runSweep = async () => {
    const out: EncodeResult[] = [];
    for (const q of [10, 30, 50, 70, 85, 95, 100]) out.push(await encodeAndMeasure(source, 'image/jpeg', q, srcCanvas));
    if (webp) for (const q of [50, 90]) out.push(await encodeAndMeasure(source, 'image/webp', q, srcCanvas));
    out.push(await encodeAndMeasure(source, 'image/png', 100, srcCanvas));
    setSweep(out);
  };

  const codecs: Codec[] = webp ? ['image/jpeg', 'image/webp', 'image/png'] : ['image/jpeg', 'image/png'];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <Segmented label="Codec" value={codec} onChange={setCodec} options={codecs.map((c) => ({ value: c, label: CODEC_LABEL[c] }))} />
        {codec !== 'image/png' && (
          <div className="w-56">
            <Slider label="Quality" min={1} max={100} value={quality} onChange={setQuality} />
          </div>
        )}
        {!webp && <Badge tone="warn">WebP encoding not supported by this browser</Badge>}
        {busy && <Badge tone="info">encoding…</Badge>}
      </div>
      {error && <p className="text-sm text-bad">{error}</p>}
      {res && (
        <>
          {res.actualType !== res.codec && <p className="text-sm text-warn">The browser produced {res.actualType} instead of {res.codec}.</p>}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
            <Stat label="Encoded size" value={formatBytes(res.bytes)} />
            <Stat label="Ratio vs RGB24" value={`${(rgb24 / res.bytes).toFixed(1)} : 1`} hint={`RGB24 = ${formatBytes(rgb24)}`} />
            <Stat label="Bits / px" value={((res.bytes * 8) / px).toFixed(3)} />
            <Stat label="KB / MP" value={(res.bytes / 1e3 / (px / 1e6)).toFixed(1)} />
            <Stat label="PSNR (RGB)" value={formatPsnr(res.psnr)} tone={res.psnr > 40 ? 'ok' : res.psnr > 30 ? 'warn' : 'bad'} />
            <Stat label="Max |error|" value={res.maxAbs} unit="levels" />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <InspectableCanvas image={res.decoded} luma="bt601" label={`Decoded ${CODEC_LABEL[res.codec]}${res.quality != null ? ` q${res.quality}` : ''}`} />
            {diff && (
              <div className="space-y-2">
                <ClickToZoom image={diff} onPick={setZoom} label={`|original − decoded| × ${gain} (click to zoom)`} />
                <Slider label="Difference gain" min={1} max={64} value={gain} onChange={setGain} unit="×" />
              </div>
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-end gap-4">
              <div className="w-48">
                <Slider label="Zoom window" min={16} max={64} step={8} value={win} onChange={setWin} unit="px" />
              </div>
              <div className="w-24">
                <NumberField label="Centre x" value={zoom.x} min={0} max={source.width - 1} step={1} onChange={(v) => setZoom({ ...zoom, x: Math.max(0, Math.min(source.width - 1, Math.round(Number(v) || 0))) })} />
              </div>
              <div className="w-24">
                <NumberField label="Centre y" value={zoom.y} min={0} max={source.height - 1} step={1} onChange={(v) => setZoom({ ...zoom, y: Math.max(0, Math.min(source.height - 1, Math.round(Number(v) || 0))) })} />
              </div>
              <span className="text-xs text-muted">
 Yellow lines = 8×8 JPEG block grid. Click the difference map to move the window.
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <ZoomView image={source} cx={zoom.x} cy={zoom.y} win={win} label="Original" />
              <ZoomView image={res.decoded} cx={zoom.x} cy={zoom.y} win={win} label="Decoded" />
              {diff && <ZoomView image={diff} cx={zoom.x} cy={zoom.y} win={win} label="Difference" />}
            </div>
          </div>
        </>
      )}
      <div className="space-y-2">
        <Button size="sm" onClick={runSweep}>
          Run quality sweep
        </Button>
        {sweep && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 pr-3 font-medium">Codec</th>
                  <th className="pr-3 font-medium">Size</th>
                  <th className="pr-3 font-medium">Ratio</th>
                  <th className="pr-3 font-medium">bits/px</th>
                  <th className="pr-3 font-medium">PSNR</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums text-ink">
                {sweep.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="py-1 pr-3 font-sans">
                      {CODEC_LABEL[r.codec]} {r.quality != null ? `q${r.quality}` : '(lossless)'}
                    </td>
                    <td className="pr-3">{formatBytes(r.bytes)}</td>
                    <td className="pr-3">{(rgb24 / r.bytes).toFixed(1)}:1</td>
                    <td className="pr-3">{((r.bytes * 8) / px).toFixed(3)}</td>
                    <td className="pr-3">{formatPsnr(r.psnr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="text-xs text-muted">
        Encoding uses the browser's own codecs (canvas.toBlob); exact sizes differ between browsers and from camera / OpenCV encoders. PSNR is
        computed on R, G, B after decoding the produced file again. A lossless PNG must give PSNR = ∞ unless the image has transparency.
      </p>
    </div>
  );
}

function ClickToZoom({ image, onPick, label }: { image: RGBAImage; onPick: (p: { x: number; y: number }) => void; label: string }) {
  return (
    <div
      onClick={(e) => {
        const el = (e.currentTarget.querySelector('canvas') as HTMLCanvasElement) ?? null;
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (e.clientX > r.right || e.clientY > r.bottom) return;
        onPick({ x: Math.floor(((e.clientX - r.left) / r.width) * image.width), y: Math.floor(((e.clientY - r.top) / r.height) * image.height) });
      }}
    >
      <InspectableCanvas image={image} luma="bt601" label={label} />
    </div>
  );
}
