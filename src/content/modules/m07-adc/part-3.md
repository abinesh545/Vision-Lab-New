### Step 4 — how the code 2048 is stored in memory

The ADC produces a 12-bit number. Memory is organised in 8-bit bytes. The **pixel format** decides how the 12 bits are placed into bytes. Using the conventions implemented in VisionLab's pixel-format library (GenICam PFNC for `Mono12` / `Mono12p`, MIPI CSI-2 for RAW12, GigE Vision legacy for `Mono12Packed`):

| Format | Rule | Bytes for pixel 2048 (0x800) | Notes |
|---|---|---|---|
| `Mono12` (PFNC, unpacked) | 12 valid bits LSB-aligned in a 16-bit little-endian container | `00 08` | value = 0x0800; low byte first |
| MSB-aligned 16-bit (some SDKs / TIFF exports) | value << 4 | `00 80` (= 0x8000 = 32768) | looks like 16-bit data; 4 low bits always 0 |
| `Mono16` read of a `Mono12` buffer | — | `00 08` → 2048 of 65535 | image appears ~16× too dark |
| 8-bit pipeline (`Mono8`) | value >> 4 | `80` (= 128) | 4 LSBs discarded |

> [!CALCULATED] MSB alignment
> $2048 \times 2^4 = 32768 = \text{0x8000}$. Stored little-endian: low byte `00`, high byte `80`. A program that assumes LSB alignment would read 32768 and clip it to 4095 — or, without masking, report a value 16× too large.

**Packed formats.** Take two adjacent pixels, P0 = 2048 (0x800) and P1 = 1000 (0x3E8). Each packed 12-bit format stores 2 pixels in 3 bytes (24 bits), but the bit layout differs:

| Format | Byte 0 | Byte 1 | Byte 2 | Rule |
|---|---|---|---|---|
| `Mono12p` (PFNC, LSB-first bit stream) | `00` | `88` | `3E` | B0 = P0[7:0]; B1 = P1[3:0]<<4 \| P0[11:8]; B2 = P1[11:4] |
| MIPI CSI-2 RAW12 | `80` | `3E` | `80` | B0 = P0[11:4]; B1 = P1[11:4]; B2 = P1[3:0]<<4 \| P0[3:0] |
| GigE legacy `Mono12Packed` | `80` | `80` | `3E` | B0 = P0[11:4]; B1 = P1[3:0]<<4 \| P0[3:0]; B2 = P1[11:4] |

> [!CALCULATED] Deriving the `Mono12p` bytes
> P0 = 0x800 → bits 0–11 of the stream; P1 = 0x3E8 → bits 12–23.
> * Byte 0 = P0 & 0xFF = 0x00.
> * Byte 1 = (P0 >> 8) \| ((P1 & 0xF) << 4) = 0x8 \| (0x8 << 4) = **0x88**.
> * Byte 2 = P1 >> 4 = 0x3E8 >> 4 = **0x3E**.
> Decoding back: P0 = 0x00 \| ((0x88 & 0x0F) << 8) = 0x800 = 2048 ✓; P1 = (0x88 >> 4) \| (0x3E << 4) = 0x8 \| 0x3E0 = 0x3E8 = 1000 ✓.

> [!WARNING] Packed formats are not interchangeable
> Decoding a `Mono12p` buffer with a MIPI RAW12 or GigE legacy decoder gives plausible-looking but wrong values — typically a noisy, "salt-and-pepper" texture with a faint image underneath. Always confirm the exact format name in the camera's `PixelFormat` feature and the SDK documentation. Module m11 (Digital Image Memory Architecture) covers strides and buffers in detail.

**Via an 8-bit pipeline:** keeping the 8 most significant bits is a right shift by $12 - 8 = 4$: $2048 \gg 4 = 128$ (0x80), $1000 \gg 4 = 62$ (1000/16 = 62.5, truncated). Mid-grey stays mid-grey, but 16 adjacent 12-bit codes collapse onto one 8-bit code.

```widget
calc:adc-quantization
```

## ADC bit depth vs stored pixel format

| ADC bits | Common formats | Bytes per pixel | Valid bits per container |
|---|---|---|---|
| 8 | `Mono8`, `BayerRG8` | 1 | 8 of 8 |
| 10 | `Mono10` (unpacked), `Mono10p` (4 px / 5 B), MIPI RAW10 | 2 / 1.25 / 1.25 | 10 of 16 / 10 of 10 |
| 12 | `Mono12`, `Mono12p` (2 px / 3 B), RAW12, `Mono12Packed` | 2 / 1.5 / 1.5 / 1.5 | 12 of 16 / 12 of 12 |
| 14/16 | `Mono14` (rare), `Mono16` | 2 | 14 or 16 of 16 |

The ADC depth, the output format and the depth your software assumes are **three different things**. A sensor may convert at 12 bits but the camera may output `Mono8` (after shifting or a LUT); or output `Mono16` where only 12 bits are meaningful. Check `PixelFormat`, `PixelSize` and, if available, `PixelDynamicRangeMax` in GenICam.

> [!MISCONCEPTION] "Mono16 means a 16-bit ADC."
> `Mono16` only says the container holds 16 bits. Many cameras deliver 12-bit data in it, either LSB-aligned (max 4095) or MSB-aligned (steps of 16). Look at the histogram: if all values are multiples of 16, the data is MSB-aligned.

## Saturation and clipping

Two different "ceilings" exist:

1. **Pixel saturation** — the photodiode well is full (physical limit, e.g. 10 ke⁻).
2. **ADC clipping** — the voltage exceeds the ADC full-scale; every higher input gives code $2^N - 1$.

Which one hits first depends on the analog gain:

* **Gain too high**: ADC clips before the well is full → the top of the pixel's range is thrown away; the EMVA saturation capacity becomes ADC-limited.
* **Gain too low**: the full well maps below max code → top codes never used, coarser effective quantisation.
* Many cameras set the unity-gain (0 dB) point so that full well ≈ max code.

> [!WARNING] Clipped pixels break measurements
> Sub-pixel edge detection, centroiding of laser lines and blob intensity all assume the profile is intact. A clipped (flat-topped) laser line shifts its computed centre and widens it. Always check that the maximum grey value is at least a few percent below $2^N - 1$ (or below a known non-linearity region).

