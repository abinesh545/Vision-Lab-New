/**
 * Shared content contracts. Every module, calculator, simulation and data file
 * in VisionLab conforms to these types.
 */

export type Difficulty = 'foundation' | 'intermediate' | 'advanced';

/**
 * Epistemic status of a statement. Used by callouts and spec tables so the
 * reader can always distinguish datasheet facts from models and estimates.
 */
export type Verification =
  | 'verified-spec'
  | 'principle'
  | 'simplified-model'
  | 'calculated'
  | 'assumption'
  | 'estimate'
  | 'measured';

export interface Reference {
  title: string;
  url?: string;
  /** Publisher / standards body, e.g. "EMVA", "USB-IF", "OpenCV". */
  source?: string;
  note?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  /** Index into options. */
  answer: number;
  explanation: string;
  difficulty: Difficulty;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface Exercise {
  id: string;
  title: string;
  difficulty: Difficulty;
  /** Markdown (math allowed). */
  prompt: string;
  hints?: string[];
  /** Markdown (math allowed). */
  solution: string;
}

export interface KeyFormula {
  label: string;
  /** KaTeX source, without delimiters. */
  latex: string;
  /** Calculator id from src/calculators/defs. */
  calcId?: string;
}

export type DomainId =
  | 'light'
  | 'optics'
  | 'sensor'
  | 'data'
  | 'interfaces'
  | '3d'
  | 'software'
  | 'cases';

export interface ModuleMeta {
  /** 'm01' … 'm25' */
  id: string;
  number: number;
  slug: string;
  title: string;
  /** One- or two-sentence summary shown in cards and search. */
  summary: string;
  domain: DomainId;
  difficulty: Difficulty;
  estimatedMinutes: number;
  /** Module ids. */
  prerequisites: string[];
  /** Module ids. */
  related: string[];
  keyFormulas: KeyFormula[];
  /** Calculator ids. */
  calculators: string[];
  /** Simulation ids. */
  simulations: string[];
  quiz: QuizQuestion[];
  flashcards: Flashcard[];
  exercises: Exercise[];
  references: Reference[];
  tags: string[];
}

export interface ModuleDef extends ModuleMeta {
  /** Markdown body. H2 (##) headings are chapters and drive TOC + progress. */
  markdown: string;
}

export interface Section {
  /** Stable slug of the H2 heading. */
  id: string;
  title: string;
  level: 2 | 3;
}
