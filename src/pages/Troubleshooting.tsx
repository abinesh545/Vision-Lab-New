import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Search } from 'lucide-react';
import { TROUBLESHOOTING } from '@/data/troubleshooting';
import { EmptyState, PageHeader, SelectField, TextInput } from '@/components/ui';
import { TroubleshootingDetail } from '@/components/graph/TroubleshootingDetail';

const CATEGORIES = Array.from(new Set(TROUBLESHOOTING.map((t) => t.category)));

/** Searchable diagnostic guide. Deep link: /troubleshooting?p=<id>. */
export default function Troubleshooting() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const selectedId = params.get('p');
  const detailRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    return TROUBLESHOOTING.filter((t) => {
      if (cat !== 'all' && t.category !== cat) return false;
      if (!tokens.length) return true;
      const hay = [t.title, t.category, ...t.symptoms, ...t.likelyCauses].join(' ').toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [q, cat]);

  const entry = TROUBLESHOOTING.find((t) => t.id === selectedId) ?? null;

  useEffect(() => {
    if (entry && detailRef.current && window.matchMedia('(max-width: 1023px)').matches) {
      detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [entry]);

  const open = (id: string) => setParams({ p: id }, { replace: false });

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Diagnostics"
        title="Troubleshooting guide"
        subtitle="Describe what you see, pick the matching problem and work through the diagnostic steps in order. Each workflow lists the data to collect, what you should observe and how to fix the root cause."
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]">
        <div className="relative self-end">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <TextInput
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search symptoms, e.g. “incomplete frames”, “colour cast”, “480 Mbps”"
            aria-label="Search symptoms"
            className="pl-8"
          />
        </div>
        <SelectField
          label="Category"
          value={cat}
          onChange={setCat}
          options={[{ value: 'all', label: `All categories (${TROUBLESHOOTING.length})` }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <nav aria-label="Problems" className="min-w-0">
          {results.length === 0 ? (
            <EmptyState title="No matching problems">Try fewer or different words, or clear the category filter.</EmptyState>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {results.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => open(t.id)}
                    aria-current={t.id === selectedId ? 'true' : undefined}
                    className={clsx(
                      'w-full rounded-md border px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                      t.id === selectedId ? 'border-accent bg-accent-soft/40' : 'border-line bg-panel hover:bg-panel-2',
                    )}
                  >
                    <div className="text-sm font-medium text-ink">{t.title}</div>
                    <div className="mt-0.5 line-clamp-2 text-xs text-muted">{t.symptoms[0]}</div>
                    <div className="mt-1 text-[10px] uppercase tracking-wider text-muted">{t.category}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </nav>

        <div ref={detailRef} className="min-w-0 scroll-mt-20">
          {entry ? (
            <TroubleshootingDetail key={entry.id} entry={entry} />
          ) : (
            <EmptyState title="Select a problem">
              Pick a problem from the list to open its step-by-step diagnostic workflow. Rule of thumb: verify the physical layer and the link first,
              then driver, SDK configuration and application.
            </EmptyState>
          )}
        </div>
      </div>
    </div>
  );
}
