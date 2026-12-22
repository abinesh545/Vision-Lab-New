import type { FormulaVariable } from '../types';

/** Compact variable constructor: v('f', 'Focal length', 'mm'). */
export const v = (symbol: string, description: string, unit: string, latex?: string): FormulaVariable => (latex ? { symbol, description, unit, latex } : { symbol, description, unit });
