import { isValidK, K_CODES, type InputSymbol } from '@/lib/sim/enc8b10b';

/**
 * Parse "K28.5 00 FF D21.5 K23.7" into symbols. Tokens: two hex digits,
 * Dx.y (data), Kx.y (control; must be one of the 12 legal K characters).
 */
export function parseSymbols(text: string): { symbols: InputSymbol[]; error: string | null } {
  const symbols: InputSymbol[] = [];
  for (const tok of text.trim().split(/[\s,]+/).filter(Boolean)) {
    const m = /^([DK])(\d{1,2})\.(\d)$/i.exec(tok);
    if (m) {
      const x = Number(m[2]);
      const y = Number(m[3]);
      if (x > 31 || y > 7) return { symbols, error: `“${tok}”: x must be 0…31 and y 0…7` };
      const byte = (y << 5) | x;
      const k = m[1].toUpperCase() === 'K';
      if (k && !isValidK(byte)) return { symbols, error: `“${tok}” is not a valid control character (valid: ${Object.keys(K_CODES).join(', ')})` };
      symbols.push({ byte, k });
      continue;
    }
    const h = /^(?:0x)?([0-9a-f]{1,2})$/i.exec(tok);
    if (h) {
      symbols.push({ byte: parseInt(h[1], 16), k: false });
      continue;
    }
    return { symbols, error: `Cannot parse “${tok}” — use hex bytes (3C), Dx.y or Kx.y` };
  }
  return { symbols, error: null };
}
