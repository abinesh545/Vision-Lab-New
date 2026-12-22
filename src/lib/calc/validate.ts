/**
 * Shared argument guards for the pure calculation libraries in src/lib/calc.
 * Library functions throw plain `Error`s; calculator defs translate semantic
 * problems into `CalcValidationError` with a field name.
 */

export function assertFinite(name: string, v: number): void {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${name} must be a finite number (got ${v})`);
}

/** v > 0 and finite. */
export function assertPositive(name: string, v: number): void {
  assertFinite(name, v);
  if (!(v > 0)) throw new Error(`${name} must be > 0 (got ${v})`);
}

/** v ≥ 0 and finite. */
export function assertNonNegative(name: string, v: number): void {
  assertFinite(name, v);
  if (v < 0) throw new Error(`${name} must be ≥ 0 (got ${v})`);
}

/** Positive integer. */
export function assertPositiveInt(name: string, v: number): void {
  assertPositive(name, v);
  if (!Number.isInteger(v)) throw new Error(`${name} must be a whole number (got ${v})`);
}

/** lo ≤ v ≤ hi. */
export function assertRange(name: string, v: number, lo: number, hi: number): void {
  assertFinite(name, v);
  if (v < lo || v > hi) throw new Error(`${name} must be between ${lo} and ${hi} (got ${v})`);
}

/** Format a number for substitution into KaTeX steps (thin-space grouping, no exponent surprises). */
export function tex(n: number, digits = 6): string {
  if (!Number.isFinite(n)) return n > 0 ? '\\infty' : n < 0 ? '-\\infty' : '\\text{NaN}';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-6) {
    const [m, e] = n.toExponential(Math.max(0, digits - 1)).split('e');
    return `${m.replace(/\.?0+$/, '')} \\times 10^{${Number(e)}}`;
  }
  const s = Number(n.toPrecision(digits)).toString();
  const [int, frac] = s.split('.');
  const g = int.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
  return frac ? `${g}.${frac}` : g;
}
