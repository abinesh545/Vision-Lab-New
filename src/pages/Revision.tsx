import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { QuizQuestion } from '@/content/types';
import { Button, Card, EmptyState, PageHeader, Segmented, Stat } from '@/components/ui';
import { FlashcardDeck } from '@/components/learning/FlashcardDeck';
import { QuizRunner } from '@/components/learning/QuizRunner';
import { WeakestModules } from '@/components/practice/WeakestModules';
import { allFlashcards, allQuestions, byDifficulty, DIFFICULTY_OPTIONS, shuffle, type DifficultyFilter } from '@/components/practice/pool';
import { useUser } from '@/lib/store/learning';

/** Mixed revision session: due cards, missed questions, weakest modules. */
export default function Revision() {
  const { flashcards, quizAnswers } = useUser();
  const [now] = useState(() => Date.now());
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [missedRun, setMissedRun] = useState<{ run: number; questions: QuizQuestion[] } | null>(null);

  const cards = useMemo(() => allFlashcards().map((c) => c.item), []);
  const dueCount = cards.filter((c) => (flashcards[c.id]?.due ?? 0) <= now).length;
  const questions = useMemo(() => allQuestions().map((q) => q.item), []);
  const missed = byDifficulty(
    questions.filter((q) => quizAnswers[q.id] && !quizAnswers[q.id].correct),
    difficulty,
  );

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Practice"
        title="Revision session"
        subtitle="One place to consolidate: review the flashcards that are due, re-answer questions you previously got wrong, and revisit your weakest modules."
        actions={<Segmented<DifficultyFilter> label="Difficulty" value={difficulty} onChange={(v) => { setDifficulty(v); setMissedRun(null); }} options={DIFFICULTY_OPTIONS} />}
      />

      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Cards due" value={dueCount} tone={dueCount ? 'accent' : 'ok'} />
        <Stat label="Missed questions" value={missed.length} tone={missed.length ? 'warn' : 'ok'} />
        <Stat label="Questions answered" value={Object.keys(quizAnswers).length} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="1 · Due flashcards">
            {cards.length === 0 ? (
              <EmptyState title="No flashcards yet" />
            ) : (
              <FlashcardDeck cards={cards} dueOnly />
            )}
          </Card>

          <Card
            title="2 · Previously missed questions"
            actions={
              missedRun && (
                <Button size="sm" variant="ghost" onClick={() => setMissedRun(null)}>
                  <RotateCcw size={12} /> Reset
                </Button>
              )
            }
          >
            {missedRun ? (
              <QuizRunner key={missedRun.run} questions={missedRun.questions} moduleId="revision" title="Missed-question revision" />
            ) : missed.length === 0 ? (
              <EmptyState title="Nothing to re-ask">
                {Object.keys(quizAnswers).length ? 'Every recorded answer at this level is correct — well done.' : 'Take a quiz first; wrong answers will be collected here.'}
              </EmptyState>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">
                  {missed.length} question(s) were last answered incorrectly. Answering correctly removes them from this list.
                </p>
                <Button variant="primary" onClick={() => setMissedRun({ run: Date.now(), questions: shuffle(missed).slice(0, 20) })}>
                  Re-ask {Math.min(20, missed.length)} question(s)
                </Button>
              </div>
            )}
          </Card>
        </div>

        <Card title="3 · Weakest modules">
          <p className="mb-3 text-xs text-muted">Mastery = average of reading progress and last quiz score (reading only counts half until you take a quiz).</p>
          <WeakestModules />
        </Card>
      </div>
    </div>
  );
}
