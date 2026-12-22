Every downstream engineering decision in a vision system — which interface, how many cameras per PC, how much RAM for buffers, how many terabytes of disk, how long a recording lasts — starts with one number: **how many bytes is one image?** This module derives that number from first principles and makes you fluent in the units around it. Most real-world sizing mistakes are not hard physics; they are a factor of 8 (bits vs bytes), a factor of 1.0486 (MB vs MiB), a factor of 1.6 (packed vs unpacked 10-bit), or a factor of 3 (Bayer vs RGB) applied in the wrong place.

The calculation chain you will build is:

$$
\text{pixels} = W \times H \;\rightarrow\; \text{bits} = \text{pixels} \times \text{bpp} \;\rightarrow\; \text{bytes} = \frac{\text{bits}}{8} \;\rightarrow\; \text{MB} = \frac{\text{bytes}}{10^{6}}
$$

and its reverse. Prerequisite concepts (pixel buffers, stride, packing) are in [Digital Image Memory Architecture](/learn/image-memory); file formats and compression internals are in [Image Formats & Compression](/learn/formats-compression).

## Pixels, resolution and megapixels

### Engineering dossier: resolution and megapixels

| Aspect | Detail |
|---|---|
| What is it? | Resolution = the pixel grid dimensions $W \times H$ (columns × rows). Megapixels (MP) = $W \cdot H / 10^{6}$. |
| Why is it needed? | Pixel count multiplies into every size, bandwidth and storage figure. It also sets spatial sampling (mm per pixel) — see [Camera & Lens Engineering Calculations](/learn/optical-calculations). |
| Physical / mathematical principle | One photosite on the sensor → one sample in the image (for Bayer sensors, one colour sample per site). Pixel count is a pure product of two integers. |
| Internal operation | The sensor reads $H$ rows of $W$ photosites; ROI or binning changes the *delivered* $W$ and $H$. |
| Hardware involved | Image sensor array, ROI logic in the sensor/FPGA, binning/decimation logic. |
| Algorithms / protocols | GenICam SFNC features `Width`, `Height`, `OffsetX`, `OffsetY`, `BinningHorizontal`, `DecimationVertical`. |
| Input representation | Sensor geometry (active pixels), configured ROI. |
| Output representation | An integer pixel count; MP is a convenience unit (decimal: 1 MP = 1,000,000 px). |
| Interface to next component | Pixel count × bits per pixel → frame size (bytes) → bandwidth and storage. |
| Key engineering parameters | $W$, $H$, active vs total pixels, ROI, binning factor. |
| Selection & configuration | Choose the smallest ROI that covers the field of view with margin; every removed row saves bytes and usually time. |
| Common misconceptions | "MP is a binary unit" (it is not, 1 MP = $10^6$ px); "a 5 MP camera always delivers 5 MP" (ROI/binning change it); "MP measures image quality" (it measures sample count only). |
| Limitations | MP hides aspect ratio — 2448×2048 and 2592×1944 are both ≈ 5 MP but fit different fields of view. |
| Troubleshooting | If a computed size is off by a few %, check whether the datasheet "5 MP" is rounded (2448×2048 = 5.0135 MP). |
| Industrial use | Sensor selection, line-rate planning, sizing buffers in acquisition software. |

### From resolution to megapixels

$$
N_{px} = W \times H, \qquad \text{MP} = \frac{W \times H}{10^{6}}
$$

| Resolution | Pixel count | MP (decimal) | Typical name |
|---|---|---|---|
| 640 × 480 | 307,200 | 0.307 | VGA |
| 1280 × 1024 | 1,310,720 | 1.311 | 1.3 MP / SXGA |
| 1920 × 1080 | 2,073,600 | 2.074 | 2 MP / Full HD |
| 1920 × 1200 | 2,304,000 | 2.304 | 2.3 MP (e.g. IMX174/IMX249 class) |
| 2448 × 2048 | 5,013,504 | 5.014 | 5 MP (e.g. IMX250/IMX264 class) |
| 4096 × 3000 | 12,288,000 | 12.288 | 12 MP (e.g. IMX304 class) |
| 5472 × 3648 | 19,961,856 | 19.962 | 20 MP (e.g. IMX183 class) |

> [!CALCULATED] All rows
> Pixel counts are exact integer products; MP is the pixel count divided by $10^6$ and rounded to 3 decimals. Sensor names are indicative of the resolution class only — confirm actual dimensions in the camera datasheet.

```widget
calc:resolution-to-mp
```

```widget
calc:pixel-count
```

