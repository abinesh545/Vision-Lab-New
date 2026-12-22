import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Bookmark, BookmarkCheck, BookOpen, Calculator, Link2, Search, X } from 'lucide-react';
import { FORMULAS, FORMULA_CATEGORIES } from '@/data/formulas';
import type { FormulaDef } from '@/data/types';
import { Badge, Button, CopyButton, EmptyState, PageHeader, TeX, TextInput } from '@/components/ui';
import { Markdown } from '@/components/content/Markdown';
import { modulePath, moduleTitle } from '@/content/registry';
import { getCalculator } from '@/calculators/registry';
import { useUser } from '@/lib/store/learning';

const haystack = (f: FormulaDef) =>
  [f.id, f.name, f.category, f.useCase, f.latex, ...f.variables.flatMap((v) => [v.symbol, v.description, v.unit]), ...f.assumptions, ...f.commonMistakes]
    .join(' ')
    .toLowerCase();

const INDEX = FORMULAS.map((f) => ({ f, text: haystack(f) }));
const COUNTS: Record<string, number> = Object.fromEntries(FORMULA_CATEGORIES.map((c) => [c, FORMULAS.filter((f) => f.category === c).length]));

export default function Formulas() {
  const [params] = useSearchParams();
  const focus = params.get('f');
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string | null>(null);

  const results = useMemo(() => {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    return INDEX.filter(({ f, text }) => (!cat || f.category === cat) && tokens.every((t) => text.includes(t))).map((x) => x.f);
  }, [query, cat]);

  const focusVisible = !!focus && results.some((f) => f.id === focus);

  // Deep link ?f=<id>: clear filters that hide the card, then scroll to and focus it.
  // `handled` ensures later typing in the search box never re-triggers this.
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!focus || handled.current === focus || !FORMULAS.some((f) => f.id === focus)) return;
    if (!focusVisible) {
      setQuery('');
      setCat(null);
      return;
    }
    handled.current = focus;
    const el = document.getElementById(`formula-${focus}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  }, [focus, focusVisible]);

  const clear = () => {
    setQuery('');
    setCat(null);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Reference"
        title="Formula library"
        subtitle={`${FORMULAS.length} engineering formulas for machine-vision system design — each with variables, assumptions, a worked example with real numbers, common mistakes and a link to the matching calculator.`}
      />

      <div className="sticky top-0 z-10 -mx-1 mb-4 space-y-3 bg-surface/95 px-1 pb-3 pt-1 backdrop-blur">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <TextInput
            type="search"
            aria-label="Search formulas"
            placeholder="Search name, variable, unit or use case (e.g. disparity, MiB, blur)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-8"
          />
        </div>
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-1.5">
          <Chip active={!cat} onClick={() => setCat(null)}>
            All <span className="text-muted">{FORMULAS.length}</span>
          </Chip>
          {FORMULA_CATEGORIES.map((c) => (
            <Chip key={c} active={cat === c} onClick={() => setCat(cat === c ? null : c)}>
              {c} <span className="text-muted">{COUNTS[c]}</span>
            </Chip>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-muted" aria-live="polite">
          <span>
            Showing {results.length} of {FORMULAS.length} formulas
          </span>
          {(query || cat) && (
            <button type="button" className="inline-flex items-center gap-1 text-accent hover:underline" onClick={clear}>
              <X size={12} /> Clear filters
            </button>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState title="No formulas match">Try a different term or clear the category filter.</EmptyState>
      ) : (
        <div className="flex flex-col gap-4">
          {results.map((f) => (
            <FormulaCard key={f.id} f={f} active={f.id === focus} />
          ))}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
        active ? 'border-accent bg-accent-soft text-accent' : 'border-line text-ink hover:bg-panel-2',
      )}
    >
      {children}
    </button>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{children}</h3>;
}

const FormulaCard = memo(function FormulaCard({ f, active }: { f: FormulaDef; active: boolean }) {
  const bookmarkId = `formula:${f.id}`;
  const bookmarked = useUser((s) => s.bookmarks.some((b) => b.id === bookmarkId));
  const toggleBookmark = useUser((s) => s.toggleBookmark);
  const calc = f.calcId ? getCalculator(f.calcId) : undefined;

  return (
    <article
      id={`formula-${f.id}`}
      tabIndex={-1}
      aria-labelledby={`formula-${f.id}-title`}
      className={clsx('scroll-mt-48 rounded-lg border bg-panel outline-none', active ? 'border-accent ring-2 ring-accent/40' : 'border-line')}
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="min-w-0">
          <h2 id={`formula-${f.id}-title`} className="text-sm font-semibold text-ink">
            {f.name}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone="accent">{f.category}</Badge>
            <Link to={`/formulas?f=${f.id}`} replace className="inline-flex items-center gap-0.5 text-[11px] text-muted hover:text-accent" aria-label={`Link to ${f.name}`}>
              <Link2 size={11} /> {f.id}
            </Link>
          </div>
        </div>
        <div className="no-print flex flex-wrap items-center gap-1.5">
          <CopyButton text={f.latex} label="LaTeX" />
          <Button size="sm" aria-pressed={bookmarked} onClick={() => toggleBookmark({ id: bookmarkId, type: 'formula', path: `/formulas?f=${f.id}`, title: f.name })}>
            {bookmarked ? <BookmarkCheck size={13} /> : <Bookmark size={13} />} {bookmarked ? 'Bookmarked' : 'Bookmark'}
          </Button>
        </div>
      </header>

      <div className="space-y-4 p-4 text-sm">
        <div className="rounded-md bg-panel-2/50 px-3 py-2">
          <TeX block>{f.latex}</TeX>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0">
            <SectionTitle>Variables</SectionTitle>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-muted">
                  <tr>
                    <th scope="col" className="py-1 pr-3 font-medium">Symbol</th>
                    <th scope="col" className="py-1 pr-3 font-medium">Meaning</th>
                    <th scope="col" className="py-1 font-medium">Unit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {f.variables.map((v) => (
                    <tr key={v.symbol}>
                      <td className="py-1.5 pr-3 align-top"><TeX>{v.latex ?? v.symbol}</TeX></td>
                      <td className="py-1.5 pr-3 text-ink">{v.description}</td>
                      <td className="py-1.5 align-top font-mono text-muted">{v.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4">
              <SectionTitle>Assumptions</SectionTitle>
              <ul className="list-disc space-y-1 pl-5 text-ink">
                {f.assumptions.map((a) => <li key={a}>{a}</li>)}
              </ul>
            </div>
          </div>
          <div className="min-w-0">
            <SectionTitle>Worked example</SectionTitle>
            <div className="rounded-md border border-line px-3 py-2">
              <Markdown compact>{f.workedExample}</Markdown>
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <SectionTitle>Use case</SectionTitle>
            <p className="text-ink">{f.useCase}</p>
          </div>
          <div>
            <SectionTitle>Common mistakes</SectionTitle>
            <ul className="list-disc space-y-1 pl-5 text-ink">
              {f.commonMistakes.map((m) => <li key={m}>{m}</li>)}
            </ul>
          </div>
        </div>

        {(calc || f.moduleId || f.references?.length) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-xs">
            {calc && (
              <Link to={`/calculators/${calc.id}`} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                <Calculator size={13} /> Open calculator: {calc.title}
              </Link>
            )}
            {f.moduleId && (
              <Link to={modulePath(f.moduleId)} className="inline-flex items-center gap-1 text-accent hover:underline">
                <BookOpen size={13} /> {moduleTitle(f.moduleId)}
              </Link>
            )}
            {f.references?.map((r) =>
              r.url ? (
                <a key={r.title} href={r.url} target="_blank" rel="noreferrer" className="text-muted hover:text-accent hover:underline" title={r.note}>
                  {r.title}
                  {r.source ? ` — ${r.source}` : ''}
                </a>
              ) : (
                <span key={r.title} className="text-muted" title={r.note}>
                  {r.title}
                </span>
              ),
            )}
          </div>
        )}
      </div>
    </article>
  );
});
