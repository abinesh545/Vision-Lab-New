import type { Difficulty, Exercise, Flashcard, QuizQuestion } from '@/content/types';
import { MODULES } from '@/content/registry';
import type { QuizAttempt } from '@/lib/store/learning';

/**
 * Cross-module pools for the practice pages. MODULES may be partially authored
 * while content is being written, so every accessor tolerates missing arrays.
 */
export type DifficultyFilter = 'all' | Difficulty;

export const DIFFICULTY_OPTIONS: { value: DifficultyFilter; label: string }[] = [
  { value: 'all', label: 'All levels' },
  { value: 'foundation', label: 'Foundation' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export const SYNTHETIC_QUIZ_TITLES: Record<string, string> = { mixed: 'Mixed quiz', revision: 'Missed-question revision' };

export interface Tagged<T> {
  item: T;
  moduleId: string;
}

export function allQuestions(): Tagged<QuizQuestion>[] {
  return MODULES.flatMap((m) => (m.quiz ?? []).map((item) => ({ item, moduleId: m.id })));
}

export function allFlashcards(): Tagged<Flashcard>[] {
  return MODULES.flatMap((m) => (m.flashcards ?? []).map((item) => ({ item, moduleId: m.id })));
}

export function allExercises(): Tagged<Exercise>[] {
  return MODULES.flatMap((m) => (m.exercises ?? []).map((item) => ({ item, moduleId: m.id })));
}

export const byDifficulty = <T extends { difficulty: Difficulty }>(items: T[], d: DifficultyFilter) => (d === 'all' ? items : items.filter((x) => x.difficulty === d));

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface ScoreSummary {
  attempts: number;
  best?: number;
  last?: number;
}

/** Best and last score (0–1) per quiz id. Attempts are stored newest first. */
export function scoreSummary(attempts: QuizAttempt[], moduleId: string): ScoreSummary {
  const mine = attempts.filter((a) => a.moduleId === moduleId && a.total > 0);
  if (!mine.length) return { attempts: 0 };
  return { attempts: mine.length, last: mine[0].correct / mine[0].total, best: Math.max(...mine.map((a) => a.correct / a.total)) };
}

export const pct = (r?: number) => (r === undefined ? '—' : `${Math.round(r * 100)}%`);
