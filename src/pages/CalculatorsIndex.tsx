import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CALCULATORS, CALC_CATEGORIES } from '@/calculators/registry';
import { PageHeader, TextInput, Badge } from '@/components/ui';

export default function CalculatorsIndex() {
  const [q, setQ] = useState('');
  const filtered = CALCULATORS.filter((c) => `${c.title} ${c.category} ${c.description}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Engineering labs"
        title="Calculator laboratory"
        subtitle="Every calculator shows the formula, variable definitions, intermediate steps, assumptions and the distinction between theoretical and practical values. Results can be copied, exported, logged and saved."
        actions={<TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter calculators…" aria-label="Filter calculators" className="w-64" />}
      />
      {CALC_CATEGORIES.map((cat) => {
        const items = filtered.filter((c) => c.category === cat);
        if (!items.length) return null;
        return (
          <section key={cat} className="mb-7">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">{cat}</h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((c) => (
                <Link key={c.id} to={`/calculators/${c.id}`} className="rounded-lg border border-line bg-panel p-4 hover:border-accent/50">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="font-mono text-xs text-accent">#{String(c.number).padStart(2, '0')}</span>
                    <span className="font-semibold text-ink">{c.title}</span>
                    {c.modes && c.modes.length > 1 && <Badge tone="info" className="ml-auto">reverse</Badge>}
                  </div>
                  <p className="line-clamp-2 text-sm text-muted">{c.description}</p>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      {filtered.length === 0 && <p className="text-sm text-muted">No calculators match “{q}”.</p>}
    </div>
  );
}