> [!MISCONCEPTION] "Megapixel uses 1024 × 1024"
> Mega in "megapixel" is the SI prefix: $10^{6}$. A 1024 × 1024 sensor is 1.048576 MP, not "1 MP exactly". Binary prefixes (Ki, Mi, Gi) apply to *bytes* in memory, and even then only when explicitly written as KiB/MiB/GiB.

## Bits, bytes and pixel depth

A **bit** is one binary digit. A **byte** is 8 bits — always, in every modern system. Image data has three distinct "depth" numbers that are frequently confused:

| Quantity | Meaning | Example (Mono12 unpacked) |
|---|---|---|
| ADC / valid bit depth | Meaningful bits per sample produced by the ADC/pipeline | 12 bits |
| Bits per channel (container) | Storage bits allocated per sample | 16 bits |
| Channels per pixel | Samples per pixel (mono/Bayer = 1, RGB = 3, RGBA = 4) | 1 |
| Bits per pixel (bpp) | Container bits × channels (averaged for packed/subsampled) | 16 bpp |
| Bytes per pixel (Bpp) | bpp / 8 (may be fractional for packed formats) | 2 B/px |

$$
\text{bpp} = \text{bits per channel (stored)} \times \text{channels}, \qquad \text{bytes per pixel} = \frac{\text{bpp}}{8}
$$

### Engineering dossier: bits per pixel

| Aspect | Detail |
|---|---|
| What is it? | The average number of *stored* bits each pixel consumes in a buffer or on a link. |
| Why is it needed? | It is the only format-dependent factor in frame size, bandwidth and storage equations. |
| Physical / mathematical principle | An $N$-bit ADC produces $2^N$ levels; storing it needs at least $N$ bits, but byte-oriented hardware often allocates a power-of-two container. |
| Internal operation | The camera FPGA either packs samples tightly (10 or 12 bits) or pads them into 16-bit words before transmission. |
| Hardware involved | ADC, camera FPGA packer, interface MAC, host DMA. |
| Algorithms / protocols | GenICam PFNC names encode it: `Mono12` (16-bit container), `Mono12p` (12 bits packed), `RGB8` (3 × 8 = 24 bpp). |
| Input representation | ADC codes of $N$ valid bits. |
| Output representation | Byte stream whose length is $N_{px} \cdot \text{bpp} / 8$. |
| Interface to next component | Host software must unpack/shift to work on 16-bit integers. |
| Key engineering parameters | Valid bits, container bits, channels, packing scheme. |
| Selection & configuration | Use 8 bits unless the application needs more grey levels; if >8, prefer packed formats on bandwidth-limited links. |
| Common misconceptions | "Mono12 = 1.5 bytes per pixel" — only `Mono12p`/`Mono12Packed` are 1.5 B/px; plain `Mono12` is 2 B/px. |
| Limitations | Packed formats cost CPU to unpack and are not directly usable by most image libraries. |
| Troubleshooting | If received frame size is 1.333× (16/12) bigger than expected, the camera is sending unpacked 12-bit. |
| Industrial use | Choosing `Mono8` vs `Mono12p` vs `Mono16` for metrology vs throughput. |

### Bits and bytes per pixel by format

| Pixel format (PFNC) | Valid bits | Channels | Stored bpp | Bytes/px | Bytes per MP |
|---|---|---|---|---|---|
| `Mono8` | 8 | 1 | 8 | 1 | 1,000,000 |
| `BayerRG8` | 8 | 1 | 8 | 1 | 1,000,000 |
| `Mono10p` / `BayerRG10p` | 10 | 1 | 10 | 1.25 | 1,250,000 |
| `Mono10` / `BayerRG10` (16-bit container) | 10 | 1 | 16 | 2 | 2,000,000 |
| `Mono12p` / `BayerRG12p` | 12 | 1 | 12 | 1.5 | 1,500,000 |
| `Mono12` / `BayerRG12` (16-bit container) | 12 | 1 | 16 | 2 | 2,000,000 |
| `Mono16` / `BayerRG16` | 16 | 1 | 16 | 2 | 2,000,000 |
| `YCbCr422_8` (YUV 4:2:2) | 8 | 2 (avg) | 16 | 2 | 2,000,000 |
| `YCbCr420_8` (NV12 / I420) | 8 | 1.5 (avg) | 12 | 1.5 | 1,500,000 |
| `RGB8` / `BGR8` ("RGB24") | 8 | 3 | 24 | 3 | 3,000,000 |
| `RGBa8` ("RGBA32") | 8 | 4 | 32 | 4 | 4,000,000 |
| `RGB16` ("RGB48") | 16 | 3 | 48 | 6 | 6,000,000 |
| `Coord3D_C16` (depth "Z16") | 16 | 1 | 16 | 2 | 2,000,000 |

```widget
diagram:m13-format-size-bars
```

