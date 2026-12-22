"Format" is used for two different things in machine vision, and mixing them up causes most of the confusion around image sizes and quality. A **pixel format** (`Mono12p`, `BayerRG8`, `RGB8`) describes how the samples of one pixel are encoded as bits in a buffer. A **file format** (BMP, PNG, TIFF, JPEG) describes how a whole image — pixels plus header plus optional compression — is stored as a file or transmitted as a stream. This module treats both, then opens up the compression algorithms (JPEG, PNG/DEFLATE, TIFF options, WebP) far enough that you can predict when they help and when they destroy measurement information.

## Six distinctions that prevent most mistakes

| Pair | First term | Second term | Example |
|---|---|---|---|
| Pixel format vs file format | Encoding of samples in a buffer (no header) | Container with header, metadata, maybe compression | `Mono8` buffer vs `.png` file |
| Uncompressed vs compressed | Size = W × H × bits/8, fixed | Size depends on image content | `RGB8` 3 MB vs JPEG ~0.2–0.5 MB |
| Lossless vs lossy | Decoded data bit-identical to input | Decoded data only approximates input | PNG vs JPEG |
| Bit packing vs compression | Removes unused container bits, fixed size | Removes statistical redundancy, variable size | `Mono12p` (1.5 B/px) vs PNG |
| Valid bit depth vs allocated storage | Bits carrying ADC information | Bits occupied in memory | 12 valid bits in a 16-bit word |
| Raw sensor data vs processed image | Linear, one colour per photosite (Bayer), black level present | Demosaiced, white-balanced, gamma, sharpened | `BayerRG12` vs `RGB8` JPEG |

> [!PRINCIPLE] Information can only be lost, never recreated
> Every stage that reduces bit depth (12 → 8 bit), discards chroma (4:2:0), quantises frequencies (JPEG) or applies non-linear processing (gamma, sharpening) removes information irreversibly. Store data for **measurement and debugging** as early in the chain as is practical; store data for **viewing** wherever it is cheapest.

### Engineering dossier: pixel format versus file format

| Aspect | Detail |
|---|---|
| What is it? | Pixel format = sample encoding inside a raw buffer (PFNC name). File format = complete, self-describing storage/transmission representation of an image. |
| Why is it needed? | The camera must tell the host how to interpret bytes; files must be readable years later by other software without the camera's descriptor. |
| Physical / mathematical principle | Pixel format: bits per sample, packing, channel order, endianness. File format: header grammar + optional transform/entropy coding. |
| Internal operation | Camera FPGA writes the pixel format; the host software (OpenCV, libtiff, libpng, libjpeg) converts the buffer into a file format. |
| Hardware involved | Camera formatter/ISP (pixel format); host CPU or hardware JPEG encoders (file format). Some cameras compress on board. |
| Algorithms / protocols | GenICam PFNC; JPEG (ITU-T T.81), PNG (W3C), TIFF 6.0, WebP (RFC 9649), DEFLATE (RFC 1951). |
| Input representation | Sensor codes → pixel format; pixel buffer → file format. |
| Output representation | Byte buffer; file with header. |
| Interface to next component | GenTL buffer + descriptor; file I/O. |
| Key engineering parameters | Bit depth, channels, packing; compression type, quality, chroma subsampling, byte order. |
| Selection & configuration | Choose pixel format for link bandwidth and processing needs; choose file format for purpose (measurement, archive, display). |
| Common misconceptions | "RAW is a file format"; "JPEG at quality 100 is lossless"; "PNG keeps my 12-bit data automatically". |
| Limitations | Pixel formats are not self-describing; most file formats support only 8 or 16 bits per channel. |
| Troubleshooting | Wrong colours, banding, block artefacts or bit-depth loss usually trace back to a conversion step between the two. |
| Industrial use | Pixel format on the wire; TIFF/PNG for evidence images, JPEG/WebP for HMI and dashboards, raw dumps for SDK debugging. |

## Pixel format catalogue

The names below follow the GenICam Pixel Format Naming Convention (PFNC). In PFNC the number is the bits per component; a `p` suffix means packed. Note that PFNC calls the 24-bit colour format `RGB8` — "RGB24" is the common alias counting bits per *pixel*.

