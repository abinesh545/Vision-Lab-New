import { describe, expect, it } from 'vitest';
import { encodeSamples } from '../pixelFormats';
import { bitOwnership, decodeFrame, encodeFrame, formatHex, layoutFor, parseHex, widthError } from './raw';

describe('RAW frame layout', () => {
  it('parses and formats hex', () => {
    expect(Array.from(parseHex('0A ff 0x12,7f').bytes)).toEqual([10, 255, 18, 127]);
    expect(parseHex('zz').error).toMatch(/Invalid/);
    expect(formatHex(Uint8Array.from([1, 171]))).toBe('01 AB');
  });
  it('stride alignment pads each row', () => {
    const l = layoutFor('Mono8', 3, 2, { alignment: 4 });
    expect(l.stride).toBe(4);
    const { bytes } = encodeFrame([1, 2, 3, 4, 5, 6], 'Mono8', 3, 2, 4);
    expect(Array.from(bytes)).toEqual([1, 2, 3, 0, 4, 5, 6, 0]);
    expect(decodeFrame(bytes, 'Mono8', 3, 2, 4).samples).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('non byte-aligned PFNC rows form a continuous bit stream at alignment 1', () => {
    const vals = [1, 1023, 512, 3, 7, 9];
    const { bytes, layout } = encodeFrame(vals, 'Mono10p', 3, 2, 1);
    expect(layout.continuous).toBe(true);
    expect(Array.from(bytes)).toEqual(Array.from(encodeSamples('Mono10p', vals)));
    expect(decodeFrame(bytes, 'Mono10p', 3, 2).samples).toEqual(vals);
  });
  it('same bytes decode differently under different 12-bit packings', () => {
    const bytes = encodeSamples('Mono12p', [0xabc, 0x123]);
    expect(decodeFrame(bytes, 'Mono12p', 2, 1).samples).toEqual([0xabc, 0x123]);
    expect(decodeFrame(bytes, 'RAW12 (MIPI)', 2, 1).samples).not.toEqual([0xabc, 0x123]);
    expect(decodeFrame(bytes, 'Mono12Packed', 2, 1).samples).not.toEqual([0xabc, 0x123]);
  });
  it('reports a too-short buffer and bad widths', () => {
    expect(decodeFrame(new Uint8Array(3), 'Mono16', 2, 1).errors[0]).toMatch(/too short/);
    expect(widthError('RAW10 (MIPI)', 3)).toMatch(/multiple of 4/);
    expect(decodeFrame(new Uint8Array(10), 'Mono8', 2, 2, 1).errors[0]).toMatch(/Stride/);
  });
  it('RGB / BGR interleave', () => {
    expect(decodeFrame(Uint8Array.from([1, 2, 3]), 'BGR8', 1, 1).samples).toEqual([1, 2, 3]);
    expect(decodeFrame(Uint8Array.from([1, 0, 2, 0, 3, 1]), 'RGB16', 1, 1).samples).toEqual([1, 2, 259]);
  });
});

describe('bit ownership map', () => {
  it('MIPI RAW10: byte 4 holds the 2 LSBs of each pixel', () => {
    const map = bitOwnership('RAW10 (MIPI)', 4, 1);
    expect(map).toHaveLength(5);
    expect(map[0].map((o) => o.b)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(map[4].map((o) => `${o.s}:${o.b}`)).toEqual(['0:0', '0:1', '1:0', '1:1', '2:0', '2:1', '3:0', '3:1']);
  });
  it('Mono12 in a 16-bit container: high nibble is unused but belongs to the pixel', () => {
    const map = bitOwnership('Mono12', 1, 1);
    expect(map[1].slice(4).every((o) => o.s === 0 && o.b === -1)).toBe(true);
  });
  it('padding bytes have no owner', () => {
    const map = bitOwnership('Mono8', 3, 1, 4);
    expect(map[3].every((o) => o.s === -1)).toBe(true);
  });
  it('GigE Mono12Packed: byte 1 low nibble = pixel 0 LSBs', () => {
    const map = bitOwnership('Mono12Packed', 2, 1);
    expect(map[1].slice(0, 4).map((o) => `${o.s}:${o.b}`)).toEqual(['0:0', '0:1', '0:2', '0:3']);
    expect(map[2].map((o) => o.s)).toEqual(new Array(8).fill(1));
  });
});
