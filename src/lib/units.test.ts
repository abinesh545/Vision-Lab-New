import { describe, expect, it } from 'vitest';
import { formatBytes, formatBitRate, sig, MiB, GiB } from './units';

describe('units', () => {
  it('decimal vs binary bytes', () => {
    expect(formatBytes(1e6)).toBe('1 MB');
    expect(formatBytes(MiB, 'binary')).toBe('1 MiB');
    expect(formatBytes(1e9, 'binary')).toBe('953.7 MiB');
    expect(formatBytes(GiB, 'decimal')).toBe('1.074 GB');
  });
  it('bit rates', () => {
    expect(formatBitRate(5e9)).toBe('5 Gbit/s');
    expect(formatBitRate(400e6)).toBe('400 Mbit/s');
  });
  it('sig handles edge cases', () => {
    expect(sig(0)).toBe('0');
    expect(sig(Infinity)).toBe('∞');
    expect(sig(1 / 3, 3)).toBe('0.333');
  });
});