> [!NOTE] Naming
> "RGB24", "RGB48", "RAW10", "RAW12" are informal names. GenICam PFNC names (`RGB8`, `RGB16`, `BayerRG10p`, `BayerRG12p`) count **bits per channel**, not per pixel: `RGB8` is 24 bpp. MIPI CSI-2 "RAW10/RAW12" are 10/12-bit packed but with a *different byte layout* from PFNC `p` formats (see [Digital Image Memory Architecture](/learn/image-memory)). Same size, different decoding.

### Converting between bits and bytes

$$
\text{bytes} = \frac{\text{bits}}{8}, \qquad \text{bits} = 8 \times \text{bytes}
$$

The symbol convention used everywhere in VisionLab:

| Symbol | Meaning | Value |
|---|---|---|
| b, bit | bit | 1 bit |
| B | byte | 8 bit |
| Mb, Mbit | megabit | $10^{6}$ bit |
| MB | megabyte (decimal) | $10^{6}$ B = $8 \times 10^{6}$ bit |
| Gb, Gbit | gigabit | $10^{9}$ bit |
| GB | gigabyte (decimal) | $10^{9}$ B = $8 \times 10^{9}$ bit |
| MiB | mebibyte (binary) | $2^{20}$ B = 1,048,576 B |
| GiB | gibibyte (binary) | $2^{30}$ B = 1,073,741,824 B |

> [!MISCONCEPTION] "A 1 Gbit/s link moves 1 GB per second"
> 1 Gbit/s ÷ 8 = **125 MB/s**, before any protocol overhead. Network and interface rates are quoted in **bits per second** (lowercase b); file and memory sizes are quoted in **bytes** (uppercase B). Mixing them gives an error of exactly 8×.

## Decimal and binary units

Two prefix systems coexist:

- **SI (decimal) prefixes**: k = $10^{3}$, M = $10^{6}$, G = $10^{9}$, T = $10^{12}$. Used by disk manufacturers, network/interface line rates, and by VisionLab for KB/MB/GB/TB.
- **IEC binary prefixes** (IEC 80000-13): Ki = $2^{10}$, Mi = $2^{20}$, Gi = $2^{30}$, Ti = $2^{40}$. Used for RAM sizes and by some operating systems (Windows Explorer shows binary values but labels them "KB/MB/GB" — a historic mislabelling).

