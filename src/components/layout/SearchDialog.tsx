import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import clsx from 'clsx';
import { indexSections, search, snippet, type SearchKind } from '@/lib/search';
import { Badge } from '@/components/ui';

const KIND_LABEL: Record<SearchKind, string> = {
  page: 'Page',
  chapter: 'Module',
  section: 'Section',
  calculator: 'Calculator',
  simulation: 'Simulation',
  formula: 'Formula',
  glossary: 'Glossary',
  troubleshooting: 'Troubleshooting',
};

export default function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const navigate = useNavigate();
  const [indexVersion, setIndexVersion] = useState(0);
  const [fullText, setFullText] = useState(false);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    indexSections().then(() => {
      if (!alive) return;
      setFullText(true);
      setIndexVersion((v) => v + 1);
    });
    return () => {
      alive = false;
    };
  }, [open]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const results = useMemo(() => search(q), [q, indexVersion]);

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;
  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[10vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search VisionLab"
        className="flex max-h-[75vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-line bg-panel shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line px-3">
          <Search size={16} className="text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter' && results[active]) go(results[active].path);
            }}
            placeholder="Search chapters, calculators, formulas, glossary, troubleshooting…"
            aria-label="Search query"
            className="h-12 flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="rounded p-1 text-muted hover:text-ink">
            <X size={16} />
          </button>
        </div>
        <ul ref={listRef} className="overflow-y-auto py-1" role="listbox" aria-label="Search results">
          {q && results.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">No results for “{q}”.</li>}
          {!q && <li className="px-4 py-6 text-center text-sm text-muted">Try “bandwidth”, “Bayer”, “stride”, “NRZI”, “depth of field”, “dropped frames”…</li>}
          {results.map((r, i) => (
            <li key={r.path + r.title} role="option" aria-selected={i === active} data-idx={i}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r.path)}
                className={clsx('flex w-full flex-col items-start gap-0.5 px-4 py-2 text-left', i === active && 'bg-accent-soft/60')}
              >
                <div className="flex w-full items-center gap-2">
                  <Badge tone={r.kind === 'section' || r.kind === 'chapter' ? 'accent' : r.kind === 'calculator' || r.kind === 'simulation' ? 'ok' : 'neutral'}>{KIND_LABEL[r.kind]}</Badge>
                  <span className="truncate text-sm font-medium text-ink">{r.title}</span>
                  {r.kind === 'section' && <span className="ml-auto truncate text-xs text-muted">{r.context}</span>}
                </div>
                <span className="line-clamp-1 text-xs text-muted">{snippet(r, q)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-4 border-t border-line px-4 py-2 text-[11px] text-muted">
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span>Esc close</span>
          {!fullText && <span className="ml-auto">Indexing chapter text…</span>}
        </div>
      </div>
    </div>
  );
}
