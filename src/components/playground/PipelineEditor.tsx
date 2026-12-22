import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import { Badge, Button, IconButton, SelectField } from '@/components/ui';
import { OP_LABELS, newOp, type Op, type OpInfo, type OpKind } from '@/lib/image/ops';
import OpParams from './OpParams';

const PRESETS: { label: string; kinds: OpKind[] }[] = [
  { label: 'Blob analysis', kinds: ['gaussian', 'threshold', 'morph', 'contours'] },
  { label: 'Edges (Canny)', kinds: ['canny'] },
  { label: 'Uneven lighting', kinds: ['adaptive', 'median'] },
];

/** Stackable operation list: add, edit, reorder, remove, undo, reset. */
export default function PipelineEditor({ ops, setOps, infos, source, canUndo, onUndo, busy }: {
  ops: Op[];
  setOps: (ops: Op[]) => void;
  infos: OpInfo[];
  source: { width: number; height: number };
  canUndo: boolean;
  onUndo: () => void;
  busy: boolean;
}) {
  const [kind, setKind] = useState<OpKind>('gaussian');
  const sizeBefore = (i: number) => (i === 0 ? source : infos[i - 1] ?? source);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= ops.length) return;
    const next = ops.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setOps(next);
  };
  const outSize = infos.length ? infos[infos.length - 1] : source;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <SelectField label="Operation" value={kind} onChange={(v) => setKind(v as OpKind)} options={(Object.keys(OP_LABELS) as OpKind[]).map((k) => ({ value: k, label: OP_LABELS[k] }))} />
        </div>
        <Button variant="primary" onClick={() => setOps([...ops, newOp(kind, outSize)])}>
          <Plus size={15} /> Add step
        </Button>
        <Button onClick={onUndo} disabled={!canUndo} title="Undo last pipeline change">
          <Undo2 size={15} /> Undo
        </Button>
        <Button onClick={() => setOps([])} disabled={!ops.length}>
          <RotateCcw size={15} /> Reset
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        Presets:
        {PRESETS.map((p) => (
          <Button key={p.label} size="sm" variant="ghost" onClick={() => setOps(p.kinds.map((k) => newOp(k, source)))}>
            {p.label}
          </Button>
        ))}
      </div>
      {!ops.length && <p className="text-sm text-muted">No operations yet: the processed image equals the original. Add a step above.</p>}
      <ol className="space-y-2">
        {ops.map((op, i) => {
          const info = infos.find((x) => x.id === op.id);
          return (
            <li key={op.id} className="rounded-md border border-line bg-panel-2/40 p-3">
              <div className="mb-2 flex items-center gap-2">
                <Badge tone="accent">{i + 1}</Badge>
                <span className="flex-1 text-sm font-medium text-ink">{OP_LABELS[op.kind]}</span>
                <IconButton label={`Move ${OP_LABELS[op.kind]} up`} onClick={() => move(i, -1)} disabled={i === 0}>
                  <ArrowUp size={15} />
                </IconButton>
                <IconButton label={`Move ${OP_LABELS[op.kind]} down`} onClick={() => move(i, 1)} disabled={i === ops.length - 1}>
                  <ArrowDown size={15} />
                </IconButton>
                <IconButton label={`Remove ${OP_LABELS[op.kind]}`} onClick={() => setOps(ops.filter((o) => o.id !== op.id))}>
                  <Trash2 size={15} />
                </IconButton>
              </div>
              <OpParams op={op} inputSize={sizeBefore(i)} onChange={(n) => setOps(ops.map((o) => (o.id === op.id ? n : o)))} />
              {info && !busy && (
                <p className="mt-2 text-xs text-ok">
                  → {info.text} <span className="text-muted">({info.width}×{info.height}, {info.ms.toFixed(0)} ms)</span>
                </p>
              )}
              {info?.blobs && !busy && <BlobTable blobs={info.blobs} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function BlobTable({ blobs }: { blobs: NonNullable<OpInfo['blobs']> }) {
  const shown = blobs.slice(0, 40);
  if (!blobs.length) return null;
  return (
    <div className="mt-2 max-h-64 overflow-auto rounded border border-line">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-panel text-muted">
          <tr>
            <th className="px-2 py-1 font-medium">#</th>
            <th className="px-2 font-medium">Area px</th>
            <th className="px-2 font-medium">Perimeter</th>
            <th className="px-2 font-medium">Bounding box (x, y, w×h)</th>
            <th className="px-2 font-medium">Centroid</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums text-ink">
          {shown.map((b, i) => (
            <tr key={b.label} className="border-t border-line">
              <td className="px-2 py-0.5">{i + 1}</td>
              <td className="px-2">{b.area}</td>
              <td className="px-2">{b.perimeter.toFixed(1)}</td>
              <td className="px-2">
                {b.bbox.x}, {b.bbox.y}, {b.bbox.w}×{b.bbox.h}
              </td>
              <td className="px-2">
                {b.centroid.x.toFixed(1)}, {b.centroid.y.toFixed(1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {blobs.length > shown.length && <p className="px-2 py-1 text-[11px] text-muted">Showing the 40 largest of {blobs.length} blobs.</p>}
    </div>
  );
}