| Pixel format | Family | Channels | Valid bits / channel | Stored bits / pixel | Bytes for 1000 × 1000 | Packing | Typical use |
|---|---|---|---|---|---|---|---|
| `Mono8` | Mono | 1 | 8 | 8 | 1.00 MB | none | General inspection, highest fps per link |
| `Mono10` | Mono | 1 | 10 | 16 | 2.00 MB | LSB-aligned 16-bit LE | Easy processing of 10-bit data |
| `Mono10p` | Mono | 1 | 10 | 10 | 1.25 MB | 4 px / 5 B | 10-bit at minimum bandwidth |
| `Mono12` | Mono | 1 | 12 | 16 | 2.00 MB | LSB-aligned 16-bit LE | Metrology, HDR-ish scenes |
| `Mono12p` | Mono | 1 | 12 | 12 | 1.50 MB | 2 px / 3 B | 12-bit at minimum bandwidth |
| `Mono16` | Mono | 1 | 16 | 16 | 2.00 MB | 16-bit LE | Scientific sensors, averaged data |
| `BayerRG8` | Bayer RGGB | 1 | 8 | 8 | 1.00 MB | none | Colour cameras, host-side demosaic |
| `BayerRG10` | Bayer | 1 | 10 | 16 | 2.00 MB | 16-bit container | Raw colour, easy access |
| `BayerRG10p` | Bayer | 1 | 10 | 10 | 1.25 MB | 4 px / 5 B | Raw colour, low bandwidth |
| `BayerRG12` | Bayer | 1 | 12 | 16 | 2.00 MB | 16-bit container | Colour metrology, raw archive |
| `BayerRG12p` | Bayer | 1 | 12 | 12 | 1.50 MB | 2 px / 3 B | Raw colour, low bandwidth |
| `BayerRG16` | Bayer | 1 | 16 | 16 | 2.00 MB | 16-bit LE | High-depth raw |
| `RGB8` ("RGB24") | RGB interleaved | 3 | 8 | 24 | 3.00 MB | none | Display-ready colour |
| `BGR8` ("BGR24") | BGR interleaved | 3 | 8 | 24 | 3.00 MB | none | OpenCV / Windows native order |
| `RGB16` ("RGB48") | RGB | 3 | 16 | 48 | 6.00 MB | 16-bit LE | High-depth colour |
| `YCbCr422_8` | YUV 4:2:2 | 2 (avg.) | 8 | 16 | 2.00 MB | subsampled | UVC/USB video, video encoders |
| `YCbCr420_8` (NV12) | YUV 4:2:0 | 1.5 (avg.) | 8 | 12 | 1.50 MB | subsampled planes | Video codecs, embedded ISPs |
| `Coord3D_C16` ("Z16") | Depth | 1 | 16 | 16 | 2.00 MB | 16-bit LE | Depth cameras, 3D profilers |

> [!ASSUMPTION] Sizes in the table
> 1000 × 1000 = $10^6$ pixels, no row padding, no chunk data or headers, decimal MB = $10^6$ bytes, packed formats packed continuously. Full method and binary-unit (MiB) versions are in [Image Size & Pixel Calculations](/learn/image-size).

### Mono formats

