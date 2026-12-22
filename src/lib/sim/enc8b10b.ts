/**
 * IBM / Widmer–Franaszek 8b/10b line code (as used by USB 3.x Gen 1, PCIe 1/2,
 * SATA, CoaXPress, Camera Link HS M-protocol, GigE PHYs …).
 *
 * Input byte HGF EDCBA is split into x = EDCBA (5b/6b sub-block) and
 * y = HGF (3b/4b sub-block); the symbol is named D.x.y (data) or K.x.y (control).
 * Codes are written in transmission order "abcdei fghj" (bit a is sent first).
 * Running disparity (RD) is −1 or +1; each sub-block chooses the RD− or RD+
 * alternative and flips RD if it is unbalanced.
 */

export type Rd = -1 | 1;

/** 5b/6b table, index x: [RD− code, RD+ code] as "abcdei". */
const T6: [string, string][] = [
  ['100111', '011000'], // D.00
  ['011101', '100010'], // D.01
  ['101101', '010010'], // D.02
  ['110001', '110001'], // D.03
  ['110101', '001010'], // D.04
  ['101001', '101001'], // D.05
  ['011001', '011001'], // D.06
  ['111000', '000111'], // D.07
  ['111001', '000110'], // D.08
  ['100101', '100101'], // D.09
  ['010101', '010101'], // D.10
  ['110100', '110100'], // D.11
  ['001101', '001101'], // D.12
  ['101100', '101100'], // D.13
  ['011100', '011100'], // D.14
  ['010111', '101000'], // D.15
  ['011011', '100100'], // D.16
  ['100011', '100011'], // D.17
  ['010011', '010011'], // D.18
  ['110010', '110010'], // D.19
  ['001011', '001011'], // D.20
  ['101010', '101010'], // D.21
  ['011010', '011010'], // D.22
  ['111010', '000101'], // D.23
  ['110011', '001100'], // D.24
  ['100110', '100110'], // D.25
  ['010110', '010110'], // D.26
  ['110110', '001001'], // D.27
  ['001110', '001110'], // D.28
  ['101110', '010001'], // D.29
  ['011110', '100001'], // D.30
  ['101011', '010100'], // D.31
];
const K28_6: [string, string] = ['001111', '110000'];

/** 3b/4b data table, index y: [RD−, RD+] as "fghj". Index 7 = primary D.x.P7. */
const T4D: [string, string][] = [
  ['1011', '0100'],
  ['1001', '1001'],
  ['0101', '0101'],
  ['1100', '0011'],
  ['1101', '0010'],
  ['1010', '1010'],
  ['0110', '0110'],
  ['1110', '0001'],
];
/** Alternate D.x.A7 (avoids a run of five equal bits e i f g h). */
const A7: [string, string] = ['0111', '1000'];
/** 3b/4b control table (K.x.y). */
const T4K: [string, string][] = [
  ['1011', '0100'],
  ['0110', '1001'],
  ['1010', '0101'],
  ['1100', '0011'],
  ['1101', '0010'],
  ['0101', '1010'],
  ['1001', '0110'],
  ['0111', '1000'],
];

/** Byte values of the 12 valid control characters. */
export const K_CODES: Record<string, number> = {
  'K28.0': 0x1c, 'K28.1': 0x3c, 'K28.2': 0x5c, 'K28.3': 0x7c, 'K28.4': 0x9c, 'K28.5': 0xbc,
  'K28.6': 0xdc, 'K28.7': 0xfc, 'K23.7': 0xf7, 'K27.7': 0xfb, 'K29.7': 0xfd, 'K30.7': 0xfe,
};
const VALID_K = new Set(Object.values(K_CODES));

export const isValidK = (byte: number) => VALID_K.has(byte & 0xff);

export function symbolName(byte: number, k: boolean): string {
  return `${k ? 'K' : 'D'}${byte & 0x1f}.${(byte >> 5) & 7}`;
}

const disparity = (bits: string) => {
  let d = 0;
  for (const c of bits) d += c === '1' ? 1 : -1;
  return d;
};

function nextRd(rd: Rd, block: string): Rd {
  const d = disparity(block);
  return d === 0 ? rd : d > 0 ? 1 : -1;
}

export interface EncodedSymbol {
  byte: number;
  k: boolean;
  name: string;
  rdIn: Rd;
  rdOut: Rd;
  /** 10-bit code "abcdeifghj". */
  code: string;
  /** Disparity of the 10-bit symbol (−2, 0 or +2). */
  disparity: number;
}

