import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useUser, type BookmarkType } from '@/lib/store/learning';
import { EmptyState, IconButton } from '@/components/ui';

const TYPE_LABEL: Record<BookmarkType, string> = {
  module: 'Modules',
  section: 'Sections',
  calculator: 'Calculators',
  simulation: 'Simulations',
  formula: 'Formulas',
  glossary: 'Glossary terms',
  troubleshooting: 'Troubleshooting',
};
const ORDER: BookmarkType[] = ['module', 'section', 'calculator', 'simulation', 'formula', 'glossary', 'troubleshooting'];

export function BookmarksTab() {
  const { bookmarks, toggleBookmark } = useUser();
  if (!bookmarks.length) {
    return <EmptyState title="No bookmarks yet">Use the bookmark buttons on modules, calculators, glossary terms and troubleshooting entries.</EmptyState>;
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {ORDER.map((type) => {
        const items = bookmarks.filter((b) => b.type === type);
        if (!items.length) return null;
        return (
          <section key={type} className="rounded-lg border border-line bg-panel" aria-labelledby={`bm-${type}`}>
            <h3 id={`bm-${type}`} className="border-b border-line px-3 py-2 text-sm font-semibold text-ink">
              {TYPE_LABEL[type]} <span className="font-normal text-muted">({items.length})</span>
            </h3>
            <ul className="divide-y divide-line">
              {items.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-2 px-3 py-1.5">
                  <Link to={b.path} className="min-w-0 truncate text-sm text-ink hover:text-accent">
                    {b.title}
                  </Link>
                  <IconButton label={`Remove bookmark ${b.title}`} onClick={() => toggleBookmark(b)}>
                    <X size={14} />
                  </IconButton>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
