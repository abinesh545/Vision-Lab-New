import { useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { getCalculator, CALCULATORS } from '@/calculators/registry';
import { CalculatorView } from '@/components/calculator/CalculatorView';
import { Breadcrumbs } from '@/components/layout/AppLayout';
import { PageHeader, Badge, Button } from '@/components/ui';
import { useUser } from '@/lib/store/learning';
import NotFound from './NotFound';

export default function CalculatorPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const def = getCalculator(id);
  const { calcHistory, savedCalcs, clearCalcHistory } = useUser();

  // ?load=<recordId> restores a saved configuration or history entry.
  const loadId = params.get('load');
  const loaded = useMemo(() => [...savedCalcs, ...calcHistory].find((r) => r.id === loadId), [loadId, savedCalcs, calcHistory]);

  if (!def) return <NotFound />;
  const history = calcHistory.filter((h) => h.calcId === def.id);
  const idx = CALCULATORS.findIndex((c) => c.id === def.id);

  return (
    <div className="mx-auto max-w-7xl">
      <Breadcrumbs items={[{ label: 'Calculator laboratory', to: '/calculators' }, { label: def.category }, { label: def.title }]} />
      <PageHeader
        eyebrow={<>Calculator #{def.number} · {def.category}</>}
        title={def.title}
        subtitle={def.description}
        actions={def.modes && def.modes.length > 1 ? <Badge tone="info">Supports reverse calculation</Badge> : undefined}
      />
      <CalculatorView key={def.id + (loaded?.id ?? '')} def={def} initialValues={loaded?.values} initialMode={loaded?.mode} />
      {history.length > 0 && (
        <section className="mt-6 rounded-lg border border-line bg-panel">
          <header className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <h3 className="text-sm font-semibold text-ink">Calculation history (this calculator)</h3>
            <Button size="sm" variant="ghost" onClick={clearCalcHistory}>Clear all history</Button>
          </header>
          <ul className="divide-y divide-line text-sm">
            {history.slice(0, 15).map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-4 py-2">
                <span className="shrink-0 text-xs text-muted">{new Date(h.at).toLocaleString()}</span>
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink">{h.summary}</span>
                <Link to={`/calculators/${def.id}?load=${h.id}`} className="text-xs text-accent hover:underline">Restore</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <nav className="mt-8 flex justify-between text-sm">
        {CALCULATORS[idx - 1] ? <Link className="text-accent hover:underline" to={`/calculators/${CALCULATORS[idx - 1].id}`}>← {CALCULATORS[idx - 1].title}</Link> : <span />}
        {CALCULATORS[idx + 1] && <Link className="text-accent hover:underline" to={`/calculators/${CALCULATORS[idx + 1].id}`}>{CALCULATORS[idx + 1].title} →</Link>}
      </nav>
    </div>
  );
}
