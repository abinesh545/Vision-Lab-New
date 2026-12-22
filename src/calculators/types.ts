import type { Reference } from '@/content/types';

export type CalcValue = number | string | boolean;
export type CalcValues = Record<string, CalcValue>;

export interface CalcInput {
  key: string;
  label: string;
  /** Display unit, e.g. 'mm', 'px', 'fps', 'MB'. */
  unit?: string;
  type?: 'number' | 'select' | 'boolean';
  default: CalcValue;
  min?: number;
  max?: number;
  /** Set true when min is exclusive (value must be > min). Typical for divisors. */
  exclusiveMin?: boolean;
  step?: number;
  integer?: boolean;
  options?: { value: string; label: string }[];
  help?: string;
  /** Only show this input in these modes (reverse calculations). */
  modes?: string[];
}

export interface CalcStep {
  label: string;
  /** KaTeX expression with numbers substituted. */
  latex?: string;
  /** Plain text result of this step. */
  value?: string;
}

export type ResultKind = 'theoretical' | 'practical' | 'info';

export interface CalcResult {
  label: string;
  value: number | string;
  unit?: string;
  kind?: ResultKind;
  /** Significant digits for numbers (default 6). */
  precision?: number;
  highlight?: boolean;
}

export interface CalcOutput {
  results: CalcResult[];
  steps: CalcStep[];
  warnings?: string[];
}

export interface CalcMode {
  id: string;
  label: string;
  description?: string;
}

export interface CalcPreset {
  name: string;
  description?: string;
  mode?: string;
  values: CalcValues;
}

export interface CalcVariable {
  symbol: string;
  /** KaTeX for the symbol (defaults to symbol). */
  latex?: string;
  description: string;
  unit: string;
}

export interface CalculatorDef {
  /** Stable kebab-case id, used in URLs: /calculators/<id>. */
  id: string;
  /** 1–30 ordering in the lab. */
  number: number;
  title: string;
  category: string;
  description: string;
  /** Primary formula in KaTeX. Additional formulas per mode allowed. */
  formula: string;
  modeFormulas?: Record<string, string>;
  variables: CalcVariable[];
  assumptions: string[];
  /** Theoretical vs practical distinction explained in prose. */
  practicalNotes?: string[];
  inputs: CalcInput[];
  modes?: CalcMode[];
  presets: CalcPreset[];
  /**
   * Pure function. Receives validated values (numbers already parsed).
   * Throw CalcValidationError for semantic errors (e.g. readout > interval).
   */
  compute: (values: CalcValues, mode: string) => CalcOutput;
  relatedModules?: string[];
  references?: Reference[];
}

export class CalcValidationError extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.name = 'CalcValidationError';
    this.field = field;
  }
}
