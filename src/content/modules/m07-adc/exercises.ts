import type { Exercise } from '@/content/types';

export const exercises: Exercise[] = [
  {
    id: 'm07-e1',
    title: 'From volts to bytes',
    difficulty: 'intermediate',
    prompt:
      'A 10-bit ADC has V_ref = 1.0 V. Two adjacent pixels produce 0.5 V and 0.977 V. (a) Compute the codes (2^N convention, truncating). (b) Write the bytes for Mono10 (16-bit LE), and for PFNC Mono10p assuming the other two pixels of the 4-pixel group are 3 and 700.',
    hints: ['LSB = 1/1024 V.', 'Mono10p packs 4 px into 5 bytes as one LSB-first bit stream: pixel k occupies bits 10k … 10k+9.'],
    solution: String.raw`(a) LSB = 976.56 µV. $0.5 \times 1024 = 512$ (0x200). $0.977 \times 1024 = 1000.4$ → **1000** (0x3E8).

(b) Mono10: 512 → bytes **00 02**; 1000 → bytes **E8 03**.

Mono10p for [512, 1000, 3, 700] (40-bit stream, LSB first):
* Byte 0 = bits 0–7 of 512 = **0x00**.
* Byte 1 = (512 >> 8) [2 bits] OR (1000 AND 0x3F) << 2 = 0x2 OR (40 << 2 = 0xA0) = **0xA2**.
* Byte 2 = (1000 >> 6) [4 bits = 15] OR (3 AND 0xF) << 4 = 0xF OR 0x30 = **0x3F**.
* Byte 3 = (3 >> 4) [6 bits = 0] OR (700 AND 0x3) << 6 = 0 OR 0 = **0x00**.
* Byte 4 = 700 >> 2 = 175 = **0xAF**.

Result: **00 A2 3F 00 AF** (5 bytes for 4 pixels vs 8 bytes unpacked).`,
  },
  {
    id: 'm07-e2',
    title: 'Is the ADC matched to the sensor?',
    difficulty: 'intermediate',
    prompt:
      'A sensor has saturation capacity 6,000 e⁻ and read noise 6 e⁻. The camera offers 8-bit and 12-bit modes, both mapping full well to the top code. Compute K and the read noise in DN for each mode, and the total dark noise including quantisation. Is 8-bit sufficient?',
    hints: ['K = max code / saturation.', 'Total = √((Kσd)² + 1/12) DN.'],
    solution: String.raw`**8-bit:** $K = 255/6000 = 0.0425$ DN/e⁻. Read noise $= 6 \times 0.0425 = 0.255$ DN. Total $= \sqrt{0.255^2 + 0.0833} = \sqrt{0.065 + 0.0833} = 0.385$ DN → in electrons $0.385/0.0425 = 9.1$ e⁻ (vs 6 e⁻): quantisation increases dark noise by ~50 %.

**12-bit:** $K = 4095/6000 = 0.6825$ DN/e⁻. Read noise $= 4.10$ DN. Total $= \sqrt{16.77 + 0.083} = 4.105$ DN → 6.01 e⁻: negligible penalty.

DR of the sensor $= 6000/6 = 1000$ ≈ 60 dB ≈ 10 bits. 8 bits loses low-light information; 10 bits is the minimum, 12 bits is comfortable. For bright, shot-noise-dominated scenes 8-bit is often still adequate (shot noise at half-well is √3000 ≈ 55 e⁻ ≈ 2.3 DN in 8-bit mode).`,
  },
  {
    id: 'm07-e3',
    title: 'Diagnosing a dark image',
    difficulty: 'foundation',
    prompt:
      'A developer grabs Mono12 frames and converts them to an 8-bit display with `img8 = img16.astype(uint8)` (keeping the low byte). A pixel with ADC value 2048 and its neighbour with 2100 are displayed. What grey values appear, and what is the correct conversion?',
    hints: ['astype(uint8) keeps value mod 256.'],
    solution: String.raw`2048 mod 256 = **0** (black); 2100 mod 256 = 2100 − 8·256 = **52**. The image shows noisy, wrapping contours instead of a smooth mid-grey.

Correct: shift right by 4 bits → 2048 → 128 and 2100 → 131; or scale by 255/4095 with rounding → 127.5 → 128 and 130.8 → 131. If the data were MSB-aligned in 16 bits, shift right by 8 instead.`,
  },
];
