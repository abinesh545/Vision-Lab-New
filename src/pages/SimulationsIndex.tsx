import { Link } from 'react-router-dom';
import { SIMULATIONS } from '@/simulations/registry';
import { moduleTitle } from '@/content/registry';
import { Badge, PageHeader } from '@/components/ui';

export default function SimulationsIndex() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Engineering labs"
        title="Simulation laboratory"
        subtitle="Interactive models driven by the same tested functions used in the calculators. Each simulation states its simplifications explicitly."
      />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {SIMULATIONS.map((s) => (
          <Link key={s.id} to={`/simulations/${s.id}`} className="flex flex-col rounded-lg border border-line bg-panel p-4 hover:border-accent/50">
            <div className="mb-1 flex items-center gap-2">
              <Badge tone="accent">{s.category}</Badge>
            </div>
            <div className="font-semibold text-ink">{s.title}</div>
            <p className="mt-1 flex-1 text-sm text-muted">{s.description}</p>
            <div className="mt-3 truncate text-[11px] text-muted">Supports: {s.relatedModules.map(moduleTitle).join(' · ')}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
