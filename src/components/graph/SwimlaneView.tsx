import type { GraphNode } from '@/data/types';
import { GRAPH_LAYERS } from '@/data/systemGraph';
import { LAYER_STYLE } from './layerStyle';

const COL = 64;
const ROW = 44;
const LABEL_W = 118;
const BOX_W = 56;
const BOX_H = 30;

/**
 * SVG swimlane diagram: one horizontal lane per layer, one column per journey
 * step. The polyline shows how the data descends and climbs through layers.
 * Nodes are focusable (tab) and activate with Enter/Space.
 */
export function SwimlaneView({ nodes, selected, onSelect }: { nodes: GraphNode[]; selected: string | null; onSelect: (id: string) => void }) {
  const lanes = GRAPH_LAYERS;
  const laneIdx = (l: string) => lanes.findIndex((x) => x.id === l);
  const width = LABEL_W + nodes.length * COL + 8;
  const height = lanes.length * ROW + 8;
  const cx = (i: number) => LABEL_W + i * COL + COL / 2;
  const cy = (l: string) => laneIdx(l) * ROW + ROW / 2 + 4;
  const path = nodes.map((n, i) => `${cx(i)},${cy(n.layer)}`).join(' ');

  return (
    <div className="overflow-x-auto rounded-md border border-line bg-panel">
      <svg width={width} height={height} role="group" aria-label="Swimlane view of the data journey by layer" className="block">
        {lanes.map((l, i) => (
          <g key={l.id}>
            <rect x={0} y={i * ROW + 4} width={width} height={ROW} fill={i % 2 ? 'var(--panel-2)' : 'var(--panel)'} opacity={0.7} />
            <text x={8} y={i * ROW + ROW / 2 + 8} fontSize={11} fill="var(--muted)">
              {l.label}
            </text>
          </g>
        ))}
        <polyline points={path} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 3" />
        {nodes.map((n, i) => {
          const st = LAYER_STYLE[n.layer];
          const isSel = selected === n.id;
          const x = cx(i) - BOX_W / 2;
          const y = cy(n.layer) - BOX_H / 2;
          const words = n.label.split(/[\s/]+/);
          const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
          const line2 = words.slice(Math.ceil(words.length / 2)).join(' ');
          return (
            <g
              key={n.id}
              role="button"
              tabIndex={0}
              aria-label={`Step ${i + 1}: ${n.label}`}
              aria-pressed={isSel}
              onClick={() => onSelect(n.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(n.id);
                }
              }}
              className="cursor-pointer focus:outline-none [&:focus-visible>rect]:stroke-[3]"
            >
              <title>{n.label}</title>
              <rect
                x={x}
                y={y}
                width={BOX_W}
                height={BOX_H}
                rx={5}
                fill="var(--panel)"
                stroke={st.cssVar}
                strokeWidth={isSel ? 3 : 1.5}
                strokeDasharray={st.dashed ? '4 2' : undefined}
              />
              <text x={cx(i)} y={y + (line2 ? 12 : 18)} fontSize={8.5} textAnchor="middle" fill="var(--ink)">
                {line1.length > 12 ? `${line1.slice(0, 11)}…` : line1}
              </text>
              {line2 && (
                <text x={cx(i)} y={y + 23} fontSize={8.5} textAnchor="middle" fill="var(--ink)">
                  {line2.length > 12 ? `${line2.slice(0, 11)}…` : line2}
                </text>
              )}
              <text x={cx(i)} y={y - 3} fontSize={8} textAnchor="middle" fill="var(--muted)">
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
