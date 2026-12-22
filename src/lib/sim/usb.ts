/**
 * USB 2.0 low-level line coding: LSB-first serialisation, bit stuffing,
 * NRZI (0 = transition, 1 = no transition), J/K line states and CRC16.
 * Line states use full/high-speed polarity: J = D+ high / D− low, K = opposite.
 */

export type LineState = 'J' | 'K';

/** SYNC field bits as transmitted (byte 0x80 LSB-first): NRZI → KJKJKJKK from idle J. */
export const SYNC_BITS = [0, 0, 0, 0, 0, 0, 0, 1];

/** Serialise bytes LSB-first, as USB sends them. */
export function bytesToBitsLsbFirst(bytes: number[]): number[] {
  const out: number[] = [];
  for (const b of bytes) for (let i = 0; i < 8; i++) out.push((b >> i) & 1);
  return out;
}

/** Pack LSB-first bits into bytes; returns trailing bits that do not fill a byte. */
export function bitsToBytesLsbFirst(bits: number[]): { bytes: number[]; leftover: number } {
  const bytes: number[] = [];
  const n = Math.floor(bits.length / 8);
  for (let i = 0; i < n; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b |= (bits[i * 8 + j] & 1) << j;
    bytes.push(b);
  }
  return { bytes, leftover: bits.length - n * 8 };
}

/** Insert a 0 after every run of six consecutive 1s (always, even at the end). */
export function bitStuff(bits: number[]): { bits: number[]; stuffed: number[] } {
  const out: number[] = [];
  const stuffed: number[] = [];
  let ones = 0;
  for (const b of bits) {
    out.push(b);
    ones = b ? ones + 1 : 0;
    if (ones === 6) {
      stuffed.push(out.length);
      out.push(0);
      ones = 0;
    }
  }
  return { bits: out, stuffed };
}

/**
 * Remove stuff bits. A 1 where a stuff bit is expected (seven 1s in a row) is a
 * bit-stuffing violation — USB treats it as an error (or as EOP/abort).
 */
export function bitUnstuff(bits: number[]): { bits: number[]; removed: number[]; violations: number[] } {
  const out: number[] = [];
  const removed: number[] = [];
  const violations: number[] = [];
  let ones = 0;
  for (let i = 0; i < bits.length; i++) {
    const b = bits[i];
    if (ones === 6) {
      if (b === 0) removed.push(i);
      else violations.push(i);
      ones = 0;
      continue;
    }
    out.push(b);
    ones = b ? ones + 1 : 0;
  }
  return { bits: out, removed, violations };
}

/** NRZI encode from the given idle state: 0 toggles the line, 1 keeps it. */
export function nrziEncode(bits: number[], idle: LineState = 'J'): LineState[] {
  const out: LineState[] = [];
  let s = idle;
  for (const b of bits) {
    if (b === 0) s = s === 'J' ? 'K' : 'J';
    out.push(s);
  }
  return out;
}

export function nrziDecode(levels: LineState[], idle: LineState = 'J'): number[] {
  const out: number[] = [];
  let prev = idle;
  for (const l of levels) {
    out.push(l === prev ? 1 : 0);
    prev = l;
  }
  return out;
}

/** CRC-16/USB (poly x¹⁶+x¹⁵+x²+1, reflected, init 0xFFFF, output inverted). */
export function crc16Usb(bytes: number[]): number {
  let crc = 0xffff;
  for (const b of bytes) {
    crc ^= b & 0xff;
    for (let i = 0; i < 8; i++) crc = crc & 1 ? (crc >>> 1) ^ 0xa001 : crc >>> 1;
  }
  return ~crc & 0xffff;
}

/** Parse "DE AD be ef" / "0xDEAD" style hex; returns null on malformed input. */
export function parseHex(text: string): number[] | null {
  const clean = text.replace(/0x/gi, '').replace(/[\s,;:]/g, '');
  if (clean.length === 0) return [];
  if (!/^[0-9a-f]+$/i.test(clean) || clean.length % 2) return null;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i += 2) out.push(parseInt(clean.slice(i, i + 2), 16));
  return out;
}

export const textToBytes = (text: string) => Array.from(new TextEncoder().encode(text));

export interface UsbTxOptions {
  sync: boolean;
  crc: boolean;
  stuffing: boolean;
}

export interface UsbTx {
  payload: number[];
  /** Bytes on the wire after SYNC (payload + optional CRC16, low byte first). */
  frameBytes: number[];
  /** Unstuffed bit stream incl. SYNC. */
  rawBits: number[];
  /** Bit stream after stuffing. */
  lineBits: number[];
  /** Indices in lineBits that are stuff bits. */
  stuffed: number[];
  levels: LineState[];
}

export function usbTransmit(payload: number[], o: UsbTxOptions): UsbTx {
  const frameBytes = [...payload];
  if (o.crc) {
    const c = crc16Usb(payload);
    frameBytes.push(c & 0xff, c >> 8);
  }
  const rawBits = [...(o.sync ? SYNC_BITS : []), ...bytesToBitsLsbFirst(frameBytes)];
  const st = o.stuffing ? bitStuff(rawBits) : { bits: rawBits, stuffed: [] };
  return { payload, frameBytes, rawBits, lineBits: st.bits, stuffed: st.stuffed, levels: nrziEncode(st.bits) };
}

export interface UsbRx {
  nrziBits: number[];
  unstuffed: number[];
  removed: number[];
  violations: number[];
  syncOk: boolean;
  bytes: number[];
  leftover: number;
  payload: number[];
  crcOk: boolean | null;
}

/** Receive path: NRZI decode → unstuff → check/strip SYNC → bytes → CRC check. */
export function usbReceive(levels: LineState[], o: UsbTxOptions): UsbRx {
  const nrziBits = nrziDecode(levels);
  const un = o.stuffing ? bitUnstuff(nrziBits) : { bits: nrziBits, removed: [], violations: [] };
  let body = un.bits;
  let syncOk = true;
  if (o.sync) {
    syncOk = SYNC_BITS.every((b, i) => body[i] === b);
    body = body.slice(SYNC_BITS.length);
  }
  const { bytes, leftover } = bitsToBytesLsbFirst(body);
  let payload = bytes;
  let crcOk: boolean | null = null;
  if (o.crc) {
    if (bytes.length < 2) crcOk = false;
    else {
      payload = bytes.slice(0, -2);
      const c = crc16Usb(payload);
      crcOk = bytes.at(-2) === (c & 0xff) && bytes.at(-1) === c >> 8;
    }
  }
  return { nrziBits, unstuffed: un.bits, removed: un.removed, violations: un.violations, syncOk, bytes, leftover, payload, crcOk };
}
