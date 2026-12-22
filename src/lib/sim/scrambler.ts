/**
 * Simplified 128b/132b illustration (USB 3.2 Gen 2 style): 16 payload bytes are
 * XOR-scrambled with an additive LFSR (G(X) = X²³ + X²¹ + X¹⁶ + X⁸ + X⁵ + X² + 1,
 * the polynomial used by PCIe Gen3 / USB 3.x Gen 2) and prefixed with a 4-bit
 * block header. The header is NOT scrambled. Seed handling, SKP ordered sets and
 * lane alignment of the real specification are not modelled.
 */

const TAPS = [23, 21, 16, 8, 5, 2];
export const LFSR_SEED = 0x1dbfbc; // arbitrary non-zero 23-bit seed for the demo

/** Galois-free (Fibonacci) LFSR: returns `nBits` keystream bits and the new state. */
export function lfsrBits(state: number, nBits: number): { bits: number[]; state: number } {
  const bits: number[] = [];
  let s = state & 0x7fffff;
  for (let i = 0; i < nBits; i++) {
    const out = (s >> 22) & 1;
    let fb = 0;
    for (const t of TAPS) fb ^= (s >> (t - 1)) & 1;
    s = ((s << 1) | fb) & 0x7fffff;
    bits.push(out);
  }
  return { bits, state: s };
}

/** Additive scrambling is its own inverse: apply the same keystream to descramble. */
export function scrambleBytes(bytes: number[], state = LFSR_SEED): { bytes: number[]; state: number } {
  const ks = lfsrBits(state, bytes.length * 8);
  const out = bytes.map((b, i) => {
    let k = 0;
    for (let j = 0; j < 8; j++) k |= ks.bits[i * 8 + j] << j;
    return (b ^ k) & 0xff;
  });
  return { bytes: out, state: ks.state };
}

export type BlockType = 'data' | 'control';
/** Illustrative 4-bit headers: two bits of each polarity so the header always contains transitions. */
export const BLOCK_HEADER: Record<BlockType, string> = { data: '0011', control: '1100' };

export interface Block132 {
  header: string;
  type: BlockType;
  payload: number[];
  scrambled: number[];
}

/** Split bytes into 16-byte blocks (last block zero-padded) and scramble with a running LFSR. */
export function encode128b132b(bytes: number[], type: BlockType = 'data', seed = LFSR_SEED): Block132[] {
  const blocks: Block132[] = [];
  let state = seed;
  for (let i = 0; i < bytes.length; i += 16) {
    const payload = bytes.slice(i, i + 16);
    while (payload.length < 16) payload.push(0);
    const s = scrambleBytes(payload, state);
    state = s.state;
    blocks.push({ header: BLOCK_HEADER[type], type, payload, scrambled: s.bytes });
  }
  return blocks;
}

export function decode128b132b(blocks: { header: string; scrambled: number[] }[], seed = LFSR_SEED) {
  let state = seed;
  return blocks.map((b) => {
    const s = scrambleBytes(b.scrambled, state);
    state = s.state;
    const type: BlockType | null = b.header === BLOCK_HEADER.data ? 'data' : b.header === BLOCK_HEADER.control ? 'control' : null;
    return { type, payload: s.bytes };
  });
}

/** Coding efficiency of an NbMb code. */
export const codingEfficiency = (n: number, m: number) => n / m;
