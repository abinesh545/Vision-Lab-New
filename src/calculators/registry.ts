import type { CalculatorDef } from './types';

/** Every file in ./defs/*.ts default-exports one CalculatorDef. */
const defs = import.meta.glob<{ default: CalculatorDef }>('./defs/*.ts', { eager: true });

export const CALCULATORS: CalculatorDef[] = Object.values(defs)
  .map((m) => m.default)
  .sort((a, b) => a.number - b.number);

export const getCalculator = (id: string) => CALCULATORS.find((c) => c.id === id);

export const CALC_CATEGORIES = Array.from(new Set(CALCULATORS.map((c) => c.category)));
