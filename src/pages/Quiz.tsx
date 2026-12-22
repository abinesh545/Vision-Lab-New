import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shuffle } from 'lucide-react';
import type { QuizQuestion } from '@/content/types';
import { MODULES, modulePath } from '@/content/registry';
import { Badge, Button, Card, EmptyState, PageHeader, SelectField, Stat } from '@/components/ui';
import { QuizRunner } from '@/components/learning/QuizRunner';
import { AttemptHistory } from '@/components/practice/AttemptHistory';
import { allQuestions, byDifficulty, DIFFICULTY_OPTIONS, pct, scoreSummary, shuffle, type DifficultyFilter } from '@/components/practice/pool';
import { useUser } from '@/lib/store/learning';

interface Session {
  id: string;
  title: string;
  questions: QuizQuestion[];
  run: number;
}

export default function Quiz() {
  const { quizAttempts } = useUser();
  const [session, setSession] = useState<Session | null>(null);
  const [count, setCount] = useState('10');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const pool = useMemo(() => allQuestions(), []);
  const mixedAvailable = byDifficulty(pool.map((p) => p.item), difficulty).length;
  const modules = MODULES.filter((m) => (m.quiz?.length ?? 0) > 0);

  const startModule = (id: string) => {
    const m = MODULES.find((x) => x.id === id);
    if (!m) return;
    const filtered = byDifficulty(m.quiz ?? [], difficulty);
    setSession({ id, title: m.title, questions: filtered.length ? filtered : m.quiz ?? [], run: Date.now() });
  };
  const startMixed = () => {
    const qs = shuffle(byDifficulty(pool.map((p) => p.item), difficulty)).slice(0, Number(count));
    setSession({ id: 'mixed', title: 'Mixed quiz', questions: qs, run: Date.now() });
  };

  if (session) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader
          eyebrow="Quiz"
          title={session.title}
          actions={
            <Button size="sm" onClick={() => setSession(null)}>
              <ArrowLeft size={14} /> All quizzes
            </Button>
          }
        />
        <QuizRunner key={session.run} questions={session.questions} moduleId={session.id} title={session.title} />
        {session.id !== 'mixed' && (
          <p className="mt-3 text-sm">
            <Link to={modulePath(session.id)} className="text-accent hover:underline">Review the module →</Link>
          </p>
        )}
      </div>
    );
  }

  const totalQ = quizAttempts.reduce((s, a) => s + a.total, 0);
  const overall = totalQ ? quizAttempts.reduce((s, a) => s + a.correct, 0) / totalQ : undefined;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Practice"
        title="Quizzes"
        subtitle="Check your understanding module by module, or mix questions across the whole course. Every answer is recorded so missed questions come back in revision sessions."
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Questions available" value={pool.length} />
        <Stat label="Quizzes taken" value={quizAttempts.length} />
        <Stat label="Average score" value={pct(overall)} tone={overall === undefined ? undefined : overall >= 0.8 ? 'ok' : overall >= 0.5 ? 'warn' : 'bad'} />
        <Stat label="Modules with quizzes" value={modules.length} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Module quizzes" bodyClassName="p-0">
          {modules.length === 0 ? (
            <div className="p-4">
              <EmptyState title="No quiz questions yet">Module content is still being written.</EmptyState>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {modules.map((m) => {
                const s = scoreSummary(quizAttempts, m.id);
                return (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-ink">
                        {m.number}. {m.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span>{m.quiz.length} questions</span>
                        <span>Best {pct(s.best)}</span>
                        <span>Last {pct(s.last)}</span>
                        {s.attempts > 0 && <Badge tone={(s.best ?? 0) >= 0.8 ? 'ok' : 'warn'}>{s.attempts} attempt(s)</Badge>}
                      </div>
                    </div>
                    <Button size="sm" variant="primary" onClick={() => startModule(m.id)} aria-label={`Start quiz: ${m.title}`}>
                      Start
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card title="Mixed quiz">
            <div className="flex flex-col gap-3">
              <SelectField label="Difficulty" value={difficulty} onChange={(v) => setDifficulty(v as DifficultyFilter)} options={DIFFICULTY_OPTIONS} />
              <SelectField
                label="Number of questions"
                value={count}
                onChange={setCount}
                options={['5', '10', '20', '40'].map((n) => ({ value: n, label: `${n} questions` }))}
              />
              <p className="text-xs text-muted">{mixedAvailable} question(s) match. The difficulty filter also applies to module quizzes.</p>
              <Button variant="primary" onClick={startMixed} disabled={mixedAvailable === 0}>
                <Shuffle size={14} /> Start mixed quiz
              </Button>
            </div>
          </Card>
          <Card title="Attempt history">
            <AttemptHistory attempts={quizAttempts} limit={15} />
          </Card>
        </div>
      </div>
    </div>
  );
}
