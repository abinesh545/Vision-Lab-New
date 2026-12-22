import { Suspense, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { getCalculator } from '@/calculators/registry';
import { CalculatorView } from '@/components/calculator/CalculatorView';
import { getSimulationComponent, getSimulationMeta } from '@/simulations/registry';
import { Callout } from '@/components/ui';

/**
 * Static diagrams: src/content/diagrams/<name>.tsx with a default-exported
 * component. Referenced from markdown as ```widget\ndiagram:<name>\n```.
 */
const diagrams = import.meta.glob<{ default: ComponentType }>('../../content/diagrams/*.tsx', { eager: true });
const getDiagram = (name: string) => diagrams[`../../content/diagrams/${name}.tsx`]?.default;

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="flex h-40 items-center justify-center text-sm text-muted">{label}</div>;
}

/**
 * Embeds an interactive widget inside chapter markdown.
 * Spec syntax: `calc:<id> [preset=<index>]`, `sim:<id>`, `diagram:<name>`.
 */
export function Widget({ spec }: { spec: string }) {
  const [head, ...rest] = spec.split(/\s+/);
  const [kind, id] = head.split(':');
  const params = Object.fromEntries(rest.map((p) => p.split('=') as [string, string]));

  if (kind === 'calc') {
    const def = getCalculator(id);
    if (!def) return <Callout kind="warning">Calculator “{id}” is not available.</Callout>;
    return (
      <div className="not-prose widget-block my-6">
        <CalculatorView def={def} embedded initialPreset={params.preset ? Number(params.preset) : undefined} />
      </div>
    );
  }
  if (kind === 'sim') {
    const Comp = getSimulationComponent(id);
    const meta = getSimulationMeta(id);
    if (!Comp || !meta) return <Callout kind="warning">Simulation “{id}” is not available.</Callout>;
    return (
      <div className="not-prose widget-block my-6 rounded-lg border border-line bg-panel">
        <div className="flex items-center justify-between border-b border-line px-4 py-2">
          <div className="text-sm font-semibold text-ink">Simulation · {meta.title}</div>
          <Link to={`/simulations/${id}`} className="no-print inline-flex items-center gap-1 text-xs text-accent hover:underline">
            Open full lab <ExternalLink size={12} />
          </Link>
        </div>
        <div className="p-4">
          <Suspense fallback={<Loading label="Loading simulation…" />}>
            <Comp embedded />
          </Suspense>
        </div>
      </div>
    );
  }
  if (kind === 'diagram') {
    const D = getDiagram(id);
    if (!D) return <Callout kind="warning">Diagram “{id}” is not available.</Callout>;
    return (
      <div className="not-prose widget-block my-6">
        <D />
      </div>
    );
  }
  return <Callout kind="warning">Unknown widget “{spec}”.</Callout>;
}
