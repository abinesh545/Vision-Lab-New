import type { Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm07-f1', front: 'LSB', back: 'Least significant bit step: V_ref / 2^N.' },
  { id: 'm07-f2', front: 'Ideal ADC code', back: 'D = ⌊(V_in / V_ref) · 2^N⌋, clipped to 2^N − 1.' },
  { id: 'm07-f3', front: 'Quantisation noise', back: 'σq = LSB / √12 ≈ 0.289 LSB (uniform error).' },
  { id: 'm07-f4', front: 'Mid-tread vs mid-rise', back: 'Mid-tread: rounding, thresholds at (k−½) LSB, zero is a code centre. Mid-rise/truncating: thresholds at k·LSB.' },
  { id: 'm07-f5', front: 'Single-slope ADC', back: 'Shared ramp + per-column comparator and counter; conversion ≈ 2^N clocks; monotonic.' },
  { id: 'm07-f6', front: 'SAR ADC', back: 'Binary search with a capacitor DAC; ≈ N cycles per conversion.' },
  { id: 'm07-f7', front: '1 V, 2 V ref, 12-bit', back: '0.5 × 4096 = 2048 = 0x800 (2^N−1 convention: 2047.5).' },
  { id: 'm07-f8', front: 'Mono12 storage of 2048', back: '16-bit LE container: bytes 00 08. MSB-aligned: 0x8000 → bytes 00 80.' },
  { id: 'm07-f9', front: 'Mono12p (PFNC) layout', back: '2 px / 3 bytes, LSB-first bit stream: B0 = P0[7:0], B1 = P1[3:0]<<4 | P0[11:8], B2 = P1[11:4].' },
  { id: 'm07-f10', front: 'MIPI RAW12 layout', back: 'B0 = P0[11:4], B1 = P1[11:4], B2 = P1[3:0]<<4 | P0[3:0].' },
  { id: 'm07-f11', front: 'Digital gain', back: 'Multiplies codes after quantisation: no new information, combed histogram, earlier clipping.' },
  { id: 'm07-f12', front: 'Analog gain in dB', back: 'G_dB = 20·log10(G); 6.02 dB ≈ ×2.' },
  { id: 'm07-f13', front: 'Black level', back: 'Pedestal added so noise around zero is not clipped; subtract before linear calculations.' },
  { id: 'm07-f14', front: 'MSB-aligned data tell-tale', back: 'All histogram values are multiples of 2^(16−N), e.g. multiples of 16 for 12-bit data.' },
];
