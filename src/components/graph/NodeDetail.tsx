import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { AlertTriangle, ArrowRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import type { GraphNode } from '@/data/types';
import { GRAPH_LAYERS } from '@/data/systemGraph';
import { modulePath, moduleTitle } from '@/content/registry';
import { Badge, Button } from '@/components/ui';
import { LAYER_STYLE } from './layerStyle';

/** Detail panel for one graph node, with prev/next along the journey. */
export function NodeDetail({ node, index, total, onPrev, onNext }: {
  node: GraphNode;
  /** Position in the journey; undefined for side nodes. */
  index?: number;
  total: number;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const st = LAYER_STYLE[node.layer];
  const layer = GRAPH_LAYERS.find((l) => l.id === node.layer);
  return (
    <section aria-live="polite" aria-labelledby="node-detail-title" className={clsx('rounded-lg border-2 bg-panel p-4', st.box.replace(/bg-\S+/, ''))}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className={clsx('inline-block h-2.5 w-2.5 rounded-full', st.dot)} aria-hidden />
        <span>{layer?.label} layer</span>
        <span>·</span>
        <span>{index !== undefined ? `Step ${index + 1} of ${total}` : 'Side component'}</span>
      </div>
      <h2 id="node-detail-title" className="mt-1 text-lg font-semibold text-ink">
        {node.label}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink">{node.description}</p>

      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-stretch">
        <div className="rounded-md bg-panel-2 px-3 py-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Input</div>
          <div className="text-sm text-ink">{node.input}</div>
        </div>
        <ArrowRight size={16} className="mx-auto rotate-90 self-center text-muted sm:rotate-0" aria-hidden />
        <div className="rounded-md bg-panel-2 px-3 py-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Output</div>
          <div className="text-sm text-ink">{node.output}</div>
        </div>
      </div>

      {node.failureModes && node.failureModes.length > 0 && (
        <div className="mt-4">
          <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-warn">
            <AlertTriangle size={13} /> Typical failure modes
          </div>
          <ul className="list-disc space-y-0.5 pl-5 text-sm text-ink">
            {node.failureModes.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          to={modulePath(node.moduleId, node.section)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
        >
          <BookOpen size={14} /> Open technical explanation
          <Badge tone="neutral">{moduleTitle(node.moduleId)}</Badge>
        </Link>
        {index !== undefined && (
          <div className="flex gap-2">
            <Button size="sm" onClick={onPrev} disabled={!onPrev} aria-label="Previous step">
              <ChevronLeft size={14} /> Prev
            </Button>
            <Button size="sm" onClick={onNext} disabled={!onNext} aria-label="Next step">
              Next <ChevronRight size={14} />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
