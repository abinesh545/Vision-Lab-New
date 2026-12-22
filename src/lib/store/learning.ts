import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CalcValues } from '@/calculators/types';

/**
 * All user-specific data lives in this single persisted store (localStorage key
 * "visionlab-user"). Export/import serialises exactly this state, so a backup
 * file restores everything: progress, notes, bookmarks, quiz/flashcard state,
 * calculator history and saved configurations.
 */

export type BookmarkType = 'module' | 'section' | 'calculator' | 'simulation' | 'formula' | 'glossary' | 'troubleshooting';

export interface Bookmark {
  id: string;
  type: BookmarkType;
  /** Router path, e.g. "/learn/adc?s=quantization". */
  path: string;
  title: string;
  createdAt: number;
}

export interface Note {
  text: string;
  updatedAt: number;
}

export interface FlashcardState {
  /** Leitner box 0–5. */
  box: number;
  /** Epoch ms when next due. */
  due: number;
  reviews: number;
  lapses: number;
}

export interface QuizAttempt {
  moduleId: string;
  correct: number;
  total: number;
  at: number;
}

export interface CalcRecord {
  id: string;
  calcId: string;
  title: string;
  mode: string;
  values: CalcValues;
  /** Human-readable headline result. */
  summary: string;
  at: number;
  /** Present for saved configurations. */
  name?: string;
}

export type Theme = 'light' | 'dark' | 'system';

export interface UserState {
  theme: Theme;
  sidebarCollapsed: Record<string, boolean>;
  /** sectionKey "m01/slug" → completion timestamp. */
  completed: Record<string, number>;
  bookmarks: Bookmark[];
  /** key = module id, or any page key such as "calc:bandwidth". */
  notes: Record<string, Note>;
  recent: { moduleId: string; at: number }[];
  quizAttempts: QuizAttempt[];
  /** questionId → last answer correct? */
  quizAnswers: Record<string, { correct: boolean; at: number }>;
  flashcards: Record<string, FlashcardState>;
  exercisesDone: Record<string, number>;
  calcHistory: CalcRecord[];
  savedCalcs: CalcRecord[];
}

export interface UserActions {
  setTheme: (t: Theme) => void;
  toggleSidebarGroup: (id: string) => void;
  setSectionComplete: (moduleId: string, sectionId: string, done: boolean) => void;
  setModuleComplete: (moduleId: string, sectionIds: string[], done: boolean) => void;
  toggleBookmark: (b: Omit<Bookmark, 'createdAt'>) => void;
  isBookmarked: (id: string) => boolean;
  setNote: (key: string, text: string) => void;
  visitModule: (moduleId: string) => void;
  recordQuizAnswer: (questionId: string, correct: boolean) => void;
  recordQuizAttempt: (a: Omit<QuizAttempt, 'at'>) => void;
  reviewFlashcard: (cardId: string, remembered: boolean) => void;
  setExerciseDone: (id: string, done: boolean) => void;
  addCalcHistory: (r: Omit<CalcRecord, 'id' | 'at'>) => void;
  clearCalcHistory: () => void;
  saveCalc: (r: Omit<CalcRecord, 'id' | 'at'>) => void;
  deleteSavedCalc: (id: string) => void;
  importState: (data: unknown, mode: 'replace' | 'merge') => void;
  resetAll: () => void;
}

export const initialUserState: UserState = {
  theme: 'system',
  sidebarCollapsed: {},
  completed: {},
  bookmarks: [],
  notes: {},
  recent: [],
  quizAttempts: [],
  quizAnswers: {},
  flashcards: {},
  exercisesDone: {},
  calcHistory: [],
  savedCalcs: [],
};

/** Leitner intervals in days for boxes 0..5. */
export const LEITNER_DAYS = [0, 1, 2, 4, 8, 16];
const DAY = 86_400_000;

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const STORAGE_KEY = 'visionlab-user';
export const EXPORT_FORMAT = 'visionlab-backup';
export const EXPORT_VERSION = 1;

