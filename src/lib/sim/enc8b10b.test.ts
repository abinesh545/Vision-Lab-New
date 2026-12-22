import { describe, expect, it } from 'vitest';
import { decodeStream, decodeSymbol, encodeStream, encodeSymbol, K_CODES, maxRunLength, splitCode, type Rd } from './enc8b10b';

const enc = (byte: number, rd: Rd, k = false) => splitCode(encodeSymbol(byte, rd, k).code);

describe('8b/10b known codes', () => {
  it('K28.5 comma', () => {
    expect(enc(0xbc, -1, true)).toBe('001111 1010');
    expect(enc(0xbc, 1, true)).toBe('110000 0101');
    expect(encodeSymbol(0xbc, -1, true).rdOut).toBe(1);
    expect(encodeSymbol(0xbc, 1, true).rdOut).toBe(-1);
  });
  it('D21.5 is identical at both RD and balanced', () => {
    expect(enc(0xb5, -1)).toBe('101010 1010');
    expect(enc(0xb5, 1)).toBe('101010 1010');
    expect(encodeSymbol(0xb5, -1).rdOut).toBe(-1);
  });
  it('D0.0', () => {
    expect(enc(0x00, -1)).toBe('100111 0100');
    expect(enc(0x00, 1)).toBe('011000 1011');
  });
  it('D23.7 and K23.7 differ only in the 4b sub-block', () => {
    expect(enc(0xf7, -1)).toBe('111010 0001');
    expect(enc(0xf7, 1)).toBe('000101 1110');
    expect(enc(0xf7, -1, true)).toBe('111010 1000');
    expect(enc(0xf7, 1, true)).toBe('000101 0111');
  });
  it('D.x.A7 alternate for x = 17, 18, 20 at RD− and x = 11, 13, 14 at RD+', () => {
    expect(enc(0xf1, -1)).toBe('100011 0111'); // D17.7 RD−
    expect(enc(0xf2, -1)).toBe('010011 0111'); // D18.7
    expect(enc(0xf4, -1)).toBe('001011 0111'); // D20.7
    expect(enc(0xf1, 1)).toBe('100011 0001'); // D17.7 RD+ uses P7
    expect(enc(0xeb, 1)).toBe('110100 1000'); // D11.7 RD+
    expect(enc(0xed, 1)).toBe('101100 1000'); // D13.7
    expect(enc(0xee, 1)).toBe('011100 1000'); // D14.7
    expect(enc(0xeb, -1)).toBe('110100 1110'); // D11.7 RD− uses P7
  });
  it('other control characters', () => {
    expect(enc(K_CODES['K28.0'], -1, true)).toBe('001111 0100');
    expect(enc(K_CODES['K28.7'], -1, true)).toBe('001111 1000');
    expect(enc(K_CODES['K27.7'], -1, true)).toBe('110110 1000');
    expect(enc(K_CODES['K29.7'], -1, true)).toBe('101110 1000');
    expect(enc(K_CODES['K30.7'], -1, true)).toBe('011110 1000');
    expect(enc(K_CODES['K28.1'], -1, true)).toBe('001111 1001');
  });
  it('D.x.3 and D.07 balanced blocks still follow RD', () => {
    expect(enc(0x63, -1)).toBe('110001 1100'); // D3.3
    expect(enc(0x63, 1)).toBe('110001 0011');
    expect(enc(0x07, -1)).toBe('111000 1011'); // D7.0
    expect(enc(0x07, 1)).toBe('000111 0100');
  });
  it('rejects invalid K characters', () => {
    expect(() => encodeSymbol(0x00, -1, true)).toThrow();
  });
});

describe('8b/10b properties', () => {
  it('all 256 data bytes round-trip from both RD states; disparity ∈ {−2,0,+2}', () => {
    for (const rd of [-1, 1] as Rd[]) {
      for (let b = 0; b < 256; b++) {
        const e = encodeSymbol(b, rd);
        expect([-2, 0, 2]).toContain(e.disparity);
        if (e.disparity !== 0) expect(Math.sign(e.disparity)).toBe(-rd);
        const d = decodeSymbol(e.code, rd);
        expect(d.error).toBeNull();
        expect(d.byte).toBe(b);
        expect(d.k).toBe(false);
        expect(d.rdOut).toBe(e.rdOut);
      }
    }
  });
  it('all 12 K characters round-trip', () => {
    for (const rd of [-1, 1] as Rd[])
      for (const b of Object.values(K_CODES)) {
        const d = decodeSymbol(encodeSymbol(b, rd, true).code, rd);
        expect(d).toMatchObject({ byte: b, k: true, error: null });
      }
  });
  it('run length ≤ 5 across every pair of consecutive symbols', () => {
    const syms = [...Array.from({ length: 256 }, (_, b) => ({ byte: b, k: false })), ...Object.values(K_CODES).map((b) => ({ byte: b, k: true }))];
    for (const rd of [-1, 1] as Rd[])
      for (const a of syms) {
        const ea = encodeSymbol(a.byte, rd, a.k);
        for (const b of syms) {
          const eb = encodeSymbol(b.byte, ea.rdOut, b.k);
          expect(maxRunLength(ea.code + eb.code)).toBeLessThanOrEqual(5);
        }
      }
  });
  it('stream encode/decode and running-disparity bound', () => {
    const input = [{ byte: 0xbc, k: true }, ...Array.from({ length: 300 }, (_, i) => ({ byte: (i * 37) & 0xff }))];
    const e = encodeStream(input);
    const bits = e.map((s) => s.code).join('');
    let run = -1; // digital sum starts at the initial RD (−1); 8b/10b keeps it within ±3 (DSV = 6)
    for (const c of bits) {
      run += c === '1' ? 1 : -1;
      expect(Math.abs(run)).toBeLessThanOrEqual(3);
    }
    const d = decodeStream(e.map((s) => s.code));
    expect(d.every((s) => s.error === null)).toBe(true);
    expect(d.map((s) => s.byte)).toEqual(input.map((s) => s.byte));
  });
  it('detects invalid codes and disparity errors', () => {
    expect(decodeSymbol('0000000000', -1).error).toBe('invalid-code');
    expect(decodeSymbol('1111100000', -1).error).toBe('invalid-code');
    // D0.0 RD+ form received while RD is −
    expect(decodeSymbol('0110001011', -1).error).toBe('disparity');
    // single bit flip in a stream is caught (invalid or disparity) for this example
    const e = encodeStream([{ byte: 0x00 }, { byte: 0x00 }, { byte: 0x00 }]).map((s) => s.code);
    e[0] = (e[0][0] === '1' ? '0' : '1') + e[0].slice(1);
    expect(decodeStream(e).some((s) => s.error !== null)).toBe(true);
  });
  it('empty input', () => {
    expect(encodeStream([])).toEqual([]);
    expect(decodeStream([])).toEqual([]);
  });
});
