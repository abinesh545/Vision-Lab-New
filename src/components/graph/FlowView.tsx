import clsx from 'clsx';
import { ArrowDown, ArrowRight, CornerDownRight } from 'lucide-react';
import type { GraphNode } from '@/data/types';
import { GRAPH_LAYERS } from '@/data/systemGraph';
import { LAYER_STYLE } from './layerStyle';

function NodeButton({ node, index, selected, onSelect }: { node: GraphNode; index?: number; selected: boolean; onSelect: (id: string) => void }) {
  const st = LAYER_STYLE[node.layer];
  const layer = GRAPH_LAYERS.find((l) => l.id === node.layer);
  return (
    <button
      type="button"
      onClick={() => onSelect(node.id)}
      aria-pressed={selected}
      aria-label={`${index !== undefined ? `Step ${index + 1}: ` : ''}${node.label} (${layer?.label} layer)`}
      className={clsx(
        'flex w-full min-w-0 flex-col items-start rounded-md border-2 px-2.5 py-1.5 text-left transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-40',
        st.box,
        selected ? 'ring-2 ring-accent ring-offset-1 ring-offset-[var(--surface)]' : 'hover:shadow-md',
      )}
    >
      <span className="flex w-full items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
        <span>{index !== undefined ? `#${index + 1}` : 'side'}</span>
        <span>{st.short}</span>
      </span>
      <span className="text-sm font-medium leading-tight text-ink">{node.label}</span>
    </button>
  );
}

/**
 * Wrapping flow of the journey: horizontal with arrows on wide screens,
 * a vertical list with down arrows on phones. Side nodes are listed below
 * the node they attach to.
 */
export function FlowView({ nodes, sideNodes, selected, onSelect }: {
  nodes: GraphNode[];
  sideNodes: (GraphNode & { attachTo: string })[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <ol className="flex flex-col items-stretch gap-1 sm:flex-row sm:flex-wrap sm:items-start sm:gap-y-3" aria-label="Data journey from photons to PLC">
      {nodes.map((n, i) => {
        const sides = sideNodes.filter((s) => s.attachTo === n.id);
        return (
          <li key={n.id} className="flex flex-col items-stretch sm:flex-row sm:items-start">
            <div className="flex flex-col gap-1">
              <NodeButton node={n} index={i} selected={selected === n.id} onSelect={onSelect} />
              {sides.map((s) => (
                <div key={s.id} className="flex items-start gap-1 pl-3 sm:pl-2">
                  <CornerDownRight size={14} className="mt-2 shrink-0 text-muted" aria-hidden />
                  <NodeButton node={s} selected={selected === s.id} onSelect={onSelect} />
                </div>
              ))}
            </div>
            {i < nodes.length - 1 && (
              <span className="flex justify-center py-0.5 text-muted sm:px-1 sm:pt-4" aria-hidden>
                <ArrowDown size={14} className="sm:hidden" />
                <ArrowRight size={14} className="hidden sm:block" />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function LayerLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted" aria-label="Layer legend">
      {GRAPH_LAYERS.map((l) => {
        const st = LAYER_STYLE[l.id];
        return (
          <li key={l.id} className="flex items-center gap-1.5" title={l.description}>
            <span className={clsx('inline-block h-3 w-5 rounded-sm border-2', st.box)} aria-hidden />
            <span className="text-ink">{l.label}</span>
            <span className="font-mono text-[10px]">{st.short}</span>
          </li>
        );
      })}
    </ul>
  );
}
