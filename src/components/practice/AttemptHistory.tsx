import clsx from 'clsx';
import { moduleTitle } from '@/content/registry';
import { EmptyState } from '@/components/ui';
import type { QuizAttempt } from '@/lib/store/learning';
import { SYNTHETIC_QUIZ_TITLES } from './pool';

const fmt = (t: number) => new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function AttemptHistory({ attempts, limit = 25 }: { attempts: QuizAttempt[]; limit?: number }) {
  if (!attempts.length) return <EmptyState title="No quiz attempts yet">Finish a quiz to see your history here.</EmptyState>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th className="py-1.5 pr-3 font-medium">When</th>
            <th className="py-1.5 pr-3 font-medium">Quiz</th>
            <th className="py-1.5 text-right font-medium">Score</th>
          </tr>
        </thead>
        <tbody>
          {attempts.slice(0, limit).map((a, i) => {
            const r = a.total ? a.correct / a.total : 0;
            return (
              <tr key={`${a.at}-${i}`} className="border-b border-line/60">
                <td className="whitespace-nowrap py-1.5 pr-3 text-muted">{fmt(a.at)}</td>
                <td className="py-1.5 pr-3 text-ink">{SYNTHETIC_QUIZ_TITLES[a.moduleId] ?? moduleTitle(a.moduleId)}</td>
                <td className={clsx('py-1.5 text-right font-mono tabular-nums', r >= 0.8 ? 'text-ok' : r >= 0.5 ? 'text-warn' : 'text-bad')}>
                  {a.correct}/{a.total}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
