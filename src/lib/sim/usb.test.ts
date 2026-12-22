import { describe, expect, it } from 'vitest';
import { bitStuff, bitUnstuff, bytesToBitsLsbFirst, bitsToBytesLsbFirst, crc16Usb, nrziDecode, nrziEncode, parseHex, SYNC_BITS, textToBytes, usbReceive, usbTransmit } from './usb';
import { recoverClock } from './cdr';
import { decode128b132b, encode128b132b, lfsrBits, LFSR_SEED, scrambleBytes } from './scrambler';
import { mulberry32 } from './common';

const opts = { sync: true, crc: true, stuffing: true };

describe('serialisation and NRZI', () => {
  it('sends bytes LSB first', () => {
    expect(bytesToBitsLsbFirst([0x01])).toEqual([1, 0, 0, 0, 0, 0, 0, 0]);
    expect(bytesToBitsLsbFirst([0x80])).toEqual(SYNC_BITS);
    expect(bitsToBytesLsbFirst(bytesToBitsLsbFirst([0xa5, 0x3c])).bytes).toEqual([0xa5, 0x3c]);
  });
  it('SYNC encodes as KJKJKJKK from idle J', () => {
    expect(nrziEncode(SYNC_BITS).join('')).toBe('KJKJKJKK');
  });
  it('NRZI: 0 toggles, 1 holds, and decodes back', () => {
    const bits = [0, 1, 1, 0, 0, 1, 0];
    const l = nrziEncode(bits);
    expect(l.join('')).toBe('KKKJKKJ');
    expect(nrziDecode(l)).toEqual(bits);
    expect(nrziEncode([])).toEqual([]);
  });
});

describe('bit stuffing', () => {
  it('inserts a 0 after six 1s (0xFF byte)', () => {
    const s = bitStuff(bytesToBitsLsbFirst([0xff]));
    expect(s.bits).toEqual([1, 1, 1, 1, 1, 1, 0, 1, 1]);
    expect(s.stuffed).toEqual([6]);
  });
  it('stuffs even when the next bit is already 0, and at end of stream', () => {
    expect(bitStuff([1, 1, 1, 1, 1, 1, 0]).bits).toEqual([1, 1, 1, 1, 1, 1, 0, 0]);
    expect(bitStuff([1, 1, 1, 1, 1, 1]).bits).toEqual([1, 1, 1, 1, 1, 1, 0]);
  });
  it('round-trips 0xFF runs and random data; no 7 ones on the line', () => {
    const rng = mulberry32(5);
    const cases = [[0xff, 0xff, 0xff, 0xff], [], [0x7e, 0xfc, 0x3f], Array.from({ length: 200 }, () => Math.floor(rng() * 256))];
    for (const bytes of cases) {
      const raw = bytesToBitsLsbFirst(bytes);
      const s = bitStuff(raw);
      expect(s.bits.join('')).not.toMatch(/1111111/);
      const u = bitUnstuff(s.bits);
      expect(u.violations).toEqual([]);
      expect(u.bits).toEqual(raw);
    }
    expect(bitStuff(bytesToBitsLsbFirst([0xff, 0xff, 0xff, 0xff])).stuffed.length).toBe(5);
  });
  it('seven 1s are reported as a stuffing violation', () => {
    expect(bitUnstuff([1, 1, 1, 1, 1, 1, 1, 0]).violations).toEqual([6]);
  });
});

describe('CRC16 and packet round-trip', () => {
  it('CRC-16/USB check value', () => {
    expect(crc16Usb(textToBytes('123456789'))).toBe(0xb4c8);
  });
  it('transmit → receive returns the payload, incl. empty payload', () => {
    for (const p of [[0xff, 0xff, 0x00, 0x12], [], textToBytes('VisionLab')]) {
      const tx = usbTransmit(p, opts);
      expect(tx.levels.slice(0, 8).join('')).toBe('KJKJKJKK');
      const rx = usbReceive(tx.levels, opts);
      expect(rx.syncOk).toBe(true);
      expect(rx.crcOk).toBe(true);
      expect(rx.payload).toEqual(p);
      expect(rx.violations).toEqual([]);
    }
  });
  it('a flipped line level is detected (CRC fail, stuffing violation or sync error)', () => {
    const tx = usbTransmit([0x12, 0x34, 0x56, 0x78], opts);
    for (let i = 8; i < tx.levels.length; i++) {
      const l = [...tx.levels];
      l[i] = l[i] === 'J' ? 'K' : 'J';
      const rx = usbReceive(l, opts);
      expect(rx.crcOk === false || rx.violations.length > 0 || !rx.syncOk || rx.leftover !== 0).toBe(true);
    }
  });
  it('parses hex input', () => {
    expect(parseHex('de AD 0xbe,ef')).toEqual([0xde, 0xad, 0xbe, 0xef]);
    expect(parseHex('')).toEqual([]);
    expect(parseHex('abc')).toBeNull();
    expect(parseHex('zz')).toBeNull();
  });
});

describe('clock recovery', () => {
  const cdr = { os: 8, freqOffset: 0.03, jitterUi: 0.05, gain: 0.5, seed: 3 };
  it('recovers 0xFF data with stuffing despite a 3 % clock offset', () => {
    const tx = usbTransmit(Array(8).fill(0xff), opts);
    const r = recoverClock(tx.levels, 'J', cdr);
    expect(r.recovered).toEqual(tx.levels);
    expect(usbReceive(r.recovered, opts).payload).toEqual(Array(8).fill(0xff));
  });
  it('without stuffing the same data drifts and is corrupted', () => {
    const o = { ...opts, stuffing: false };
    const tx = usbTransmit(Array(8).fill(0xff), o);
    const r = recoverClock(tx.levels, 'J', cdr);
    expect(r.recovered).not.toEqual(tx.levels);
  });
  it('free-running receiver (gain 0) fails where the DPLL succeeds', () => {
    const tx = usbTransmit(textToBytes('clock recovery test'), opts);
    expect(recoverClock(tx.levels, 'J', cdr).recovered).toEqual(tx.levels);
    expect(recoverClock(tx.levels, 'J', { ...cdr, gain: 0 }).recovered).not.toEqual(tx.levels);
  });
  it('empty input', () => {
    expect(recoverClock([], 'J', cdr).recovered).toEqual([]);
  });
});

describe('128b/132b scrambler demo', () => {
  it('LFSR is periodic-free over a short window and non-zero', () => {
    const k = lfsrBits(LFSR_SEED, 64).bits;
    expect(k.some((b) => b === 1)).toBe(true);
    expect(k.some((b) => b === 0)).toBe(true);
  });
  it('scrambling twice with the same state restores data', () => {
    const d = [0, 0, 0, 0, 0xff, 0x55];
    const s = scrambleBytes(d).bytes;
    expect(s).not.toEqual(d);
    expect(scrambleBytes(s).bytes).toEqual(d);
  });
  it('block encode/decode round-trip with padding', () => {
    const data = Array.from({ length: 20 }, (_, i) => i);
    const blocks = encode128b132b(data);
    expect(blocks.length).toBe(2);
    const dec = decode128b132b(blocks);
    expect(dec.flatMap((b) => b.payload).slice(0, 20)).toEqual(data);
    expect(dec[0].type).toBe('data');
    expect(decode128b132b([{ header: '0101', scrambled: blocks[0].scrambled }])[0].type).toBeNull();
  });
});
