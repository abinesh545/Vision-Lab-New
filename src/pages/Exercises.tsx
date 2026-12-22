import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MODULES, modulePath } from '@/content/registry';
import { EmptyState, PageHeader, ProgressBar, SelectField, Segmented } from '@/components/ui';
import { ExerciseList } from '@/components/learning/ExerciseList';
import { allExercises, byDifficulty, DIFFICULTY_OPTIONS, type DifficultyFilter } from '@/components/practice/pool';
import { useUser } from '@/lib/store/learning';

type Status = 'all' | 'open' | 'done';

export default function Exercises() {
  const { exercisesDone } = useUser();
  const [moduleId, setModuleId] = useState('all');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [status, setStatus] = useState<Status>('all');
  const pool = useMemo(() => allExercises(), []);
  const modules = MODULES.filter((m) => (m.exercises?.length ?? 0) > 0);

  const doneTotal = pool.filter((e) => exercisesDone[e.item.id]).length;
  const groups = modules
    .filter((m) => moduleId === 'all' || m.id === moduleId)
    .map((m) => {
      const items = byDifficulty(m.exercises ?? [], difficulty).filter((e) =>
        status === 'all' ? true : status === 'done' ? !!exercisesDone[e.id] : !exercisesDone[e.id],
      );
      return { m, items, done: (m.exercises ?? []).filter((e) => exercisesDone[e.id]).length };
    })
    .filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Practice"
        title="Practical exercises"
        subtitle="Engineering problems with progressive hints and worked solutions. Tick an exercise off once you can solve it without looking."
      />

      <div className="mb-4 rounded-lg border border-line bg-panel p-4">
        <div className="mb-1 flex justify-between text-sm">
          <span className="text-ink">Completed</span>
          <span className="font-mono tabular-nums text-muted">
            {doneTotal} / {pool.length}
          </span>
        </div>
        <ProgressBar value={pool.length ? doneTotal / pool.length : 0} label="Exercises completed" />
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div className="min-w-56 flex-1">
            <SelectField
              label="Module"
              value={moduleId}
              onChange={setModuleId}
              options={[{ value: 'all', label: 'All modules' }, ...modules.map((m) => ({ value: m.id, label: `${m.number}. ${m.title}` }))]}
            />
          </div>
          <Segmented<DifficultyFilter> label="Difficulty" value={difficulty} onChange={setDifficulty} options={DIFFICULTY_OPTIONS} />
          <Segmented<Status>
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All' },
              { value: 'open', label: 'Open' },
              { value: 'done', label: 'Done' },
            ]}
          />
        </div>
      </div>

      {pool.length === 0 ? (
        <EmptyState title="No exercises yet">Module content is still being written; exercises appear here automatically.</EmptyState>
      ) : groups.length === 0 ? (
        <EmptyState title="No exercises match these filters" />
      ) : (
        groups.map(({ m, items, done }) => (
          <section key={m.id} className="mb-6" aria-labelledby={`ex-${m.id}`}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`ex-${m.id}`} className="text-base font-semibold text-ink">
                <Link to={modulePath(m.id)} className="hover:text-accent">
                  {m.number}. {m.title}
                </Link>
              </h2>
              <span className="text-xs text-muted">
                {done}/{m.exercises.length} done
              </span>
            </div>
            <ExerciseList exercises={items} />
          </section>
        ))
      )}
    </div>
  );
}
