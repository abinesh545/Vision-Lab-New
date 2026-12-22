import { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Bookmark, BookmarkCheck, Calculator, BookOpen, RotateCcw } from 'lucide-react';
import type { TroubleshootingEntry } from '@/data/types';
import { modulePath, moduleTitle } from '@/content/registry';
import { getCalculator } from '@/calculators/registry';
import { Badge, Button, ProgressBar } from '@/components/ui';
import { Markdown } from '@/components/content/Markdown';
import { useUser } from '@/lib/store/learning';

function Section({ title, tone, items, ordered }: { title: string; tone: string; items: string[]; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <div>
      <h3 className={clsx('mb-1 text-[11px] font-semibold uppercase tracking-wider', tone)}>{title}</h3>
      <List className={clsx('space-y-1 pl-5 text-sm text-ink', ordered ? 'list-decimal' : 'list-disc')}>
        {items.map((t) => (
          <li key={t}>
            <Markdown compact className="inline">{t}</Markdown>
          </li>
        ))}
      </List>
    </div>
  );
}

/** Interactive diagnostic workflow for one troubleshooting entry. Remount (key) to reset ticks. */
export function TroubleshootingDetail({ entry }: { entry: TroubleshootingEntry }) {
  const [done, setDone] = useState<Set<number>>(() => new Set());
  const { bookmarks, toggleBookmark } = useUser();
  const bmId = `ts:${entry.id}`;
  const marked = bookmarks.some((b) => b.id === bmId);
  const steps = entry.diagnosticSteps;
  const toggle = (i: number) =>
    setDone((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  const nextStep = steps.findIndex((_, i) => !done.has(i));

  return (
    <article className="rounded-lg border border-line bg-panel" aria-labelledby="ts-title">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <Badge tone="info">{entry.category}</Badge>
          <h2 id="ts-title" className="mt-1 text-lg font-semibold text-ink">
            {entry.title}
          </h2>
        </div>
        <Button
          size="sm"
          aria-pressed={marked}
          onClick={() => toggleBookmark({ id: bmId, type: 'troubleshooting', path: `/troubleshooting?p=${entry.id}`, title: entry.title })}
        >
          {marked ? <BookmarkCheck size={14} className="text-accent" /> : <Bookmark size={14} />}
          {marked ? 'Bookmarked' : 'Bookmark'}
        </Button>
      </header>

      <div className="grid gap-5 p-4 md:grid-cols-2">
        <Section title="Symptoms" tone="text-bad" items={entry.symptoms} />
        <Section title="Likely causes" tone="text-warn" items={entry.likelyCauses} />
      </div>

      <div className="border-t border-line p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-accent">Diagnostic workflow</h3>
          <div className="flex items-center gap-2 text-xs text-muted">
            {done.size}/{steps.length} done
            <Button size="sm" variant="ghost" onClick={() => setDone(new Set())} disabled={!done.size} aria-label="Reset workflow">
              <RotateCcw size={12} /> Reset
            </Button>
          </div>
        </div>
        <ProgressBar value={steps.length ? done.size / steps.length : 0} label="Diagnostic progress" className="mb-3" />
        <ol className="flex flex-col gap-1.5">
          {steps.map((s, i) => {
            const checked = done.has(i);
            return (
              <li key={i}>
                <label
                  className={clsx(
                    'flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2 text-sm transition-colors',
                    checked ? 'border-ok/50 bg-ok-soft/40 text-muted' : i === nextStep ? 'border-accent/60 bg-accent-soft/30 text-ink' : 'border-line text-ink',
                  )}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggle(i)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" />
                  <span className="w-5 shrink-0 font-mono text-xs text-muted">{i + 1}.</span>
                  <span className={clsx('flex-1', checked && 'line-through decoration-muted/60')}>
                    <Markdown compact className="inline">{s}</Markdown>
                  </span>
                </label>
              </li>
            );
          })}
        </ol>
        {steps.length > 0 && done.size === steps.length && (
          <p className="mt-2 text-sm text-ok">All steps checked — compare your findings with the expected observations below.</p>
        )}
      </div>

      <div className="grid gap-5 border-t border-line p-4 md:grid-cols-2">
        <Section title="Data to collect" tone="text-info" items={entry.dataToCollect} />
        <Section title="Expected observations" tone="text-muted" items={entry.expectedObservations} />
      </div>
      <div className="border-t border-line p-4">
        <Section title="Potential solutions" tone="text-ok" items={entry.solutions} />
      </div>

      {((entry.relatedModules?.length ?? 0) > 0 || (entry.relatedCalculators?.length ?? 0) > 0) && (
        <footer className="flex flex-wrap gap-2 border-t border-line px-4 py-3">
          {entry.relatedModules?.map((m) => (
            <Link key={m} to={modulePath(m)} className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-xs text-ink hover:border-accent hover:text-accent">
              <BookOpen size={12} /> {moduleTitle(m)}
            </Link>
          ))}
          {entry.relatedCalculators?.map((c) => (
            <Link key={c} to={`/calculators/${c}`} className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-xs text-ink hover:border-accent hover:text-accent">
              <Calculator size={12} /> {getCalculator(c)?.title ?? c}
            </Link>
          ))}
        </footer>
      )}
    </article>
  );
}
