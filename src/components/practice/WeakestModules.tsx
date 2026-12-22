import { Link } from 'react-router-dom';
import { MODULES, modulePath } from '@/content/registry';
import { moduleProgress } from '@/lib/progress';
import { useUser } from '@/lib/store/learning';
import { EmptyState, ProgressBar } from '@/components/ui';
import { pct, scoreSummary } from './pool';

/**
 * Ranks modules by a simple mastery score = mean of reading progress and the
 * last quiz score (quiz counts only if attempted). Lowest first.
 */
export function WeakestModules({ limit = 6 }: { limit?: number }) {
  const { completed, quizAttempts } = useUser();
  const rows = MODULES.map((m) => {
    const p = moduleProgress(m.id, completed).ratio;
    const s = scoreSummary(quizAttempts, m.id);
    const mastery = s.last === undefined ? p / 2 : (p + s.last) / 2;
    return { m, p, s, mastery };
  })
    .sort((a, b) => a.mastery - b.mastery || a.m.number - b.m.number)
    .slice(0, limit);

  if (!rows.length) return <EmptyState title="No modules available yet" />;
  return (
    <ul className="flex flex-col gap-2">
      {rows.map(({ m, p, s, mastery }) => (
        <li key={m.id} className="rounded-md border border-line px-3 py-2">
          <div className="flex items-baseline justify-between gap-2">
            <Link to={modulePath(m.id)} className="text-sm font-medium text-ink hover:text-accent">
              {m.number}. {m.title}
            </Link>
            <span className="font-mono text-xs tabular-nums text-muted">{pct(mastery)}</span>
          </div>
          <ProgressBar value={mastery} className="mt-1.5" label={`${m.title} mastery`} />
          <div className="mt-1 flex gap-3 text-[11px] text-muted">
            <span>Read {pct(p)}</span>
            <span>Last quiz {pct(s.last)}</span>
            <Link to="/practice/quiz" className="ml-auto text-accent hover:underline">Quiz</Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
