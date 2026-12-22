### Worked example: RGB to YCbCr

> [!EXAMPLE] (R, G, B) = (200, 100, 50) → BT.601 Y'CbCr
> Normalise: $R' = 200/255 = 0.784314$, $G' = 0.392157$, $B' = 0.196078$.
>
> $E'_Y = 0.299(0.784314) + 0.587(0.392157) + 0.114(0.196078) = 0.234510 + 0.230196 + 0.022353 = 0.487059$.
>
> **Limited range:**
> * $Y' = 16 + 219 \times 0.487059 = 16 + 106.666 = 122.67$ → **123**
> * $C_b = 128 + 224 \times (0.196078 - 0.487059)/1.772 = 128 + 224 \times (-0.164211) = 128 - 36.78 = 91.22$ → **91**
> * $C_r = 128 + 224 \times (0.784314 - 0.487059)/1.402 = 128 + 224 \times 0.212022 = 128 + 47.49 = 175.49$ → **175**
>
> **Full range (JFIF):**
> * $Y' = 0.299(200) + 0.587(100) + 0.114(50) = 124.2$ → **124**
> * $C_b = 128 + (50 - 124.2)/1.772 = 128 - 41.87 = 86.13$ → **86**
> * $C_r = 128 + (200 - 124.2)/1.402 = 128 + 54.07 = 182.07$ → **182**
>
> Same colour, two valid encodings: (123, 91, 175) vs (124, 86, 182). Decoding one with the other's equations shifts brightness and saturation.

> [!MISCONCEPTION] "Y = 16 means a very dark grey."
> In limited range, Y' = 16 is **black** and 235 is **white**. A decoder that assumes full range shows black as dark grey (16/255 ≈ 6 %) and white as light grey (235/255 ≈ 92 %) → "washed-out" video. The opposite mistake crushes shadows and clips highlights.

## Chroma subsampling

```widget
diagram:m10-chroma-layouts
```

Notation J:a:b refers to a region J pixels wide and 2 rows high: *a* chroma samples in the first row, *b* additional chroma samples in the second row.

| Scheme | Chroma resolution | Samples per 2×2 block (Y + Cb + Cr) | Bytes per pixel (8-bit) | 1920 × 1080 frame |
|---|---|---|---|---|
| 4:4:4 | full | 4 + 4 + 4 = 12 | 3 | 6,220,800 B |
| 4:2:2 | half horizontal | 4 + 2 + 2 = 8 | 2 | 4,147,200 B |
| 4:2:0 | half horizontal and vertical | 4 + 1 + 1 = 6 | 1.5 | 3,110,400 B |

> [!CALCULATED] Bytes per pixel
> 4:2:2 — per 2 pixels: 2 Y + 1 Cb + 1 Cr = 4 bytes → 2 B/px.
> 4:2:0 — per 4 pixels: 4 Y + 1 Cb + 1 Cr = 6 bytes → 1.5 B/px.

> [!WARNING] Subsampling and measurement
> Chroma subsampling preserves luma detail but halves (or quarters) colour resolution. A 1-pixel-wide coloured line or a sharp colour boundary (e.g. a red mark on white) is smeared in Cb/Cr. Colour-based segmentation on 4:2:0 data has blurry colour edges by design.

## Planar vs interleaved layouts

| Layout | Name | Order in memory | Subsampling |
|---|---|---|---|
| Interleaved (packed) | YUYV / YUY2 | Y0 U0 Y1 V0 Y2 U2 Y3 V2 … | 4:2:2 |
| Interleaved (packed) | UYVY | U0 Y0 V0 Y1 U2 Y2 V2 Y3 … | 4:2:2 |
| Semi-planar | NV12 | Full Y plane, then one plane of interleaved U V U V … ($W \times H/2$ bytes) | 4:2:0 |
| Semi-planar | NV21 | Same as NV12 but V U order (Android camera default) | 4:2:0 |
| Planar | I420 / YU12 | Y plane, then U plane ($W/2 \times H/2$), then V plane | 4:2:0 |
| Planar | YV12 | Y plane, then **V** plane, then U plane | 4:2:0 |
| Interleaved | RGB24 | R G B R G B … | n/a |
| Planar | "RGB planar" | All R, then all G, then all B | n/a (common in DNN inputs) |

> [!CALCULATED] Offsets in an NV12 buffer, 1920 × 1080
> * Y plane: $1920 \times 1080 = 2{,}073{,}600$ B at offset 0.
> * UV plane: $1920 \times 540 = 1{,}036{,}800$ B at offset 2,073,600.
> * Total: 3,110,400 B = 1.5 B/px.
> The chroma pair for pixel (x, y) is at offset $2{,}073{,}600 + \lfloor y/2 \rfloor \cdot 1920 + 2\lfloor x/2 \rfloor$ (U) and +1 (V) — assuming no row padding. Real buffers often have a **stride** larger than the width; use the stride, not the width.

| Choose | When |
|---|---|
| Interleaved | Pixel-wise processing, display, simple indexing |
| Planar | Per-channel processing, video codecs, SIMD/GPU, neural-network tensors (NCHW) |

## Channel-ordering and range pitfalls

| Symptom | Cause |
|---|---|
| Red and blue swapped | RGB vs BGR mismatch (camera `RGB8` → OpenCV), or BGRA word vs byte confusion |
| Green/magenta tint on a YUV image | U and V swapped (NV12 vs NV21, I420 vs YV12) |
| Diagonal stripes / sheared colour image | Wrong stride or wrong bytes per pixel |
| Washed-out (grey blacks) | Limited-range data shown as full range |
| Crushed blacks, clipped whites | Full-range data decoded as limited range |
| Slight hue shift (skin, greens) | BT.601 vs BT.709 matrix mismatch |
| Grey value differs from another tool | Different gray conversion (601 vs 709 vs linear) |
| Image horizontally stretched with fine vertical stripes | YUYV read as 8-bit gray (Y and chroma bytes alternate, 2 B per pixel) |

