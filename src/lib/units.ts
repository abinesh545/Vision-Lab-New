/**
 * Unit constants and formatting. Decimal (SI) prefixes are powers of 1000,
 * binary (IEC) prefixes are powers of 1024. VisionLab uses "KB/MB/GB/TB" for
 * decimal and "KiB/MiB/GiB/TiB" for binary everywhere, and lowercase "b"/"bit" for bits.
 */

export const KB = 1e3;
export const MB = 1e6;
export const GB = 1e9;
export const TB = 1e12;
export const KiB = 1024;
export const MiB = 1024 ** 2;
export const GiB = 1024 ** 3;
export const TiB = 1024 ** 4;

export type UnitSystem = 'decimal' | 'binary';

const DEC_BYTES = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
const BIN_BYTES = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];
const BITS = ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s'];

/** Round to `digits` significant digits and strip trailing zeros. */
export function sig(n: number, digits = 6): string {
  if (!Number.isFinite(n)) return n > 0 ? '∞' : n < 0 ? '−∞' : 'NaN';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-6) return n.toExponential(Math.max(0, digits - 1)).replace(/\.?0+e/, 'e');
  return Number(n.toPrecision(digits)).toString();
}

/** Group thousands with thin spaces for readability: 2 073 600. */
export function grouped(n: number, digits = 6): string {
  const s = sig(n, digits);
  if (/e/.test(s)) return s;
  const [int, frac] = s.split('.');
  const g = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return frac ? `${g}.${frac}` : g;
}

export function formatBytes(bytes: number, system: UnitSystem = 'decimal', digits = 4): string {
  if (!Number.isFinite(bytes)) return sig(bytes);
  const base = system === 'decimal' ? 1000 : 1024;
  const names = system === 'decimal' ? DEC_BYTES : BIN_BYTES;
  let i = 0;
  let v = Math.abs(bytes);
  while (v >= base && i < names.length - 1) {
    v /= base;
    i++;
  }
  return `${sig(Math.sign(bytes) * v, digits)} ${names[i]}`;
}

export function formatBitRate(bitsPerSecond: number, digits = 4): string {
  if (!Number.isFinite(bitsPerSecond)) return sig(bitsPerSecond);
  let i = 0;
  let v = Math.abs(bitsPerSecond);
  while (v >= 1000 && i < BITS.length - 1) {
    v /= 1000;
    i++;
  }
  return `${sig(Math.sign(bitsPerSecond) * v, digits)} ${BITS[i]}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '∞';
  if (seconds < 1e-3) return `${sig(seconds * 1e6, 4)} µs`;
  if (seconds < 1) return `${sig(seconds * 1e3, 4)} ms`;
  if (seconds < 120) return `${sig(seconds, 4)} s`;
  if (seconds < 7200) return `${sig(seconds / 60, 4)} min`;
  if (seconds < 172800) return `${sig(seconds / 3600, 4)} h`;
  return `${sig(seconds / 86400, 4)} days`;
}

export const bitsToBytes = (bits: number) => bits / 8;
export const bytesToBits = (bytes: number) => bytes * 8;