> [!VERIFIED] IEC binary prefixes
> The prefixes kibi (Ki), mebi (Mi), gibi (Gi), tebi (Ti) denote $2^{10}$, $2^{20}$, $2^{30}$, $2^{40}$ and were adopted by the IEC in 1998, now in IEC 80000-13. See NIST: [Prefixes for binary multiples](https://physics.nist.gov/cuu/Units/binary.html).

### Exact conversion factors

| Pair | Binary unit in bytes | Decimal unit in bytes | Ratio binary/decimal | Difference |
|---|---|---|---|---|
| KiB vs KB | 1,024 | 1,000 | 1.024 | 2.40 % |
| MiB vs MB | 1,048,576 | 1,000,000 | 1.048576 | **4.86 %** |
| GiB vs GB | 1,073,741,824 | 1,000,000,000 | 1.073741824 | **7.37 %** |
| TiB vs TB | 1,099,511,627,776 | 1,000,000,000,000 | 1.099511627776 | **9.95 %** |

> [!CALCULATED] Conversion formulas
> $\text{MiB} = \text{MB} \times 10^{6} / 2^{20} = \text{MB} \times 0.953674$
>
> $\text{GiB} = \text{GB} \times 0.931323$, $\quad \text{TiB} = \text{TB} \times 0.909495$
>
> So a "1 TB" drive holds 0.9095 TiB, which an OS that reports binary units shows as "931 GB" (really 931.32 GiB).

The difference grows with each prefix step because each step multiplies the error by another 1.024: $1.024^{2} = 1.0486$, $1.024^{3} = 1.0737$, $1.024^{4} = 1.0995$.

> [!WARNING] Where the difference bites
> At terabyte scale the 9.95 % gap is the difference between a storage plan that fits and one that fills the array a few days early. Always state which system you use; in specs and reports write MiB/GiB/TiB explicitly when you mean binary.

### MB vs Mb and GB vs Gb

These differ by **8×** (bits vs bytes), not by 1.0486×:

- 1 MB = 8 Mb; 1 GB = 8 Gb.
- 100 MB/s = 800 Mbit/s = 0.8 Gbit/s.
- 5 Gbit/s ÷ 8 = 625 MB/s (nominal, before encoding/protocol — see [Camera Bandwidth Calculations](/learn/bandwidth)).

When a calculation chain combines both errors — bits vs bytes *and* decimal vs binary — expect a factor of $8 \times 1.048576 = 8.389$ between "MiB" and "Mbit".

## Frame size calculation

### Engineering dossier: frame size

| Aspect | Detail |
|---|---|
| What is it? | The number of bytes needed to hold one complete image in a given pixel format. |
| Why is it needed? | Frame size × fps = bandwidth; frame size × count = storage; frame size × buffer count = RAM. |
| Physical / mathematical principle | $S = W \cdot H \cdot \text{bpp} / 8$ plus any padding and metadata. |
| Internal operation | Camera packs pixels into a payload; host allocates buffers of `PayloadSize` bytes; drivers may add row alignment. |
| Hardware involved | Camera frame buffer, interface, host RAM (DMA buffers). |
| Algorithms / protocols | GenICam `PayloadSize` register reports the bytes per frame the camera will send (incl. chunk data). |
| Input representation | $W$, $H$, pixel format, alignment, metadata size. |
| Output representation | Bytes (and MB/MiB for reporting). |
| Interface to next component | Bandwidth calculator, storage calculator, buffer allocation. |
| Key engineering parameters | Width, height, bpp, row alignment, chunk/metadata bytes. |
| Selection & configuration | Read `PayloadSize` from the camera rather than computing it when allocating buffers — it includes vendor-specific extras. |
| Common misconceptions | "Frame size in RAM = frame size on the wire" (padding/stride and unpacking can change it); "JPEG file size = raw size". |
| Limitations | Compressed formats have content-dependent size — only estimates are possible. |
| Troubleshooting | Buffer-too-small errors after a pixel-format change: re-read `PayloadSize` and re-allocate buffers. |
| Industrial use | Every acquisition application allocates buffers from this number. |

### The core equation

$$
S_{\text{bytes}} = \frac{W \times H \times \text{bpp}}{8} \;(+\; \text{row padding}) \;(+\; \text{metadata})
$$

With row alignment to $A$ bytes the stride is

$$
\text{stride} = A \left\lceil \frac{\lceil W \cdot \text{bpp}/8 \rceil}{A} \right\rceil, \qquad S = \text{stride} \times H
$$

```widget
calc:raw-image-size
```

> [!ASSUMPTION] Assumptions used in all worked examples below
> 1. No row padding (stride = $W \times$ bytes per pixel).
> 2. No metadata, chunk data, file headers or EXIF.
> 3. Decimal units: 1 KB = $10^{3}$ B, 1 MB = $10^{6}$ B; binary values shown separately as MiB ($2^{20}$ B).
> 4. Packed formats (10p, 12p) are packed continuously across the whole frame (the frame pixel count is a multiple of 4 or 2, so no partial bytes occur).
> 5. Unpacked 10/12-bit data uses a 16-bit container (2 bytes per sample).

### Worked example 1: a 1000 × 1000 image in seven formats

Pixel count: $1000 \times 1000 = 1{,}000{,}000$ px = 1.000 MP.

| Format | bpp | Bytes = px × bpp / 8 | MB (decimal) | MiB (binary) |
|---|---|---|---|---|
| Mono8 | 8 | 1,000,000 | 1.000 | 0.9537 |
| BayerRG8 | 8 | 1,000,000 | 1.000 | 0.9537 |
| BayerRG10 packed (`BayerRG10p`) | 10 | 1,250,000 | 1.250 | 1.1921 |
| BayerRG12 packed (`BayerRG12p`) | 12 | 1,500,000 | 1.500 | 1.4305 |
| BayerRG12 unpacked (16-bit container) | 16 | 2,000,000 | 2.000 | 1.9073 |
| RGB24 (`RGB8`) | 24 | 3,000,000 | 3.000 | 2.8610 |
| RGB48 (`RGB16`) | 48 | 6,000,000 | 6.000 | 5.7220 |

> [!CALCULATED] Arithmetic
> - Mono8: $10^{6} \times 8 / 8 = 1{,}000{,}000$ B; $1{,}000{,}000 / 1{,}048{,}576 = 0.953674$ MiB.
> - BayerRG10p: $10^{6} \times 10 / 8 = 1{,}250{,}000$ B (4 pixels → 5 bytes); $/1{,}048{,}576 = 1.192093$ MiB.
> - BayerRG12p: $10^{6} \times 12 / 8 = 1{,}500{,}000$ B (2 pixels → 3 bytes); $= 1.430511$ MiB.
> - BayerRG12 unpacked: $10^{6} \times 2 = 2{,}000{,}000$ B; $= 1.907349$ MiB.
> - RGB24: $10^{6} \times 3 = 3{,}000{,}000$ B; $= 2.861023$ MiB.
> - RGB48: $10^{6} \times 6 = 6{,}000{,}000$ B; $= 5.722046$ MiB.

Observations an engineer should internalise:

1. **Bayer8 = Mono8 in size.** A Bayer sensor delivers one sample per photosite; colour is reconstructed later. Sending `BayerRG8` instead of `RGB8` cuts the frame (and the link load) by 3×.
2. **Unpacked 12-bit wastes 25 % of the bytes** ($4/16$ of each container is zero); unpacked 10-bit wastes 37.5 % ($6/16$).
3. **RGB48 is 6× Mono8** — rarely justified unless you are doing radiometric colour work.

```widget
calc:packed-vs-unpacked
```

### Worked example 2: 1600 × 720

Pixel count: $1600 \times 720 = 1{,}152{,}000$ px = 1.152 MP.

| Format | Bytes | MB | MiB |
|---|---|---|---|
| Mono8 | $1{,}152{,}000 \times 1 = 1{,}152{,}000$ | 1.152 | $1{,}152{,}000 / 1{,}048{,}576 = 1.0986$ |
| RGB24 | $1{,}152{,}000 \times 3 = 3{,}456{,}000$ | 3.456 | $3{,}456{,}000 / 1{,}048{,}576 = 3.2959$ |

> [!CALCULATED] Check
> $1.152 \times 0.953674 = 1.09863$ MiB ✓; $3.456 \times 0.953674 = 3.29590$ MiB ✓. The MiB figures are 4.6 % smaller *numbers* because each MiB is 4.86 % *larger* (1/1.048576 = 0.953674).

### Row padding changes the answer

If a driver aligns each row to 4 bytes and the width is not a multiple of 4 in bytes, the frame grows. Example: 1001 × 1000 Mono8 with 4-byte alignment: row bytes = 1001, stride = $4 \lceil 1001/4 \rceil = 1004$, frame = $1004 \times 1000 = 1{,}004{,}000$ B instead of 1,001,000 B (+0.3 %). With RGB24, 1001 × 3 = 3003 → stride 3004. Small for big images, but **fatal if you index memory with $W \times$ Bpp instead of the stride** — every row drifts by the padding and the image shears. Details in [Digital Image Memory Architecture](/learn/image-memory).

### Packed RAW10 and RAW12 at row level

Packing operates on groups: 4 pixels → 5 bytes (10-bit), 2 pixels → 3 bytes (12-bit). If the width is not a multiple of the group size the last group of each row is partial; most cameras either restrict `Width` to multiples of 4/8/16 or pad the row to a whole byte or group. Example: width 1002 in 10-bit packed: $1002 \times 10 / 8 = 1252.5$ bytes → at least 1253 bytes per row if rows start on byte boundaries (VisionLab's `rowBytes()` uses $\lceil W \cdot \text{bpp} / 8 \rceil$). MIPI CSI-2 receivers typically require widths that keep line lengths aligned — check the SoC reference manual.

## Megabytes back to megapixels

When the pixel format is known, the reverse is a single division:

$$
N_{px} = \frac{S_{\text{bytes}} \times 8}{\text{bpp}}, \qquad \text{MP} = \frac{S_{\text{bytes}}}{\text{bytes per pixel} \times 10^{6}}
$$

```widget
calc:mb-to-mp
```

> [!EXAMPLE] Reverse calculations
> - A raw `Mono12p` frame of 12.0 MB: $12 \times 10^{6} / 1.5 = 8{,}000{,}000$ px = 8 MP.
> - A raw `RGB8` buffer of 6.220800 MB: $6{,}220{,}800 / 3 = 2{,}073{,}600$ px = 1920 × 1080.
> - A `Mono16` buffer of 10 MiB: $10 \times 1{,}048{,}576 / 2 = 5{,}242{,}880$ px = 5.243 MP (note the binary input).

> [!WARNING] Reverse only works for uncompressed data
> A 2 MB JPEG does **not** tell you the resolution: its size depends on content and quality. For compressed files read the header (JPEG SOF marker, PNG IHDR, TIFF ImageWidth/ImageLength tags).

```widget
calc:mp-to-mb
```

## Compression ratio and percentage

### Engineering dossier: compression metrics

| Aspect | Detail |
|---|---|
| What is it? | Numbers describing how much smaller an encoded image is than its uncompressed representation. |
| Why is it needed? | Storage and bandwidth planning for compressed streams; comparing encoders and quality settings. |
| Physical / mathematical principle | Information theory: compressible size is bounded by the entropy of the source; noise is incompressible. |
| Internal operation | Ratio = uncompressed / compressed; space saving = 1 − compressed / uncompressed. |
| Hardware involved | Camera-side JPEG/H.264 encoders, host CPU/GPU encoders. |
| Algorithms / protocols | JPEG (DCT, lossy), PNG/DEFLATE (lossless), TIFF-LZW, lossless JPEG-LS, vendor lossless compression in GigE Vision/GenDC streams. |
| Input representation | Uncompressed size (must state the reference format!) and compressed file size. |
| Output representation | Ratio "20.8:1", percentage "95.2 % smaller", bits per pixel "1.16 bpp", KB/MP "144 KB/MP". |
| Interface to next component | Storage/bandwidth calculators use compressed size per frame. |
| Key engineering parameters | Reference format, quality factor, chroma subsampling, image content. |
| Selection & configuration | Measure on *your* images at *your* quality settings; never use a vendor's marketing ratio. |
| Common misconceptions | Quoting a ratio without its reference (vs RGB24? vs Mono8? vs Bayer RAW?). |
| Limitations | Size varies frame-to-frame with content; worst-case frames (noise, texture) set the budget. |
| Troubleshooting | Storage filling faster than planned → measure actual mean and P99 compressed size per frame. |
| Industrial use | Archive sizing, remote monitoring streams, cloud upload budgets. |

$$
\text{CR} = \frac{S_{\text{uncompressed}}}{S_{\text{compressed}}}, \qquad
\text{space saving} = \left(1 - \frac{S_{\text{compressed}}}{S_{\text{uncompressed}}}\right) \times 100\,\%
$$

$$
\text{bits per pixel (compressed)} = \frac{8\, S_{\text{compressed}}}{N_{px}}
$$

| Ratio | Compressed size as % of original | Space saving |
|---|---|---|
| 2:1 | 50 % | 50 % |
| 4:1 | 25 % | 75 % |
| 10:1 | 10 % | 90 % |
| 20:1 | 5 % | 95 % |
| 50:1 | 2 % | 98 % |

```widget
calc:compression-ratio
```

```widget
calc:compression-percentage
```

> [!MISCONCEPTION] "Compressed by 95 %" vs "compressed to 95 %"
> "Compressed **by** 95 %" means the file is 5 % of the original (20:1). "Compressed **to** 95 %" means it is 95 % of the original (1.05:1). Always write the ratio as well.

> [!ESTIMATE] Typical lossless ratios for machine-vision images
> Lossless compression (PNG, TIFF-LZW/Deflate, JPEG-LS) of real industrial images typically gives roughly 1.3:1 to 3:1 — strongly dependent on noise and texture. Sensor noise in the low bits limits it: a 12-bit image with 2–3 bits of noise cannot compress losslessly beyond roughly 12 / (noise bits + structure bits). Treat these figures as indicative only; measure on your own data.

## KB per megapixel and compressed size estimation

For lossy formats the useful planning metric is **KB per megapixel** (KB/MP), equivalently compressed bits per pixel:

$$
\text{KB/MP} = \frac{S_{\text{KB}}}{\text{MP}}, \qquad 1 \text{ bpp} = \frac{10^{6} \text{ px} \times 1 \text{ bit}}{8 \times 10^{3}} = 125 \text{ KB/MP}
$$

Given a reference image compressed with the same encoder and settings, a new image's size is estimated by scaling with pixel count:

$$
\hat{S}_{\text{target}} = \text{KB/MP}_{\text{ref}} \times \text{MP}_{\text{target}}
$$

```widget
calc:kb-per-mp
```

### Worked example 3: estimating a 20 MP JPEG from a reference

A reference JPEG is 1000 × 444 pixels and 64.1 KB on disk.

**Step 1 — reference pixel count.** $1000 \times 444 = 444{,}000$ px = 0.444 MP.

**Step 2 — KB per MP.**

$$
\frac{64.1 \text{ KB}}{0.444 \text{ MP}} = 144.37 \text{ KB/MP}
$$

**Step 3 — scale to 20 MP.**

$$
144.37 \times 20 = 2{,}887.4 \text{ KB} \approx 2.89 \text{ MB} \;(\approx 2.75 \text{ MiB})
$$

**Step 4 — compression ratio of the reference against RGB24.** Uncompressed RGB24: $444{,}000 \times 3 = 1{,}332{,}000$ B. Compressed: $64.1 \text{ KB} = 64{,}100$ B.

$$
\text{CR} = \frac{1{,}332{,}000}{64{,}100} = 20.78 \approx 20.8:1, \qquad \text{space saving} = 1 - \frac{64{,}100}{1{,}332{,}000} = 95.19\,\%
$$

Equivalent compressed bit rate: $64{,}100 \times 8 / 444{,}000 = 1.155$ bits per pixel (vs 24 bpp uncompressed).

> [!CALCULATED] Cross-check
> 20 MP RGB24 uncompressed = $20 \times 10^{6} \times 3 = 60$ MB. $60 \text{ MB} / 20.78 = 2.887$ MB ✓ — identical to Step 3, as it must be, because scaling KB/MP is the same as assuming a constant compression ratio. Binary: $2{,}887{,}400 / 1{,}048{,}576 = 2.754$ MiB.

```widget
calc:jpeg-size-estimate
```

### Why this is only an estimate

The KB/MP method assumes the target image compresses **exactly as well** as the reference. In reality the following all change the result, often by more than 2×:

1. **Content entropy.** JPEG spends bits on high-frequency detail. A blank conveyor belt compresses to a fraction of the size of a textured PCB or a cluttered bin-picking scene.
2. **Noise.** Sensor shot noise and read noise are high-frequency and random; high gain or dim illumination can double the file size at constant quality.
3. **Quality setting.** The quantisation tables scale with quality; quality 95 vs 75 can differ by 2–3× in size.
4. **Chroma subsampling.** 4:2:0 vs 4:4:4 changes the number of chroma samples by 2×, typically 20–40 % in file size.
5. **Encoder implementation.** libjpeg-turbo, mozjpeg, camera hardware encoders and optimised Huffman tables vs default tables give different sizes at the "same" quality.
6. **Metadata and headers.** EXIF, ICC profiles and thumbnails add a roughly fixed few kB to tens of kB per file — significant for small images, negligible for 20 MP. Our 64.1 KB reference includes its header; scaling it by 45× also scales the header, a small overestimate.
7. **Resolution scaling of detail.** A higher-resolution image of the *same scene* has smoother content per pixel (each pixel covers less of the scene), so it often compresses to *fewer* KB/MP. A higher-resolution image of a *larger* scene (more objects) keeps similar KB/MP. The reference must represent the same kind of content at the same sampling.

> [!ESTIMATE] Rough JPEG density ranges
> For natural/industrial imagery with 4:2:0 subsampling, quality ≈75–85 typically lands around 1–3 bpp (≈125–375 KB/MP); quality ≈95 can exceed 4 bpp (≈500 KB/MP). Greyscale JPEG is smaller because there are no chroma components. These are rules of thumb only — always measure on representative images and size storage for the high percentiles, not the mean.

> [!MISCONCEPTION] "A 5 MP JPEG is 5 MB"
> A 5 MP image is 5 MB only as **uncompressed Mono8** (or Bayer8). As RGB24 it is 15 MB raw; as a JPEG it might be 0.5–2 MB depending on content and quality. Pixel count and file size are linked only through the pixel format and, for compressed files, the content.

## Pixel format comparison at common resolutions

Bytes per frame (decimal MB, no padding, no metadata):

| Resolution | MP | Mono8 / Bayer8 | 10p | 12p | 16-bit / unpacked 10–12 | RGB24 | RGB48 |
|---|---|---|---|---|---|---|---|
| 640 × 480 | 0.307 | 0.307 | 0.384 | 0.461 | 0.614 | 0.922 | 1.843 |
| 1920 × 1080 | 2.074 | 2.074 | 2.592 | 3.110 | 4.147 | 6.221 | 12.442 |
| 1920 × 1200 | 2.304 | 2.304 | 2.880 | 3.456 | 4.608 | 6.912 | 13.824 |
| 2448 × 2048 | 5.014 | 5.014 | 6.267 | 7.520 | 10.027 | 15.041 | 30.081 |
| 4096 × 3000 | 12.288 | 12.288 | 15.360 | 18.432 | 24.576 | 36.864 | 73.728 |
| 5472 × 3648 | 19.962 | 19.962 | 24.952 | 29.943 | 39.924 | 59.886 | 119.771 |

> [!CALCULATED] Example rows
> 2448 × 2048 × 1.25 = 6,266,880 B = 6.267 MB. 4096 × 3000 × 3 = 36,864,000 B = 36.864 MB. 5472 × 3648 × 6 = 119,771,136 B = 119.771 MB.

### Valid bit depth vs allocated storage

| Format | Valid bits | Allocated bits | Efficiency |
|---|---|---|---|
| Mono10 (16-bit container) | 10 | 16 | 62.5 % |
| Mono10p | 10 | 10 | 100 % |
| Mono12 (16-bit container) | 12 | 16 | 75 % |
| Mono12p | 12 | 12 | 100 % |
| Mono16 | 16 | 16 | 100 % |

Packing changes **size**, not **information**: unpacking `Mono12p` to `Mono12` is lossless. That is the essential difference between *bit packing* (lossless removal of unused container bits, fixed size) and *compression* (content-dependent, possibly lossy).

## Engineering workflow and troubleshooting

A dependable sizing workflow:

1. Fix $W \times H$ from the field of view and required mm/px ([Camera & Lens Engineering Calculations](/learn/optical-calculations)).
2. Choose the pixel format: lowest bpp that preserves the needed grey levels/colour (`Mono8`, `BayerRG8`, `Mono12p`…).
3. Compute bytes per frame (this module), then bytes per second ([Camera Bandwidth Calculations](/learn/bandwidth)), then bytes per shift/day ([Image Recording & Storage Calculations](/learn/storage)).
4. Add overheads: row padding, chunk data/timestamps, file headers.
5. Convert units only at the end, and label MB vs MiB explicitly.
6. Validate against the camera: read `PayloadSize` and compare with your number.

| Symptom | Likely cause | Check |
|---|---|---|
| Received buffer 1.333× expected | Unpacked 12-bit sent instead of `Mono12p` | `PixelFormat` value |
| Received buffer 1.6× expected | Unpacked 10-bit instead of 10p | `PixelFormat` value |
| Received buffer 3× expected | Camera debayering to RGB8 | Switch to Bayer8 and debayer on host |
| OS shows "931 GB" on a 1 TB disk | Binary GiB labelled as "GB" | 1 TB = 931.32 GiB |
| Storage full ~10 % early | Plan in TB, OS/filesystem in TiB | Recompute in TiB |
| Image sheared diagonally | Stride ≠ W × Bpp ignored | Use driver-reported stride |
| Size calc off by 8× | Bits/bytes confusion | Lowercase b = bit |
| JPEG archive bigger than planned | Planned with mean size of an easy scene | Measure P95/P99 on real scenes |

> [!TIP] Keep units in variable names
> In code, name variables `frameBytes`, `linkBitsPerSecond`, `diskBytesDecimal`. Most production sizing bugs are a unit silently changing between two functions.

## Industrial context

- **Buffer allocation:** an acquisition application on a 4-camera 12 MP `Mono8` system with 10 buffers per camera needs $4 \times 10 \times 12.288 = 491.5$ MB of pinned memory — small for a PC, critical for an embedded SoC with a shared DMA pool.
- **Metrology:** 12-bit packed (`Mono12p`) is often chosen for sub-pixel edge measurement with high dynamic range; it costs 1.5× the bytes of Mono8, not 2×.
- **Colour inspection:** transmit `BayerRG8` and demosaic on the host GPU, cutting link load 3× versus `RGB8`.
- **Traceability archives:** a JPEG thumbnail plus a lossless crop of the defect region often reduces archive size by 10–50× compared with storing every full-resolution raw frame.

## Summary

- Pixel count $= W \times H$; 1 MP $= 10^{6}$ px (decimal, always).
- Frame bytes $= W \cdot H \cdot \text{bpp} / 8$ (+ padding + metadata). bpp = stored bits per channel × channels.
- Mono8/Bayer8 = 1 B/px; 10p = 1.25; 12p = 1.5; unpacked 10/12/16 = 2; RGB24 = 3; RGB48 = 6.
- 1000 × 1000: 1 / 1 / 1.25 / 1.5 / 2 / 3 / 6 MB for Mono8 / Bayer8 / 10p / 12p / 12-in-16 / RGB24 / RGB48.
- Bits vs bytes is 8×; MB vs MiB is 4.86 %, GB vs GiB 7.37 %, TB vs TiB 9.95 %.
- Compression ratio = uncompressed / compressed; always state the reference format. Space saving = 1 − 1/CR.
- KB/MP scaling estimates compressed size, but content, noise, quality, subsampling, encoder and metadata all change it.
- Packing is lossless and fixed-size; compression is content-dependent and may be lossy.

## Revision questions

1. How many bytes is a 2448 × 2048 `Mono12p` frame, in MB and MiB?
2. Why does `BayerRG8` produce the same frame size as `Mono8` even though the camera is colour?
3. What is the exact ratio between 1 GiB and 1 GB, and what percentage difference does it represent?
4. A "2 TB" drive is reported by the OS as "1.81 TB". Explain the number.
5. How many megapixels does a 9.0 MB `Mono12p` raw frame contain?
6. A 2.4 MP greyscale reference JPEG is 420 KB. Estimate the size of a 12.3 MP image of the same scene type, and list three reasons the estimate could be wrong.
7. What is the difference between "compressed by 80 %" and "a 5:1 compression ratio"?
8. Why must software use the stride rather than $W \times$ bytes-per-pixel when indexing rows?
9. How many bits per second does 100 MB/s represent?
10. What fraction of storage is wasted by `Mono10` in a 16-bit container compared with `Mono10p`?
