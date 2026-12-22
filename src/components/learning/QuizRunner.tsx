import { useState } from 'react';
import clsx from 'clsx';
import { Check, X } from 'lucide-react';
import type { QuizQuestion } from '@/content/types';
import { Badge, Button } from '@/components/ui';
import { Markdown } from '@/components/content/Markdown';
import { useUser } from '@/lib/store/learning';

/**
 * Runs a list of multiple-choice questions one at a time. Answers are recorded
 * per question (for revision of missed questions) and the final score is stored
 * as an attempt against `moduleId`.
 */
export function QuizRunner({ questions, moduleId, title }: { questions: QuizQuestion[]; moduleId: string; title?: string }) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const { recordQuizAnswer, recordQuizAttempt } = useUser();

  if (!questions.length) return <p className="text-sm text-muted">No questions available.</p>;
  const q = questions[idx];

  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const correct = i === q.answer;
    if (correct) setScore((s) => s + 1);
    recordQuizAnswer(q.id, correct);
  };
  const next = () => {
    if (idx + 1 >= questions.length) {
      setFinished(true);
      recordQuizAttempt({ moduleId, correct: score, total: questions.length });
      return;
    }
    setIdx(idx + 1);
    setPicked(null);
  };
  const restart = () => {
    setIdx(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="rounded-lg border border-line bg-panel p-5 text-center" data-testid="quiz-finished">
        <div className="text-sm text-muted">{title ?? 'Quiz'} complete</div>
        <div className={clsx('mt-1 text-3xl font-semibold tabular-nums', pct >= 80 ? 'text-ok' : pct >= 50 ? 'text-warn' : 'text-bad')}>
          {score} / {questions.length}
        </div>
        <p className="mt-1 text-sm text-muted">{pct >= 80 ? 'Strong understanding.' : 'Review the explanations and the related sections, then retry.'}</p>
        <Button className="mt-4" variant="primary" onClick={restart}>Retry quiz</Button>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-line bg-panel p-4 sm:p-5" data-testid="quiz">
      <div className="mb-3 flex items-center justify-between text-xs text-muted">
        <span>
          Question {idx + 1} of {questions.length}
        </span>
        <Badge tone={q.difficulty === 'advanced' ? 'bad' : q.difficulty === 'intermediate' ? 'warn' : 'ok'}>{q.difficulty}</Badge>
      </div>
      <Markdown compact className="mb-3 font-medium">{q.question}</Markdown>
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Answer options">
        {q.options.map((o, i) => {
          const state = picked === null ? 'idle' : i === q.answer ? 'correct' : i === picked ? 'wrong' : 'idle';
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={picked === i}
              disabled={picked !== null}
              onClick={() => choose(i)}
              className={clsx(
                'flex items-start gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors',
                state === 'idle' && 'border-line hover:border-accent/60 hover:bg-panel-2',
                state === 'correct' && 'border-ok bg-ok-soft text-ink',
                state === 'wrong' && 'border-bad bg-bad-soft text-ink',
                picked !== null && 'cursor-default',
              )}
            >
              <span className="mt-0.5 w-4 shrink-0 font-mono text-xs text-muted">{String.fromCharCode(65 + i)}</span>
              <span className="flex-1">
                <Markdown compact>{o}</Markdown>
              </span>
              {state === 'correct' && <Check size={16} className="mt-0.5 text-ok" />}
              {state === 'wrong' && <X size={16} className="mt-0.5 text-bad" />}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="mt-4 rounded-md bg-panel-2 px-3 py-2 text-sm">
          <div className={clsx('mb-1 text-xs font-semibold', picked === q.answer ? 'text-ok' : 'text-bad')}>{picked === q.answer ? 'Correct' : 'Not quite'}</div>
          <Markdown compact>{q.explanation}</Markdown>
        </div>
      )}
      <div className="mt-4 flex justify-end">
        <Button variant="primary" disabled={picked === null} onClick={next}>
          {idx + 1 >= questions.length ? 'Finish' : 'Next question'}
        </Button>
      </div>
    </div>
  );
}