export const useUser = create<UserState & UserActions>()(
  persist(
    (set, get) => ({
      ...initialUserState,
      setTheme: (theme) => set({ theme }),
      toggleSidebarGroup: (id) => set((s) => ({ sidebarCollapsed: { ...s.sidebarCollapsed, [id]: !s.sidebarCollapsed[id] } })),
      setSectionComplete: (moduleId, sectionId, done) =>
        set((s) => {
          const completed = { ...s.completed };
          const key = `${moduleId}/${sectionId}`;
          if (done) completed[key] = Date.now();
          else delete completed[key];
          return { completed };
        }),
      setModuleComplete: (moduleId, sectionIds, done) =>
        set((s) => {
          const completed = { ...s.completed };
          for (const id of sectionIds) {
            const key = `${moduleId}/${id}`;
            if (done) completed[key] = completed[key] ?? Date.now();
            else delete completed[key];
          }
          return { completed };
        }),
      toggleBookmark: (b) =>
        set((s) =>
          s.bookmarks.some((x) => x.id === b.id)
            ? { bookmarks: s.bookmarks.filter((x) => x.id !== b.id) }
            : { bookmarks: [{ ...b, createdAt: Date.now() }, ...s.bookmarks] },
        ),
      isBookmarked: (id) => get().bookmarks.some((b) => b.id === id),
      setNote: (key, text) =>
        set((s) => {
          const notes = { ...s.notes };
          if (text.trim()) notes[key] = { text, updatedAt: Date.now() };
          else delete notes[key];
          return { notes };
        }),
      visitModule: (moduleId) =>
        set((s) => ({ recent: [{ moduleId, at: Date.now() }, ...s.recent.filter((r) => r.moduleId !== moduleId)].slice(0, 12) })),
      recordQuizAnswer: (questionId, correct) =>
        set((s) => ({ quizAnswers: { ...s.quizAnswers, [questionId]: { correct, at: Date.now() } } })),
      recordQuizAttempt: (a) => set((s) => ({ quizAttempts: [{ ...a, at: Date.now() }, ...s.quizAttempts].slice(0, 200) })),
      reviewFlashcard: (cardId, remembered) =>
        set((s) => {
          const prev = s.flashcards[cardId] ?? { box: 0, due: 0, reviews: 0, lapses: 0 };
          const box = remembered ? Math.min(prev.box + 1, LEITNER_DAYS.length - 1) : 0;
          const next: FlashcardState = {
            box,
            due: Date.now() + (remembered ? LEITNER_DAYS[box] * DAY : 0),
            reviews: prev.reviews + 1,
            lapses: prev.lapses + (remembered ? 0 : 1),
          };
          return { flashcards: { ...s.flashcards, [cardId]: next } };
        }),
      setExerciseDone: (id, done) =>
        set((s) => {
          const exercisesDone = { ...s.exercisesDone };
          if (done) exercisesDone[id] = Date.now();
          else delete exercisesDone[id];
          return { exercisesDone };
        }),
      addCalcHistory: (r) => set((s) => ({ calcHistory: [{ ...r, id: uid(), at: Date.now() }, ...s.calcHistory].slice(0, 100) })),
      clearCalcHistory: () => set({ calcHistory: [] }),
      saveCalc: (r) => set((s) => ({ savedCalcs: [{ ...r, id: uid(), at: Date.now() }, ...s.savedCalcs] })),
      deleteSavedCalc: (id) => set((s) => ({ savedCalcs: s.savedCalcs.filter((c) => c.id !== id) })),
      importState: (data, mode) => {
        const incoming = parseBackup(data);
        if (mode === 'replace') {
          set({ ...initialUserState, ...incoming });
          return;
        }
        const s = get();
        set({
          completed: { ...s.completed, ...incoming.completed },
          bookmarks: dedupe([...(incoming.bookmarks ?? []), ...s.bookmarks], (b) => b.id),
          notes: mergeNotes(s.notes, incoming.notes ?? {}),
          recent: dedupe([...(incoming.recent ?? []), ...s.recent].sort((a, b) => b.at - a.at), (r) => r.moduleId).slice(0, 12),
          quizAttempts: [...(incoming.quizAttempts ?? []), ...s.quizAttempts].sort((a, b) => b.at - a.at).slice(0, 200),
          quizAnswers: { ...s.quizAnswers, ...incoming.quizAnswers },
          flashcards: { ...s.flashcards, ...incoming.flashcards },
          exercisesDone: { ...s.exercisesDone, ...incoming.exercisesDone },
          calcHistory: dedupe([...(incoming.calcHistory ?? []), ...s.calcHistory], (c) => c.id).sort((a, b) => b.at - a.at).slice(0, 100),
          savedCalcs: dedupe([...(incoming.savedCalcs ?? []), ...s.savedCalcs], (c) => c.id),
        });
      },
      resetAll: () => set({ ...initialUserState }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pickState(s),
    },
  ),
);

function dedupe<T>(arr: T[], key: (t: T) => string): T[] {
  const seen = new Set<string>();
  return arr.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)));
}

function mergeNotes(a: Record<string, Note>, b: Record<string, Note>) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || out[k].updatedAt < v.updatedAt) out[k] = v;
  return out;
}

export function pickState(s: UserState): UserState {
  const out = {} as Record<string, unknown>;
  for (const k of Object.keys(initialUserState)) out[k] = (s as unknown as Record<string, unknown>)[k];
  return out as unknown as UserState;
}

export interface BackupFile {
  format: typeof EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  data: UserState;
}

export function createBackup(s: UserState): BackupFile {
  return { format: EXPORT_FORMAT, version: EXPORT_VERSION, exportedAt: new Date().toISOString(), data: pickState(s) };
}

/** Validate a parsed backup file and return only known keys with correct shapes. */
export function parseBackup(raw: unknown): Partial<UserState> {
  if (!raw || typeof raw !== 'object') throw new Error('Backup is not a JSON object.');
  const file = raw as Partial<BackupFile>;
  if (file.format !== EXPORT_FORMAT) throw new Error('Not a VisionLab backup file (missing format marker).');
  if (typeof file.version !== 'number' || file.version > EXPORT_VERSION) throw new Error(`Unsupported backup version: ${file.version}`);
  const d = file.data as Record<string, unknown> | undefined;
  if (!d || typeof d !== 'object') throw new Error('Backup has no data section.');
  const out: Partial<UserState> = {};
  const isObj = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v);
  for (const k of Object.keys(initialUserState) as (keyof UserState)[]) {
    const v = d[k];
    if (v === undefined) continue;
    const expected = initialUserState[k];
    if (Array.isArray(expected) ? Array.isArray(v) : typeof expected === 'string' ? typeof v === 'string' : isObj(v)) {
      (out as Record<string, unknown>)[k] = v;
    }
  }
  return out;
}
