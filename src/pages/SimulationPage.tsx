import { Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getSimulationComponent, getSimulationMeta } from '@/simulations/registry';
import { modulePath, moduleTitle } from '@/content/registry';
import { Breadcrumbs } from '@/components/layout/AppLayout';
import { Callout, PageHeader } from '@/components/ui';
import { Loading } from '@/components/content/Widget';
import NotFound from './NotFound';

export default function SimulationPage() {
  const { id = '' } = useParams();
  const meta = getSimulationMeta(id);
  const Comp = getSimulationComponent(id);
  if (!meta || !Comp) return <NotFound />;
  return (
    <div className="mx-auto max-w-7xl">
      <Breadcrumbs items={[{ label: 'Simulation laboratory', to: '/simulations' }, { label: meta.title }]} />
      <PageHeader eyebrow={`Simulation · ${meta.category}`} title={meta.title} subtitle={meta.description} />
      <Suspense fallback={<Loading label="Loading simulation…" />}>
        <Comp />
      </Suspense>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Callout kind="simplified-model" title="Model limitations">
          <ul>
            {meta.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </Callout>
        <div className="my-5 rounded-lg border border-line bg-panel p-4 text-sm">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Related chapters</div>
          <ul className="space-y-1">
            {meta.relatedModules.map((m) => (
              <li key={m}>
                <Link to={modulePath(m)} className="text-accent hover:underline">{moduleTitle(m)}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
