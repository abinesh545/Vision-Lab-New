import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { getCalculator } from '@/calculators/registry';
import { useUser, type CalcRecord } from '@/lib/store/learning';
import { Button, EmptyState, IconButton } from '@/components/ui';

const when = (t: number) => new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const loadPath = (r: CalcRecord) => `/calculators/${r.calcId}?load=${encodeURIComponent(r.id)}`;

function RecordRow({ r, onDelete, saved }: { r: CalcRecord; onDelete?: () => void; saved?: boolean }) {
  const calc = getCalculator(r.calcId);
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
      <div className="min-w-0">
        <Link to={loadPath(r)} className="text-sm font-medium text-ink hover:text-accent">
          {saved && r.name ? r.name : r.title || calc?.title || r.calcId}
        </Link>
        <div className="text-xs text-muted">
          {saved && r.name && <span>{r.title || calc?.title} · </span>}
          {r.mode && r.mode !== 'default' && <span>{r.mode} · </span>}
          {when(r.at)}
        </div>
        {r.summary && <div className="mt-0.5 font-mono text-xs text-ink">{r.summary}</div>}
      </div>
      <div className="flex items-center gap-1">
        <Link to={loadPath(r)} className="rounded px-2 py-1 text-xs text-accent hover:bg-accent-soft">
          {saved ? 'Open' : 'Restore'}
        </Link>
        {onDelete && (
          <IconButton label={`Delete ${r.name ?? r.title}`} onClick={onDelete}>
            <Trash2 size={14} />
          </IconButton>
        )}
      </div>
    </li>
  );
}

export function HistoryTab() {
  const { calcHistory, clearCalcHistory } = useUser();
  if (!calcHistory.length) return <EmptyState title="No calculations yet">Results from the calculators are logged here automatically.</EmptyState>;
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm text-muted">Last {calcHistory.length} calculation(s), newest first.</p>
        <Button
          size="sm"
          variant="danger"
          onClick={() => {
            if (window.confirm('Clear the entire calculation history?')) clearCalcHistory();
          }}
        >
          <Trash2 size={14} /> Clear history
        </Button>
      </div>
      <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
        {calcHistory.map((r) => (
          <RecordRow key={r.id} r={r} />
        ))}
      </ul>
    </div>
  );
}

export function SavedTab() {
  const { savedCalcs, deleteSavedCalc } = useUser();
  if (!savedCalcs.length) return <EmptyState title="No saved configurations">Use “Save configuration” in any calculator to keep a named set of inputs.</EmptyState>;
  return (
    <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
      {savedCalcs.map((r) => (
        <RecordRow key={r.id} r={r} saved onDelete={() => deleteSavedCalc(r.id)} />
      ))}
    </ul>
  );
}
