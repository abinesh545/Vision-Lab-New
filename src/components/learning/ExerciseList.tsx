import { useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import type { Exercise } from '@/content/types';
import { Badge, Button } from '@/components/ui';
import { Markdown } from '@/components/content/Markdown';
import { useUser } from '@/lib/store/learning';

function ExerciseItem({ ex }: { ex: Exercise }) {
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const { exercisesDone, setExerciseDone } = useUser();
  const done = !!exercisesDone[ex.id];
  return (
    <li className="rounded-lg border border-line bg-panel p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setExerciseDone(ex.id, !done)} aria-label={done ? 'Mark as not done' : 'Mark as done'} className="text-muted hover:text-ok">
          {done ? <CheckCircle2 size={18} className="text-ok" /> : <Circle size={18} />}
        </button>
        <h4 className="text-sm font-semibold text-ink">{ex.title}</h4>
        <Badge tone={ex.difficulty === 'advanced' ? 'bad' : ex.difficulty === 'intermediate' ? 'warn' : 'ok'}>{ex.difficulty}</Badge>
      </div>
      <Markdown compact>{ex.prompt}</Markdown>
      {ex.hints && hints > 0 && (
        <ol className="mt-3 space-y-1">
          {ex.hints.slice(0, hints).map((h, i) => (
            <li key={i} className="rounded bg-panel-2 px-3 py-1.5 text-sm">
              <span className="mr-1 text-xs font-semibold text-muted">Hint {i + 1}:</span>
              <Markdown compact className="inline">{h}</Markdown>
            </li>
          ))}
        </ol>
      )}
      <div className="no-print mt-3 flex flex-wrap gap-2">
        {ex.hints && hints < ex.hints.length && (
          <Button size="sm" onClick={() => setHints((h) => h + 1)}>Show hint ({hints + 1}/{ex.hints.length})</Button>
        )}
        <Button size="sm" onClick={() => setShowSolution((s) => !s)}>{showSolution ? 'Hide solution' : 'Show solution'}</Button>
      </div>
      {showSolution && (
        <div className="mt-3 rounded-md border-l-4 border-ok bg-ok-soft/40 px-4 py-3">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">Solution</div>
          <Markdown compact>{ex.solution}</Markdown>
        </div>
      )}
    </li>
  );
}

export function ExerciseList({ exercises }: { exercises: Exercise[] }) {
  if (!exercises.length) return <p className="text-sm text-muted">No exercises available.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {exercises.map((e) => (
        <ExerciseItem key={e.id} ex={e} />
      ))}
    </ul>
  );
}
