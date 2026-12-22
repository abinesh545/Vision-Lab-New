import { Suspense, useCallback, useState } from 'react';
import { Crop, Loader2, ShieldCheck } from 'lucide-react';
import { Badge, Button, Callout, Card, PageHeader, Segmented, Tabs } from '@/components/ui';
import type { Luma } from '@/lib/image/color';
import type { Rect } from '@/lib/image/geometry';
import type { Op } from '@/lib/image/ops';
import { getSimulationComponent } from '@/simulations/registry';
import ImageLoader, { type LoadedImage } from '@/components/playground/ImageLoader';
import ImageInfo from '@/components/playground/ImageInfo';
import PipelineEditor from '@/components/playground/PipelineEditor';
import CompareView from '@/components/playground/CompareView';
import ChannelView from '@/components/playground/ChannelView';
import Histogram from '@/components/playground/Histogram';
import CompressionLab from '@/components/playground/CompressionLab';
import { useImagePipeline } from '@/components/playground/useImagePipeline';

type Tab = 'process' | 'channels' | 'histogram' | 'compression' | 'raw';
const ROI_ID = 'roi-crop';

export default function Playground() {
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [ops, setOpsRaw] = useState<Op[]>([]);
  const [history, setHistory] = useState<Op[][]>([]);
  const [luma, setLuma] = useState<Luma>('bt601');
  const [tab, setTab] = useState<Tab>('process');
  const [roiMode, setRoiMode] = useState(false);
  const [histSrc, setHistSrc] = useState<'original' | 'processed'>('processed');
  const [compSrc, setCompSrc] = useState<'original' | 'processed'>('original');

  const setOps = useCallback(
    (next: Op[]) => {
      setHistory((h) => [...h.slice(-49), ops]);
      setOpsRaw(next);
    },
    [ops],
  );
  const undo = () => {
    if (!history.length) return;
    setOpsRaw(history[history.length - 1]);
    setHistory(history.slice(0, -1));
  };

  const source = loaded?.image ?? null;
  const pipe = useImagePipeline(source, ops, luma);
  const processed = pipe.result ?? source;
  const roiOp = ops.find((o) => o.id === ROI_ID);
  const roi: Rect | null = roiOp && roiOp.kind === 'crop' ? { x: roiOp.x, y: roiOp.y, w: roiOp.w, h: roiOp.h } : null;

  const onRoi = (r: Rect) => {
    const crop: Op = { id: ROI_ID, kind: 'crop', ...r };
    setOps(roiOp ? ops.map((o) => (o.id === ROI_ID ? crop : o)) : [crop, ...ops]);
    setRoiMode(false);
  };
  const thresholdMarkers = pipe.infos.filter((i) => i.threshold != null).map((i) => ({ value: i.threshold!, label: `T = ${i.threshold}` }));
  const RawDecoder = getSimulationComponent('raw-decoder');

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        eyebrow="Laboratory"
        title="Image processing playground"
        subtitle="Load an image (or generate a sample), inspect pixels, channels and histograms, build a processing pipeline, and measure what compression does to your data."
      />
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-ok/40 bg-ok-soft/40 px-3 py-2 text-sm text-ink">
        <ShieldCheck size={16} className="text-ok" aria-hidden />
        <strong>Privacy:</strong> images never leave your browser. Decoding, processing and encoding all run locally; nothing is uploaded.
      </div>

      <Card title="1 · Image source">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <ImageLoader
            compact={!!loaded}
            onLoad={(img) => {
              setLoaded(img);
              setOpsRaw([]);
              setHistory([]);
            }}
          />
          {loaded ? (
            <ImageInfo loaded={loaded} />
          ) : (
            <p className="self-center text-sm text-muted">No image loaded yet. Try “Load sample”: it is generated in code, so the page works offline.</p>
          )}
        </div>
      </Card>

      {loaded && source && processed && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-muted">Grayscale weights</span>
            <Segmented label="Grayscale weights" value={luma} onChange={setLuma} options={[{ value: 'bt601', label: 'BT.601' }, { value: 'bt709', label: 'BT.709' }]} />
            {pipe.busy && (
              <Badge tone="info">
                <Loader2 size={12} className="animate-spin" /> processing in {pipe.usingWorker ? 'Web Worker' : 'main thread'}…
              </Badge>
            )}
            {!pipe.busy && ops.length > 0 && <Badge tone="ok">pipeline {pipe.ms.toFixed(0)} ms{pipe.usingWorker ? ' (worker)' : ''}</Badge>}
            {pipe.error && <Badge tone="bad">{pipe.error}</Badge>}
          </div>
          <Tabs<Tab>
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'process', label: 'Pipeline & compare' },
              { id: 'channels', label: 'Channels' },
              { id: 'histogram', label: 'Histogram' },
              { id: 'compression', label: 'Compression lab' },
              { id: 'raw', label: 'RAW buffer' },
            ]}
          />
          {tab === 'process' && (
            <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <Card
                title="Original vs processed"
                actions={
                  <Button size="sm" variant={roiMode ? 'primary' : 'secondary'} onClick={() => setRoiMode(!roiMode)} aria-pressed={roiMode}>
                    <Crop size={14} /> {roiMode ? 'Drag on the original…' : 'Draw crop ROI'}
                  </Button>
                }
              >
                <CompareView original={source} processed={processed} luma={luma} roiMode={roiMode} roi={roi} onRoi={onRoi} name={loaded.name} />
                <p className="mt-2 text-xs text-muted">
                  A ROI drawn on the original (side-by-side mode) becomes the first pipeline step; edit its numbers in the step list.
                </p>
              </Card>
              <Card title="Pipeline">
                <PipelineEditor ops={ops} setOps={setOps} infos={pipe.infos} source={source} canUndo={history.length > 0} onUndo={undo} busy={pipe.busy} />
              </Card>
            </div>
          )}
          {tab === 'channels' && (
            <Card title="RGB channels and grayscale (processed image)">
              <ChannelView image={processed} luma={luma} />
            </Card>
          )}
          {tab === 'histogram' && (
            <Card
              title="Histogram"
              actions={<Segmented label="Histogram source" value={histSrc} onChange={setHistSrc} options={[{ value: 'original', label: 'Original' }, { value: 'processed', label: 'Processed' }]} />}
            >
              <Histogram image={histSrc === 'original' ? source : processed} luma={luma} markers={histSrc === 'original' ? thresholdMarkers : []} />
              {thresholdMarkers.length > 0 && (
                <p className="mt-2 text-xs text-muted">
                  On “Original”, the dashed line marks the threshold computed by the pipeline (applied to the gray input of that step).
                </p>
              )}
            </Card>
          )}
          {tab === 'compression' && (
            <Card
              title="Compression lab"
              actions={<Segmented label="Compression source" value={compSrc} onChange={setCompSrc} options={[{ value: 'original', label: 'Original' }, { value: 'processed', label: 'Processed' }]} />}
            >
              <CompressionLab source={compSrc === 'original' ? source : processed} />
            </Card>
          )}
          {tab === 'raw' && RawDecoder && (
            <Card title="Editable RAW pixel buffer">
              <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
                <RawDecoder embedded />
              </Suspense>
            </Card>
          )}
        </>
      )}

      <Callout kind="note" title="About this playground">
        <p>
          Every algorithm here (grayscale, histograms, Otsu, adaptive threshold, separable Gaussian, median, Sobel, Canny, morphology, connected
          components and border tracing, crop/resize, PSNR) is implemented in TypeScript in <code>src/lib/image</code> and runs in a Web Worker.
          OpenCV.js was deliberately not used: it would add about 8 MB to the offline cache. Results follow OpenCV conventions where noted but can
          differ in border handling and rounding. JPEG / PNG / WebP use the browser's built-in encoders.
        </p>
      </Callout>
    </div>
  );
}
