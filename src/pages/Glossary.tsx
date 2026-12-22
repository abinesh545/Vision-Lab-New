import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Bookmark, BookmarkCheck, Search } from 'lucide-react';
import { GLOSSARY, GLOSSARY_CATEGORIES } from '@/data/glossary';
import type { GlossaryTerm } from '@/data/types';
import { modulePath, moduleTitle } from '@/content/registry';
import { Badge, EmptyState, IconButton, PageHeader, SelectField, TextInput } from '@/components/ui';
import { useUser } from '@/lib/store/learning';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const anchor = (t: string) => `g-${slug(t) || encodeURIComponent(t)}`;
const letterOf = (t: string) => {
  const c = t.charAt(0).toUpperCase();
  return c >= 'A' && c <= 'Z' ? c : '#';
};
const LETTERS = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

function TermCard({ t, highlighted }: { t: GlossaryTerm; highlighted: boolean }) {
  const { bookmarks, toggleBookmark } = useUser();
  const id = `glossary:${t.term}`;
  const marked = bookmarks.some((b) => b.id === id);
  return (
    <li
      id={anchor(t.term)}
      className={clsx('scroll-mt-24 rounded-lg border bg-panel px-4 py-3 transition-colors', highlighted ? 'border-accent ring-2 ring-accent/40' : 'border-line')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">{t.term}</h3>
          {t.aliases && t.aliases.length > 0 && <div className="mt-0.5 text-xs text-muted">also: {t.aliases.join(', ')}</div>}
        </div>
        <IconButton
          label={marked ? `Remove bookmark for ${t.term}` : `Bookmark ${t.term}`}
          aria-pressed={marked}
          onClick={() => toggleBookmark({ id, type: 'glossary', path: `/glossary?t=${encodeURIComponent(t.term)}`, title: t.term })}
        >
          {marked ? <BookmarkCheck size={15} className="text-accent" /> : <Bookmark size={15} />}
        </IconButton>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-ink">{t.definition}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {t.category && <Badge>{t.category}</Badge>}
        {t.moduleId && (
          <Link to={modulePath(t.moduleId)} className="text-xs text-accent hover:underline">
            {moduleTitle(t.moduleId)} →
          </Link>
        )}
      </div>
    </li>
  );
}

/** Glossary with search, A–Z jump bar, category filter and ?t=<term> deep links. */
export default function Glossary() {
  const [params] = useSearchParams();
  const target = params.get('t');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');

  const filtered = useMemo(() => {
    const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    return GLOSSARY.filter((t) => {
      if (target && t.term === target) return true;
      if (cat !== 'all' && t.category !== cat) return false;
      if (!tokens.length) return true;
      const hay = `${t.term} ${(t.aliases ?? []).join(' ')} ${t.definition}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [q, cat, target]);

  const groups = useMemo(() => {
    const m = new Map<string, GlossaryTerm[]>();
    for (const t of filtered) {
      const l = letterOf(t.term);
      m.set(l, [...(m.get(l) ?? []), t]);
    }
    return LETTERS.filter((l) => m.has(l)).map((l) => ({ letter: l, terms: m.get(l)! }));
  }, [filtered]);

  useEffect(() => {
    if (!target) return;
    const el = document.getElementById(anchor(target));
    if (el) requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, [target]);

  const present = new Set(groups.map((g) => g.letter));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Reference"
        title="Glossary"
        subtitle={`${GLOSSARY.length} engineering terms from optics to PLC integration. Each term links to the module that explains it in depth.`}
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-[1fr_240px]">
        <div className="relative self-end">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <TextInput type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms, acronyms or definitions…" aria-label="Search glossary" className="pl-8" />
        </div>
        <SelectField
          label="Category"
          value={cat}
          onChange={setCat}
          options={[{ value: 'all', label: 'All categories' }, ...GLOSSARY_CATEGORIES.map((c) => ({ value: c, label: c }))]}
        />
      </div>

      <nav aria-label="Jump to letter" className="sticky top-14 z-10 -mx-1 mb-4 flex flex-wrap gap-0.5 bg-surface/95 px-1 py-1.5 backdrop-blur">
        {LETTERS.map((l) =>
          present.has(l) ? (
            <a key={l} href={`#letter-${l}`} onClick={(e) => { e.preventDefault(); document.getElementById(`letter-${l}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
              className="inline-flex h-7 w-7 items-center justify-center rounded text-xs font-semibold text-accent hover:bg-accent-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              {l}
            </a>
          ) : (
            <span key={l} aria-hidden className="inline-flex h-7 w-7 items-center justify-center text-xs text-muted/40">{l}</span>
          ),
        )}
      </nav>

      <p className="mb-3 text-xs text-muted" aria-live="polite">{filtered.length} term(s)</p>

      {groups.length === 0 ? (
        <EmptyState title="No matching terms">Try a shorter query or another category.</EmptyState>
      ) : (
        groups.map((g) => (
          <section key={g.letter} id={`letter-${g.letter}`} className="mb-6 scroll-mt-28" aria-labelledby={`h-${g.letter}`}>
            <h2 id={`h-${g.letter}`} className="mb-2 border-b border-line pb-1 text-lg font-semibold text-ink">{g.letter}</h2>
            <ul className="grid gap-2 md:grid-cols-2">
              {g.terms.map((t) => (
                <TermCard key={t.term} t={t} highlighted={t.term === target} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
