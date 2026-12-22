import type { Reference } from '@/content/types';

export interface FormulaVariable {
  symbol: string;
  latex?: string;
  description: string;
  unit: string;
}

export interface FormulaDef {
  id: string;
  category: string;
  name: string;
  latex: string;
  variables: FormulaVariable[];
  assumptions: string[];
  /** Markdown with math. */
  workedExample: string;
  useCase: string;
  commonMistakes: string[];
  calcId?: string;
  moduleId?: string;
  references?: Reference[];
}

export interface GlossaryTerm {
  term: string;
  /** Alternative spellings / acronyms used for search. */
  aliases?: string[];
  definition: string;
  moduleId?: string;
  category?: string;
}

export interface TroubleshootingEntry {
  id: string;
  title: string;
  category: string;
  symptoms: string[];
  likelyCauses: string[];
  diagnosticSteps: string[];
  dataToCollect: string[];
  expectedObservations: string[];
  solutions: string[];
  relatedModules?: string[];
  relatedCalculators?: string[];
}

export type GraphLayer =
  | 'physical'
  | 'electrical'
  | 'digital'
  | 'hardware'
  | 'firmware'
  | 'protocol'
  | 'driver'
  | 'sdk'
  | 'application';

export interface GraphNode {
  id: string;
  label: string;
  layer: GraphLayer;
  description: string;
  input: string;
  output: string;
  moduleId: string;
  /** Optional H2 section slug inside the module. */
  section?: string;
  failureModes?: string[];
}
