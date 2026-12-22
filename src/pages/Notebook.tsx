import { useSearchParams, Link } from 'react-router-dom';
import { PageHeader, Tabs } from '@/components/ui';
import { BookmarksTab } from '@/components/practice/BookmarksTab';
import { NotesTab } from '@/components/practice/NotesTab';
import { HistoryTab, SavedTab } from '@/components/practice/CalcRecordsTab';
import { useUser } from '@/lib/store/learning';

type Tab = 'bookmarks' | 'notes' | 'history' | 'saved';
const TABS: Tab[] = ['bookmarks', 'notes', 'history', 'saved'];

export default function Notebook() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.includes(raw) ? raw : 'bookmarks';
  const { bookmarks, notes, calcHistory, savedCalcs } = useUser();
  const n = (k: number) => <span className="ml-1 text-xs text-muted">{k}</span>;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Personal"
        title="Notebook"
        subtitle={
          <>
            Your bookmarks, notes, calculation history and saved configurations — stored only in this browser. Use{' '}
            <Link to="/settings" className="text-accent hover:underline">Settings &amp; backup</Link> to export everything to a file.
          </>
        }
      />
      <Tabs<Tab>
        value={tab}
        onChange={(t) => setParams({ tab: t }, { replace: true })}
        tabs={[
          { id: 'bookmarks', label: <>Bookmarks{n(bookmarks.length)}</> },
          { id: 'notes', label: <>Notes{n(Object.keys(notes).length)}</> },
          { id: 'history', label: <>Calculation history{n(calcHistory.length)}</> },
          { id: 'saved', label: <>Saved configurations{n(savedCalcs.length)}</> },
        ]}
      />
      <div className="mt-4" role="tabpanel">
        {tab === 'bookmarks' && <BookmarksTab />}
        {tab === 'notes' && <NotesTab />}
        {tab === 'history' && <HistoryTab />}
        {tab === 'saved' && <SavedTab />}
      </div>
    </div>
  );
}