A monochrome camera has no colour filter array; every pixel measures the same spectral band (weighted by the sensor's quantum efficiency curve). `Mono8` truncates or maps the ADC output to 8 bits; `Mono10`/`Mono12` deliver the full ADC depth. More bits help only if the **noise** is smaller than one 8-bit step: if the temporal noise is 3 DN at 12 bits (≈ 0.19 DN at 8 bits) the extra bits carry real information; if the camera's own noise is 20 DN at 12 bits, the lowest 4 bits are mostly noise and `Mono8` loses very little. See the dynamic-range discussion in Module 7.

### Bayer formats

`BayerRG` means the 2 × 2 colour pattern starts with **R** at (0, 0), **G** at (1, 0), **G** at (0, 1), **B** at (1, 1). `BayerGR`, `BayerGB` and `BayerBG` describe the other three phases. A ROI offset or `ReverseX/Y` can change the phase — if you see magenta/green checkerboard artefacts after demosaicing, the phase is wrong. Bayer data is **one sample per pixel**, so it costs the same as mono at equal bit depth, a third of RGB8. Transmitting Bayer and demosaicing on the host is the standard way to save link bandwidth with colour cameras.

### RGB and BGR

Interleaved 8-bit triplets. The only difference between `RGB8` and `BGR8` is byte order within the pixel; OpenCV, Windows DIBs and BMP files use B, G, R. `RGB16` (RGB48) is three 16-bit little-endian values per pixel (6 bytes).

### YCbCr

Luma Y plus two colour-difference signals. With **4:2:2** each horizontal pair of pixels shares one Cb and one Cr (e.g. YUYV byte order: Y0 Cb Y1 Cr → 4 bytes per 2 pixels = 16 bpp). With **4:2:0** each 2 × 2 block shares one Cb and one Cr (12 bpp, e.g. NV12: full Y plane followed by an interleaved CbCr plane at half resolution in both directions). Video and webcam interfaces (UVC) use these; machine-vision measurement rarely should, because chroma resolution is reduced and many devices use limited range (Y 16–235 in 8-bit, ITU-R BT.601/709) rather than full 0–255.

### Depth Z16 and Coord3D

A depth map stores one unsigned 16-bit number per pixel that must be multiplied by a **depth unit** to obtain distance. With a 1 mm unit the range is 0–65.535 m; with 0.1 mm it is 0–6.5535 m at finer resolution. **0 usually means "no valid measurement"**, not "zero distance". Depth data must never go through lossy compression: a JPEG artefact of ±3 codes becomes ±3 mm of fake geometry. Store depth as 16-bit PNG or TIFF.

## File formats at a glance

| File format | Compression | Lossy? | Bit depth / channel | Channels | Multi-image | Metadata | Typical size vs RGB8 raw | Measurement-safe? |
|---|---|---|---|---|---|---|---|---|
| BMP | None (RLE only for ≤ 8-bit palettes) | No | 1–8 (24/32-bit colour) | Gray via palette, BGR | No | Minimal | ≈ 100 % (+54 B header, row padding) | Yes, but 8-bit only in practice |
| JPEG (baseline) | DCT + quantisation + Huffman | **Yes** | 8 (12-bit extended mode rarely supported) | 1 or 3 | No | EXIF / JFIF / XMP | ≈ 3–15 % (estimate) | **No** |
| PNG | Filtering + DEFLATE | No | 1, 2, 4, 8, 16 | Gray, RGB, palette, + alpha | No (APNG aside) | Text chunks, gamma, ICC | ≈ 40–90 % (estimate, noise-dependent) | Yes |
| TIFF | None, LZW, Deflate, PackBits, JPEG, … | Optional | 1–32, integer or float | Any | **Yes** (IFD chain) | Extensible tags | 100 % uncompressed, ≈ PNG with Deflate/LZW | Yes (if lossless option) |
| WebP | VP8 (lossy) or VP8L (lossless) | Either | 8 | RGB(A) | Animation | EXIF / XMP | Lossy ≈ smaller than JPEG at similar quality | Only lossless mode, 8-bit |
| RAW dump | None | No | Anything | Anything | Usually one | None — external descriptor | 100 % of the pixel format | Yes, if descriptor kept |

> [!ESTIMATE] Typical sizes
> The percentage columns are representative ranges for natural and industrial images, not guarantees. Actual compressed size depends on content (texture, edges), noise, encoder settings and image dimensions. Measure on your own images.

## Compression fundamentals

**Compression ratio** and **space saving** are defined as:

$$
CR = \frac{S_\text{uncompressed}}{S_\text{compressed}}, \qquad \text{saving} = \left(1 - \frac{S_\text{compressed}}{S_\text{uncompressed}}\right) \times 100\,\%
$$

A 1000 × 1000 RGB8 image (3,000,000 B) stored as a 300,000 B JPEG has CR = 10:1 and a saving of 90 %. Note the non-linearity: going from 10:1 to 20:1 saves only another 5 percentage points (90 % → 95 %).

```widget
calc:compression-ratio
```

```widget
calc:compression-percentage
```

### Why lossless compression has a hard floor

Lossless coders exploit **redundancy**: neighbouring pixels are similar, so a pixel can be *predicted* and only the (small) prediction error needs coding. Sensor noise is by definition unpredictable. In a simple model the residual after good prediction is at least the temporal noise, and Gaussian noise of standard deviation σ (in DN) has a differential entropy of

$$
h \approx \log_2\!\left(\sigma \sqrt{2 \pi e}\right) \ \text{bits per pixel}
$$

> [!MODEL] Noise sets the lossless limit
> σ = 2 DN → h ≈ log₂(2 × 4.13) ≈ 3.05 bit/px. Even a perfect predictor cannot losslessly code an 8-bit image with this noise much below ~3 bit/px, i.e. CR ≲ 8/3.05 ≈ 2.6:1. Real predictors leave more than the noise, so practical lossless ratios on camera images are often 1.3–2:1. Smooth, low-noise synthetic images compress far better. This is a simplified educational model (stationary Gaussian noise, ideal entropy coder).

This also explains a counter-intuitive observation: a **12-bit** image of the same scene compresses *worse* per pixel than its 8-bit version, because the extra four bits are mostly noise.

## JPEG internals

Baseline JPEG (ITU-T T.81 / ISO/IEC 10918-1) is a transform coder designed for photographs viewed by humans. It exploits two facts about human vision: low sensitivity to colour detail and low sensitivity to high spatial frequencies.

```widget
diagram:m12-jpeg-pipeline
```

### Step 1: colour transform RGB to YCbCr

JFIF files use full-range BT.601 coefficients:

$$
\begin{aligned}
Y &= 0.299R + 0.587G + 0.114B \\
C_b &= -0.168736R - 0.331264G + 0.5B + 128 \\
C_r &= 0.5R - 0.418688G - 0.081312B + 128
\end{aligned}
$$

Example: pure red (255, 0, 0) → Y = 76.2, Cb = 85.0, Cr = 255.5 → clipped to 255. Grey (128, 128, 128) → Y = 128, Cb = Cr = 128 (no colour difference). The transform itself is (almost) reversible; it just concentrates the visually important information in Y. Monochrome JPEGs skip it and code a single component.

### Step 2: chroma subsampling

Cb and Cr are averaged over 2 × 1 (4:2:2) or 2 × 2 (4:2:0) pixel groups. In 4:2:0 the amount of data drops from 3 to 1.5 samples per pixel before any other coding — a 2:1 reduction that is already **lossy**. Thin coloured lines and colour edges suffer most ("colour bleeding"). Many encoders default to 4:2:0 for quality < 90; some allow 4:4:4.

### Step 3: 8 × 8 blocks and level shift

Each component is divided into 8 × 8 blocks (a 16 × 16 *MCU* holds 4 Y blocks plus one Cb and one Cr block in 4:2:0). Image edges are padded to a multiple of the block size. Samples are level-shifted from 0…255 to −128…127.

### Step 4: the two-dimensional DCT

Each block f(x, y) is transformed into 64 frequency coefficients F(u, v):

$$
F(u,v) = \frac{1}{4} C(u)\,C(v) \sum_{x=0}^{7} \sum_{y=0}^{7} f(x,y) \cos\frac{(2x+1)u\pi}{16} \cos\frac{(2y+1)v\pi}{16}
$$

with $C(0) = 1/\sqrt{2}$ and $C(k) = 1$ for $k > 0$. F(0, 0) is the **DC** coefficient (8 × block mean of the shifted values); the other 63 are **AC** coefficients of increasing horizontal (u) and vertical (v) frequency. The inverse DCT is

$$
f(x,y) = \frac{1}{4} \sum_{u=0}^{7} \sum_{v=0}^{7} C(u)\,C(v)\,F(u,v) \cos\frac{(2x+1)u\pi}{16} \cos\frac{(2y+1)v\pi}{16}
$$

> [!CALCULATED] DCT of a flat block
> All 64 samples = 140 → shifted value 12. DC: $F(0,0) = \tfrac14 \cdot \tfrac{1}{\sqrt2}\cdot\tfrac{1}{\sqrt2} \cdot 64 \cdot 12 = \tfrac18 \cdot 768 = 96$. All AC coefficients are 0. One number describes the whole block — this is the energy compaction that makes JPEG work.

The DCT itself loses nothing except floating-point rounding. A real image block concentrates most energy in a few low-frequency coefficients; edges and noise spread energy into high frequencies.

### Step 5: quantisation — where information is discarded

Each coefficient is divided by an entry of an 8 × 8 quantisation table Q and rounded:

$$
F_q(u,v) = \operatorname{round}\!\left(\frac{F(u,v)}{Q(u,v)}\right), \qquad \hat F(u,v) = F_q(u,v)\cdot Q(u,v)
$$

The example luminance table from T.81 Annex K (Table K.1) is:

| | v=0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| u=0 | 16 | 11 | 10 | 16 | 24 | 40 | 51 | 61 |
| 1 | 12 | 12 | 14 | 19 | 26 | 58 | 60 | 55 |
| 2 | 14 | 13 | 16 | 24 | 40 | 57 | 69 | 56 |
| 3 | 14 | 17 | 22 | 29 | 51 | 87 | 80 | 62 |
| 4 | 18 | 22 | 37 | 56 | 68 | 109 | 103 | 77 |
| 5 | 24 | 35 | 55 | 64 | 81 | 104 | 113 | 92 |
| 6 | 49 | 64 | 78 | 87 | 103 | 121 | 120 | 101 |
| 7 | 72 | 92 | 95 | 98 | 112 | 100 | 103 | 99 |

(Rows here are listed in the order printed in the standard; the table is stored in the file in zig-zag order, so whether you label rows u or v is a convention — the key point is that small divisors sit at low frequencies and large divisors at high frequencies.)

**Quality scaling** is *not* defined by T.81. The near-universal convention comes from the Independent JPEG Group's libjpeg: for quality q (1–100),

$$
S = \begin{cases} 5000 / q & q < 50 \\ 200 - 2q & q \ge 50 \end{cases}, \qquad Q'(u,v) = \operatorname{clamp}\!\left(\left\lfloor \frac{Q(u,v)\,S + 50}{100} \right\rfloor,\ 1,\ 255\right)
$$

| Quality | S | Q′(0,0) (from 16) | Q′ last entry (from 99) |
|---|---|---|---|
| 10 | 500 | 80 | 255 (clamped from 495) |
| 50 | 100 | 16 | 99 |
| 75 | 50 | 8 | 50 |
| 90 | 20 | 3 | 20 |
| 100 | 0 | 1 (clamped) | 1 (clamped) |

At quality 100 every divisor is 1, but the coefficients are still **rounded to integers**, chroma may still be subsampled and the colour transform still rounds — so quality 100 is *near*-lossless, not lossless.

> [!EXAMPLE] Quantising one coefficient
> F = −37.4 at a position with Q′ = 10: F_q = round(−3.74) = −4; reconstructed $\hat F$ = −40; error 2.6. At Q′ = 50 (quality ≈ 75, high frequency) F_q = round(−0.748) = −1 → −50, error 12.6. At Q′ = 99, F_q = 0 — the detail disappears entirely.

### Step 6: zig-zag scan, run-length and Huffman coding

The 63 AC coefficients are read in a **zig-zag** order from low to high frequency so that the many zeros produced by quantisation cluster at the end. The DC coefficient is coded as the **difference** from the previous block's DC (DPCM). AC coefficients are coded as (run of zeros, size category) symbols followed by the amplitude bits; an **EOB** symbol ends the block once only zeros remain.

> [!EXAMPLE] Entropy coding one block
> Quantised block in zig-zag order: DC = 6 (previous DC 4 → code difference +2), then AC: 3, −2, 0, 0, 1, followed by 58 zeros.
> Symbols: DC diff size 2 + bits "10"; AC (run 0, size 2) +3; (run 0, size 2) −2; (run 2, size 1) +1; EOB.
> Five short Huffman codewords plus a few amplitude bits replace 64 × 8 = 512 bits of raw data.

Huffman tables (default Annex K tables or optimised per image) assign short codewords to frequent symbols. This final stage is lossless. Progressive JPEG reorders the same data into successive refinement scans; arithmetic coding (allowed by T.81) is rarely used.

### Step 7: decoding and reconstruction

The decoder reverses the entropy coding, multiplies by Q (dequantisation), applies the inverse DCT, level-shifts back, upsamples chroma and converts YCbCr → RGB. Every lossy step leaves its signature:

| Artefact | Cause | Appearance |
|---|---|---|
| **Blocking** | Coarse DC/low-AC quantisation, independent blocks | Visible 8 × 8 (or 16 × 16) grid in smooth gradients |
| **Ringing** (mosquito noise) | Truncated high-frequency coefficients near edges (Gibbs phenomenon) | Ripples parallel to edges, halos around text |
| **Colour bleeding** | Chroma subsampling + chroma quantisation | Colour smeared across sharp colour edges |
| **Detail loss / blurring** | High-frequency coefficients zeroed | Texture and fine scratches vanish |
| **Generation loss** | Re-encoding an already decoded JPEG | Artefacts accumulate with each save |

```widget
sim:jpeg-dct
```

### Why JPEG is unsuitable for sub-pixel metrology

Sub-pixel edge detection interpolates the grey-value profile across an edge to locate it to 1/10 – 1/50 pixel. JPEG errors are precisely concentrated at edges (ringing), are **structured** rather than random (aligned with the 8 × 8 grid, so they depend on where the edge falls within a block) and vary with content. The result is a systematic, position-dependent bias, not averaging-friendly noise.

> [!ESTIMATE] Order of magnitude
> At typical "visually good" qualities (75–90) edge-position errors of several hundredths to a few tenths of a pixel are commonly reported, which can exceed the entire uncertainty budget of a precision gauge. Treat this as indicative only; if you must use lossy compression, measure the bias on calibrated targets with your encoder and settings.

> [!MISCONCEPTION] "JPEG quality 100 is lossless"
> Rounding of DCT coefficients and colour conversion remain, and 4:2:0 subsampling may be active. Lossless JPEG modes (T.81 lossless process, JPEG-LS, JPEG 2000 lossless) are different algorithms with poor tool support. Use PNG or TIFF.

### Engineering dossier: JPEG

| Aspect | Detail |
|---|---|
| What is it? | Lossy transform coder for continuous-tone 8-bit images (ITU-T T.81, 1992). |
| Why is it needed? | Reduce image size 10–20× for viewing, transmission and archiving of non-critical images. |
| Physical / mathematical principle | Energy compaction of the DCT + perceptual quantisation + entropy coding. |
| Internal operation | YCbCr → subsampling → 8 × 8 DCT → quantisation → zig-zag/RLE → Huffman. |
| Hardware involved | CPU (libjpeg-turbo, SIMD), GPU (nvJPEG), on-camera / SoC hardware encoders. |
| Algorithms / protocols | T.81 baseline/progressive; JFIF/EXIF containers; Motion-JPEG over UVC/RTSP. |
| Input representation | 8-bit gray or RGB pixels. |
| Output representation | Variable-length bitstream between SOI (FFD8) and EOI (FFD9) markers. |
| Interface to next component | File, HTTP response, MJPEG stream. |
| Key engineering parameters | Quality / quantisation tables, chroma subsampling, restart intervals, optimised Huffman, progressive. |
| Selection & configuration | Quality 85–95 and 4:4:4 if a human must judge fine detail; never for measurement input. |
| Common misconceptions | "Quality 100 = lossless"; "file size is proportional to megapixels" (it depends on content). |
| Limitations | 8-bit baseline, blocking/ringing, generation loss, no alpha. |
| Troubleshooting | Grid pattern in gradients → quality too low; colour fringes → subsampling; files much larger than expected → noisy image or high quality. |
| Industrial use | HMI thumbnails, remote viewing, NG-image archives for human review, MJPEG webcams. |

For estimating JPEG file sizes from a reference image (KB per megapixel), see [Image Size & Pixel Calculations](/learn/image-size).

```widget
calc:jpeg-size-estimate
```

## PNG internals

PNG (W3C Recommendation, third edition 2025; also ISO/IEC 15948) is a **lossless** format. It supports grayscale (1, 2, 4, 8, 16 bit), RGB (8, 16), palette, and both with alpha. File = 8-byte signature + chunks (`IHDR`, `PLTE`, `IDAT`…, `IEND`), each chunk carrying a CRC-32.

### Filtering: making the data predictable

Before compression each scanline is **filtered** — every byte is replaced by its difference from a prediction (modulo 256). A filter-type byte (0–4) is prepended to each row so the decoder knows which filter to undo. With a = byte to the left (same channel), b = byte above, c = byte above-left:

| Type | Name | Transmitted value |
|---|---|---|
| 0 | None | x |
| 1 | Sub | x − a |
| 2 | Up | x − b |
| 3 | Average | x − ⌊(a + b) / 2⌋ |
| 4 | Paeth | x − PaethPredictor(a, b, c) |

The **Paeth predictor** (Alan W. Paeth) chooses whichever neighbour is closest to the linear estimate p = a + b − c:

```text
p  = a + b - c
pa = |p - a|,  pb = |p - b|,  pc = |p - c|
if pa <= pb and pa <= pc: return a
elif pb <= pc:            return b
else:                     return c
```

> [!CALCULATED] Paeth example
> a = 100, b = 110, c = 105 → p = 105; pa = 5, pb = 5, pc = 0 → predictor = c = 105. If the actual value is 107 the stored residual is 2. In smooth regions residuals cluster around 0, which DEFLATE codes compactly.

Filters operate on **bytes**, not samples: in a 16-bit image the high and low bytes are predicted separately, and "left" means the corresponding byte of the previous pixel.

### DEFLATE: LZ77 plus Huffman

The filtered data is compressed with **DEFLATE** (RFC 1951) inside a zlib wrapper (RFC 1950, Adler-32 checksum):

1. **LZ77**: repeated byte strings are replaced by (length, distance) back-references into a sliding window of up to 32 KiB; lengths 3–258.
2. **Huffman coding** of literals, lengths and distances with fixed or per-block dynamic code tables.

The compression level (zlib 0–9) trades CPU time for size; it never affects image quality. For real-time saving use level 1–3: most of the gain at a fraction of the CPU cost.

### 16-bit PNG

16-bit samples are stored **big-endian** (most significant byte first), unlike camera buffers (little-endian). Libraries handle the swap, but hand-written writers often forget it, producing images whose high and low bytes are swapped (noise-like, extreme contrast). A 12-bit camera image saved as 16-bit PNG is lossless but the file does not record that only 12 bits are valid — optionally use the `sBIT` chunk to state the significant bits.

### Engineering dossier: PNG

| Aspect | Detail |
|---|---|
| What is it? | Lossless raster format with prediction filters and DEFLATE compression. |
| Why is it needed? | Bit-exact storage at smaller size than BMP/raw, universally readable. |
| Physical / mathematical principle | Spatial prediction removes correlation; LZ77 + Huffman removes remaining redundancy. |
| Internal operation | Per-row filter choice → zlib stream split across IDAT chunks → CRC per chunk. |
| Hardware involved | CPU (zlib, libpng, libspng, fpng); rarely hardware. |
| Algorithms / protocols | PNG spec (W3C), RFC 1950/1951. |
| Input representation | 1–16 bit gray / RGB / palette (+alpha). |
| Output representation | Chunked file, 16-bit big-endian. |
| Interface to next component | File or HTTP; browsers display natively. |
| Key engineering parameters | Bit depth, colour type, compression level, filter strategy, interlacing (Adam7, usually off). |
| Selection & configuration | 8 or 16 bit gray for inspection evidence; level 1–3 for speed; interlace off. |
| Common misconceptions | "PNG is slow" (at level 1 it is fast; level 9 is slow); "PNG keeps my metadata" (only what you write into text chunks). |
| Limitations | No multi-page, no float, ratio limited by noise, encoding much slower than raw write. |
| Troubleshooting | Byte-swapped 16-bit images → endianness; huge files → noisy content or filter None. |
| Industrial use | Defect evidence images, depth maps (16-bit), datasets for ML training, documentation. |

## TIFF internals

TIFF 6.0 (Adobe, 1992) is a tag-based container that can hold almost any raster data: 1–32-bit integers or IEEE floats (`SampleFormat`), any number of samples per pixel, strips or tiles, and multiple images.

* **Header (8 bytes)**: byte order `II` (0x49 0x49, little-endian) or `MM` (big-endian), the magic number 42, and the offset of the first **IFD** (image file directory).
* **IFD**: a count followed by 12-byte entries (tag, type, count, value or offset), then the offset of the **next IFD** — this chain is how TIFF stores **multi-page** images (stacks, multi-exposure sequences, focus series).
* Important tags: `ImageWidth` (256), `ImageLength` (257), `BitsPerSample` (258), `Compression` (259), `PhotometricInterpretation` (262), `StripOffsets` (273), `SamplesPerPixel` (277), `RowsPerStrip` (278), `StripByteCounts` (279), `XResolution`/`YResolution` (282/283), `SampleFormat` (339).
* **Compression options** (tag 259): 1 = none, 5 = LZW, 8 = Deflate (Adobe), 32773 = PackBits, 7 = JPEG (lossy), plus CCITT fax modes for bi-level images. Predictor tag (317) value 2 = horizontal differencing improves LZW/Deflate on continuous-tone data.
* **Size limit**: classic TIFF uses 32-bit offsets → maximum 4 GiB per file. **BigTIFF** uses 64-bit offsets for larger stacks.
* **Custom tags** (private tag numbers ≥ 32768) can carry exposure, gain, calibration and timestamp — ideal for traceable evidence images.

TIFF's flexibility is also its weakness: not every reader supports every combination (tiles, 12-bit, float, JPEG-in-TIFF). For interchange, stick to uncompressed or Deflate/LZW, strips, 8/16-bit integer.

## WebP, BMP and RAW

**WebP** (RFC 9649) has a lossy mode based on VP8 intra-frame coding (16 × 16 macroblocks, 4 × 4 integer transform, prediction, 4:2:0 chroma) and a separate **lossless** mode (VP8L: spatial predictors, colour cache, LZ77 + Huffman). It supports alpha and animation but only **8 bits per channel** and at most 16383 × 16383 pixels. Lossy WebP typically reaches somewhat smaller files than JPEG at similar perceived quality (estimate; content-dependent), which makes it attractive for web dashboards, but it is no better than JPEG for metrology.

**BMP** (Windows DIB) is essentially an uncompressed dump with a 14-byte file header and a 40-byte `BITMAPINFOHEADER` (54 bytes total for 24-bit; 8-bit grayscale additionally needs a 1024-byte palette, so the pixel data starts at offset 1078). Rows are **4-byte aligned**, stored **bottom-up** when the height field is positive, colour order **BGR**. Fast to write, no compression worth mentioning, 8-bit only in practice.

**RAW** is not a format. It denotes pixel data straight from the sensor/camera, without demosaicing or other processing, typically saved as a headerless dump (`.raw`, `.bin`) whose interpretation requires the pixel format, width, height, stride and offset. Consumer camera RAW files (CR3, NEF, ARW) and Adobe DNG (TIFF-based) are containers for such data with extensive metadata. In machine vision the safest raw archive is a 16-bit TIFF (or `Mono12p` dump + JSON descriptor) together with the camera settings.

## Use-case recommendations

| Purpose | Recommended | Avoid | Reasoning |
|---|---|---|---|
| Inline inspection (processing in memory) | Native pixel format, no file | Any file round-trip | File encoding costs CPU/latency and adds nothing |
| Dimensional measurement / sub-pixel | Mono8/12/16 raw buffer, PNG or uncompressed/Deflate TIFF | JPEG, WebP lossy, YUV 4:2:0 | Lossy artefacts bias edge positions |
| Colour measurement | Bayer raw (12-bit) or RGB16 TIFF + calibration | JPEG, 4:2:0 YUV | Subsampling and gamma destroy colorimetry |
| Debugging acquisition / SDK issues | Raw dump + descriptor (W, H, format, stride, offset) | Converted formats | Conversions can hide or create the bug |
| NG-image archive for human review | JPEG quality 85–95 or lossy WebP | Uncompressed | 10–20× less storage; humans tolerate artefacts |
| Long-term traceable evidence | 16-bit PNG or TIFF with metadata tags | JPEG | Bit-exact, self-describing, open standards |
| Depth maps | 16-bit PNG / TIFF, float TIFF | JPEG, 8-bit | Values are geometry |
| ML training datasets | PNG (or JPEG if production images are JPEG) | Mixing formats between train and deploy | Compression artefacts are learnable features |
| Real-time remote viewing | MJPEG / H.264 / H.265 stream | Raw over WAN | Bandwidth; latency of key frames |
| High-speed recording to disk | Raw/packed container files (sequence or AVI-style), optional fast lossless | Per-frame PNG at high level | Encoding CPU and many-small-files overhead |

> [!MISCONCEPTION] "A 5 MP JPEG is 5 MB"
> Megapixels count pixels, not bytes. A 5 MP image is 5 MB only as uncompressed Mono8; as RGB8 it is 15 MB; as a JPEG it might be anywhere between roughly 0.3 and 3 MB depending on content and quality. See [Image Size & Pixel Calculations](/learn/image-size).

> [!TIP] On-camera compression
> Some industrial cameras offer lossless or lossy compression in the camera to raise frame rates over GigE or USB. The achievable rate then depends on image content, so throughput is no longer deterministic — design with the worst-case (least compressible) image, and check whether your SDK decodes the vendor format. See [Camera Bandwidth Calculations](/learn/bandwidth) and [Image Recording & Storage Calculations](/learn/storage).

## Summary

* Pixel formats (PFNC names) define sample encoding in a buffer; file formats add header, metadata and optional compression.
* Size of uncompressed pixel formats is fixed by stored bits per pixel: 8 (Mono8, Bayer8), 10/12 (packed), 16 (unpacked 10/12/16-bit), 24 (RGB8), 48 (RGB16), 16 / 12 average (YCbCr 4:2:2 / 4:2:0).
* Packing removes unused bits (fixed, lossless); compression removes redundancy (variable, lossless or lossy).
* Lossless compression is limited by sensor noise; typical camera images compress only about 1.3–2.5:1.
* JPEG: YCbCr → chroma subsampling → 8 × 8 DCT → quantisation (the main loss, scaled by quality) → zig-zag, RLE, Huffman. Artefacts: blocking, ringing, colour bleeding. Not for sub-pixel metrology.
* PNG: per-row filters (None, Sub, Up, Average, Paeth) + DEFLATE (LZ77 + Huffman); lossless, up to 16-bit (big-endian).
* TIFF: tagged, multi-page, 1–32-bit integer/float, many compression options; 4 GiB limit unless BigTIFF.
* Choose formats by purpose: raw/PNG/TIFF for measurement and evidence, JPEG/WebP for human viewing, raw dumps with descriptors for debugging.

## Revision questions

1. Explain the difference between a pixel format and a file format, with one example each.
2. How many bytes do 1000 × 1000 pixels occupy in Mono12, Mono12p, BayerRG10p, RGB8 and YCbCr422_8?
3. Why is bit packing not considered compression?
4. Which two stages of baseline JPEG discard information?
5. Compute the DC coefficient of an 8 × 8 block in which every pixel equals 140.
6. Using the libjpeg convention, what is the quantisation divisor for the (0,0) luminance coefficient at quality 75?
7. Why does JPEG quality 100 still not give a lossless image?
8. Give the Paeth predictor for a = 50, b = 60, c = 40.
9. Why does sensor noise limit the achievable lossless compression ratio?
10. In which byte order does PNG store 16-bit samples, and what goes wrong if a writer ignores this?
11. Which file format would you choose for (a) depth maps, (b) human-review NG archives, (c) multi-page focus stacks?
12. Why is JPEG unsuitable as input to sub-pixel edge measurement?
