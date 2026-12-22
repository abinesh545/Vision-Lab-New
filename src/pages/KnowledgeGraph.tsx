import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GRAPH_NODES, SIDE_NODES, ALL_GRAPH_NODES } from '@/data/systemGraph';
import { Card, PageHeader, Segmented, EmptyState } from '@/components/ui';
import { FlowView, LayerLegend } from '@/components/graph/FlowView';
import { SwimlaneView } from '@/components/graph/SwimlaneView';
import { NodeDetail } from '@/components/graph/NodeDetail';
import { DebugModel } from '@/components/graph/DebugModel';

type View = 'flow' | 'lanes';

/** Systems knowledge graph: photon → PLC data journey + layered debugging model. */
export default function KnowledgeGraph() {
  const [params, setParams] = useSearchParams();
  const view: View = params.get('view') === 'lanes' ? 'lanes' : 'flow';
  const selectedId = params.get('n') ?? GRAPH_NODES[0]?.id ?? null;
  const node = ALL_GRAPH_NODES.find((n) => n.id === selectedId) ?? GRAPH_NODES[0];
  const index = node ? GRAPH_NODES.findIndex((n) => n.id === node.id) : -1;
  const detailRef = useRef<HTMLDivElement>(null);
  const userSelected = useRef(false);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) next.set(k, v);
    setParams(next, { replace: true });
  };
  const select = (id: string) => {
    userSelected.current = true;
    update({ n: id });
  };

  // On narrow screens the detail panel is below the flow: bring it into view after a click.
  useEffect(() => {
    if (!userSelected.current || !detailRef.current) return;
    userSelected.current = false;
    if (window.matchMedia('(max-width: 1023px)').matches) detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedId]);

  if (!GRAPH_NODES.length || !node) return <EmptyState title="The system graph has no data yet." />;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Systems view"
        title="From photon to PLC"
        subtitle="Follow one image through every physical, electrical, digital, protocol and software layer. Select any block to see what it receives, what it produces, how it fails and where it is explained in depth."
      />

      <Card
        title="Data journey"
        actions={
          <Segmented<View>
            label="Diagram view"
            value={view}
            onChange={(v) => update({ view: v })}
            options={[
              { value: 'flow', label: 'Flow' },
              { value: 'lanes', label: 'Swimlanes' },
            ]}
          />
        }
      >
        <div className="mb-4">
          <LayerLegend />
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0">
            {view === 'flow' ? (
              <FlowView nodes={GRAPH_NODES} sideNodes={SIDE_NODES} selected={node.id} onSelect={select} />
            ) : (
              <>
                <SwimlaneView nodes={GRAPH_NODES} selected={node.id} onSelect={select} />
                <p className="mt-2 text-xs text-muted">
                  Side components (illumination, firmware & GenICam) are shown in the flow view. Scroll horizontally on small screens.
                </p>
              </>
            )}
          </div>
          <div ref={detailRef} className="scroll-mt-20 lg:sticky lg:top-20 lg:self-start">
            <NodeDetail
              node={node}
              index={index >= 0 ? index : undefined}
              total={GRAPH_NODES.length}
              onPrev={index > 0 ? () => select(GRAPH_NODES[index - 1].id) : undefined}
              onNext={index >= 0 && index < GRAPH_NODES.length - 1 ? () => select(GRAPH_NODES[index + 1].id) : undefined}
            />
          </div>
        </div>
      </Card>

      <section className="mt-8" aria-labelledby="debug-model">
        <h2 id="debug-model" className="mb-1 text-xl font-semibold text-ink">
          Layered debugging mental model
        </h2>
        <p className="mb-4 max-w-3xl text-sm text-muted">
          Each layer has characteristic symptoms, checks and tools. A fault low in the stack (a marginal cable) often surfaces high in the stack
          (an "SDK timeout"), so locate the lowest failing boundary first.
        </p>
        <DebugModel />
      </section>
    </div>
  );
}