/** Encode one byte (data or control) at the given running disparity. */
export function encodeSymbol(byte: number, rd: Rd, k = false): EncodedSymbol {
  byte &= 0xff;
  if (k && !isValidK(byte)) throw new Error(`${symbolName(byte, true)} is not a valid control character`);
  const x = byte & 0x1f;
  const y = (byte >> 5) & 7;
  const col = rd < 0 ? 0 : 1;
  const six = k && x === 28 ? K28_6[col] : T6[x][col];
  const rdMid = nextRd(rd, six);
  const c2 = rdMid < 0 ? 0 : 1;
  let four: string;
  if (k) four = T4K[y][c2];
  else if (y === 7 && ((rdMid < 0 && (x === 17 || x === 18 || x === 20)) || (rdMid > 0 && (x === 11 || x === 13 || x === 14)))) four = A7[c2];
  else four = T4D[y][c2];
  const rdOut = nextRd(rdMid, four);
  const code = six + four;
  return { byte, k, name: symbolName(byte, k), rdIn: rd, rdOut, code, disparity: disparity(code) };
}

export interface InputSymbol {
  byte: number;
  k?: boolean;
}

export function encodeStream(input: InputSymbol[], rd0: Rd = -1): EncodedSymbol[] {
  const out: EncodedSymbol[] = [];
  let rd = rd0;
  for (const s of input) {
    const e = encodeSymbol(s.byte, rd, !!s.k);
    out.push(e);
    rd = e.rdOut;
  }
  return out;
}

/* ------------------------------------------------------------- Decoding */

interface TableEntry {
  byte: number;
  k: boolean;
  /** Running disparities for which this code is a legal encoding. */
  rds: Set<Rd>;
}

let decodeTable: Map<string, TableEntry> | null = null;

/** Reverse lookup built by encoding every legal symbol from both RD states. */
function table(): Map<string, TableEntry> {
  if (decodeTable) return decodeTable;
  const m = new Map<string, TableEntry>();
  const add = (byte: number, k: boolean) => {
    for (const rd of [-1, 1] as Rd[]) {
      const e = encodeSymbol(byte, rd, k);
      const prev = m.get(e.code);
      if (prev) {
        if (prev.byte !== byte || prev.k !== k) throw new Error(`8b/10b table collision on ${e.code}`);
        prev.rds.add(rd);
      } else m.set(e.code, { byte, k, rds: new Set([rd]) });
    }
  };
  for (let b = 0; b < 256; b++) add(b, false);
  for (const b of VALID_K) add(b, true);
  decodeTable = m;
  return m;
}

export interface DecodedSymbol {
  code: string;
  /** Decoded byte, or null for a code that is not in the table. */
  byte: number | null;
  k: boolean;
  name: string;
  rdIn: Rd;
  rdOut: Rd;
  error: null | 'invalid-code' | 'disparity';
}

/**
 * Decode one 10-bit code. A code missing from the table is an
 * "invalid code"; a legal code used at the wrong RD is a "disparity error".
 * After an error the receiver still advances RD from the received bits.
 */
export function decodeSymbol(code: string, rd: Rd): DecodedSymbol {
  if (!/^[01]{10}$/.test(code)) throw new Error('code must be 10 bits');
  const rdOut = nextRd(nextRd(rd, code.slice(0, 6)), code.slice(6));
  const e = table().get(code);
  if (!e) return { code, byte: null, k: false, name: '???', rdIn: rd, rdOut, error: 'invalid-code' };
  return {
    code,
    byte: e.byte,
    k: e.k,
    name: symbolName(e.byte, e.k),
    rdIn: rd,
    rdOut,
    error: e.rds.has(rd) ? null : 'disparity',
  };
}

export function decodeStream(codes: string[], rd0: Rd = -1): DecodedSymbol[] {
  const out: DecodedSymbol[] = [];
  let rd = rd0;
  for (const c of codes) {
    const d = decodeSymbol(c, rd);
    out.push(d);
    rd = d.rdOut;
  }
  return out;
}

/** Longest run of identical bits in a bit string. */
export function maxRunLength(bits: string): number {
  let best = 0;
  let run = 0;
  for (let i = 0; i < bits.length; i++) {
    run = i > 0 && bits[i] === bits[i - 1] ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

/** Number of legal 10-bit codes (data + control, both RD), for display. */
export const tableSize = () => table().size;

/** Format "abcdeifghj" as "abcdei fghj". */
export const splitCode = (code: string) => `${code.slice(0, 6)} ${code.slice(6)}`;
