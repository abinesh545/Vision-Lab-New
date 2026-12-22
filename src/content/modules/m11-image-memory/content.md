A camera does not deliver "a picture". It delivers a block of bytes plus a small amount of description (width, height, pixel format, stride, timestamps). Everything your software does — display, measurement, saving, compression — depends on interpreting those bytes exactly the way the camera wrote them. This module builds the memory model from the bit upward, so that you can open a raw buffer in a hex viewer and say with certainty which byte is which pixel.

> [!PRINCIPLE] The one-sentence model
> A digital image in memory is a one-dimensional array of bytes. Two-dimensional pixel coordinates are mapped onto it by a formula that involves the **stride** (bytes per row in memory) and the **bytes per pixel**; the meaning of each byte is defined by the **pixel format**.

## From sensor to byte buffer

The previous modules followed light into a photodiode, through the ADC (Module 7, Analog-to-Digital Conversion) and possibly through a colour filter array. At the output of the ADC every photosite has become an unsigned integer code, typically 8, 10, 12 or 16 bits wide. The camera's FPGA or ISP then:

1. Collects these codes in **readout order** — almost always row by row, left to right, starting at the top-left of the (possibly reversed or ROI-cropped) sensor area.
2. Optionally processes them (black-level, defect correction, LUT, debayering, colour conversion).
3. Encodes each sample into bits according to the selected **pixel format** (e.g. `Mono8`, `Mono12p`, `BayerRG12`, `RGB8`).
4. Splits the resulting byte stream into transport packets (GVSP packets, USB bulk transfers, CXP stream packets) — see [Camera Bandwidth Calculations](/learn/bandwidth).
5. The host driver reassembles the packets into a contiguous **frame buffer** in RAM, usually adding a leader/trailer or **chunk data** with metadata.

Your application finally receives a pointer, a size and a descriptor. The descriptor is not optional decoration: without width, height, pixel format and stride, the bytes are uninterpretable.

| Stage | Representation | Who defines the layout |
|---|---|---|
| Photodiode / ADC | Integer code per photosite (e.g. 0…4095 for 12-bit) | Sensor datasheet |
| Camera output | Byte stream in a named pixel format | GenICam PFNC / camera manual |
| Transport | Packets with headers | GigE Vision, USB3 Vision, CoaXPress, CSI-2 |
| Host buffer | Contiguous bytes, possibly row-padded, plus chunk data | Driver / SDK |
| Application image object | Pointer + width + height + stride + type (`cv::Mat`, `HImage`, `numpy.ndarray`) | Library |
| File on disk | Container with header (BMP, PNG, TIFF, raw dump) | File format spec |

## Pixel coordinates and row-major order

### The coordinate convention

Almost every machine-vision SDK and image library uses the same convention:

* The **origin (0, 0) is the top-left pixel**.
* **x** (column index) increases to the right, from 0 to W − 1.
* **y** (row index) increases **downward**, from 0 to H − 1.

This is the opposite of the mathematical convention (y up) and of OpenGL texture coordinates. When you report a measured point to a robot or a CAD system you must convert, typically with a flip $y' = H - 1 - y$ followed by a calibrated transform.

> [!WARNING] (x, y) versus (row, col)
> Image libraries disagree on argument order. OpenCV's `cv::Point(x, y)` is (column, row) but `mat.at<uchar>(row, col)` is (y, x). NumPy indexes `img[y, x]` (row first). HALCON uses `(Row, Column)`. A transposed index on a square test image gives no error at all — it just reads the wrong pixel. Always name variables `row`/`col` or `x`/`y`, never `i`/`j`.

### Row-major storage

Memory is one-dimensional, so the 2-D grid has to be flattened. Cameras and practically all imaging libraries use **row-major order**: all pixels of row 0, then all of row 1, and so on. For an image with no padding the linear pixel index is

$$
i = y \cdot W + x
$$

and the byte offset is that index times the bytes per pixel. Row-major order matches the sensor readout order, which is why the camera can stream pixels out as soon as each row is digitised (rolling readout) without buffering a whole frame.

Some exceptions you will meet: Fortran/MATLAB arrays are **column-major** (MATLAB `imread` returns arrays whose memory is column-ordered), and planar formats store a whole plane of R, then G, then B instead of interleaving them.

## Resolution, megapixels and pixel intensity

**Resolution** in the machine-vision sense is the pixel count of the image: W × H, e.g. 2448 × 2048. (Optical resolution — the smallest resolvable detail — is a different concept, see Module 5, Camera & Lens Engineering Calculations.)

**Megapixels** are simply the pixel count divided by $10^6$:

$$
\text{MP} = \frac{W \cdot H}{10^6}
$$

2448 × 2048 = 5,013,504 pixels ≈ 5.01 MP. Megapixels say nothing about bytes until a pixel format is chosen — that conversion is the subject of [Image Size & Pixel Calculations](/learn/image-size).

**Pixel intensity** is the stored integer. For a linear camera with gain *g* (DN/e⁻), dark offset *b* and *n* collected electrons, the ideal value is $DN = b + g\,n$, clipped to $[0, 2^{N}-1]$. An 8-bit pixel ranges 0…255, a 12-bit pixel 0…4095. "Intensity" is therefore a *count*, not a physical brightness; it is only proportional to irradiance after black-level subtraction and only within the linear range of the sensor.

## Bits, bytes, channels and pixel formats

Four separate numbers describe a pixel, and confusing them is the root of most sizing and decoding errors:

| Quantity | Meaning | Example: Mono12 | Example: RGB8 |
|---|---|---|---|
| Valid bits per channel | Bits that carry information from the ADC / pipeline | 12 | 8 |
| Number of channels | Samples per pixel | 1 | 3 |
| Allocated bits per channel | Container size in memory | 16 | 8 |
| Bytes per pixel (bpp) | Memory per pixel incl. container padding | 2 | 3 |

The relationships are:

$$
\text{bits per pixel} = \text{channels} \times \text{allocated bits per channel}
$$

$$
\text{bytes per pixel} = \frac{\text{bits per pixel}}{8}
$$

For packed formats bits per pixel is not a multiple of 8 (Mono10p = 10 bit/px = 1.25 B/px), so "bytes per pixel" is an average and you can no longer address an individual pixel by a simple byte offset.

> [!NOTE] Channel versus component
> A Bayer pixel (`BayerRG8`) has **one** channel: each photosite records only red, green or blue. A demosaiced `RGB8` pixel has **three**. The colour information in a Bayer image is spatially interleaved, not stacked per pixel — see Module 8, Colour Filter Arrays & Bayer Image Formation.

### Engineering dossier: the pixel buffer

| Aspect | Detail |
|---|---|
| What is it? | A contiguous block of RAM holding the samples of one frame in a defined pixel format, row-major, plus a descriptor (W, H, format, stride). |
| Why is it needed? | The CPU/GPU can only address linear memory; the buffer is the hand-over point between driver, SDK and algorithms. |
| Physical / mathematical principle | Address arithmetic: `offset = y·stride + x·bytesPerPixel`; sample value = bits at that offset interpreted per format (width, signedness, endianness). |
| Internal operation | The driver DMA-writes incoming packets directly into pre-allocated, page-locked buffers; the SDK queues filled buffers to the application and recycles returned ones. |
| Hardware involved | Camera FPGA (formatter), NIC / USB host controller / frame grabber DMA engine, PCIe, system RAM, CPU caches. |
| Algorithms / protocols | GenTL buffer model (announce, queue, wait, requeue), GVSP / U3V payload reassembly, ring buffers. |
| Input representation | Packet payloads from the interface. |
| Output representation | Pointer + size + descriptor, wrapped by `cv::Mat`, `numpy.ndarray`, `HImage`, etc. |
| Interface to next component | Zero-copy wrap (preferred) or copy/convert into the library's image type. |
| Key engineering parameters | Width, height, pixel format, stride, alignment, buffer count, payload size, chunk size. |
| Selection & configuration | Allocate `PayloadSize` bytes (read it from the camera, don't compute it), 4–16+ buffers depending on latency jitter of the consumer. |
| Common misconceptions | "Stride = width × bytes per pixel" (not always); "the buffer is the image file" (no header, no format info). |
| Limitations | Packed formats are not byte-addressable; colour order and endianness are not self-describing. |
| Troubleshooting | Sheared image → stride wrong; noisy stripes → wrong bit depth/packing; colour swap → RGB/BGR; negative values → signed type. |
| Industrial use | Every acquisition loop; memory dumps for debugging; zero-copy pipelines to GPU inference. |

## Stride, row alignment and padding

### Definitions

* **Row bytes** — the bytes actually occupied by pixel data in one row: $\lceil W \cdot \text{bits per pixel} / 8 \rceil$.
* **Stride** (also *pitch*, *step*, *line length*, `widthStep`, `bytesPerLine`) — the distance in bytes from the start of one row to the start of the next.
* **Padding** — stride − row bytes; unused bytes at the end of every row.

$$
\text{stride} = \text{alignUp}(\text{row bytes},\ A) = A \cdot \left\lceil \frac{\text{row bytes}}{A} \right\rceil
$$

$$
\text{offset}(x, y) = y \cdot \text{stride} + x \cdot \text{bytes per pixel}
$$

### Why would anyone pad rows?

* **File formats**: BMP requires every row to be a multiple of 4 bytes.
* **SIMD and DMA**: vector instructions (SSE/AVX/NEON) and DMA engines are faster, or only legal, on 16-, 32- or 64-byte aligned addresses. Libraries such as Intel IPP, HALCON and some GPU APIs allocate rows aligned to 32 or 64 bytes.
* **Hardware line buffers** in ISPs and frame grabbers may round line lengths to a burst size.
* **ROI views**: a sub-image that shares memory with a parent image keeps the parent's stride. A 100-pixel-wide ROI of a 2448-wide Mono8 image has stride 2448, so the "padding" is the rest of the parent row. OpenCV `Mat` ROIs work exactly this way (`mat.step`).

GigE Vision and USB3 Vision cameras normally deliver **unpadded** payload (stride = row bytes), but the moment the image passes through a library, a ROI or a file format, padding may appear. Never hard-code the assumption.

```widget
diagram:m11-stride-layout
```

> [!CALCULATED] Stride for common cases (4-byte alignment)
> Mono8, W = 1001: row bytes 1001 → stride 1004, padding 3 B/row.
> RGB24, W = 3: row bytes 9 → stride 12, padding 3 B/row.
> RGB24, W = 1000: row bytes 3000 → stride 3000 (already a multiple of 4).
> Mono16, W = 1001: row bytes 2002 → stride 2004, padding 2 B/row.

## Endianness of multi-byte samples

A 10-, 12- or 16-bit sample stored in a 16-bit container occupies two bytes. **Endianness** defines their order:

* **Little-endian (LE)**: least significant byte at the lower address. x86, ARM in its normal mode, and the GenICam PFNC unpacked formats (`Mono12`, `Mono16`, `BayerRG12` …) are little-endian.
* **Big-endian (BE)**: most significant byte first. Network protocols, PNG 16-bit samples, Motorola-order TIFF (`MM`), and some legacy formats.

> [!EXAMPLE] 12-bit sample 0x0ABC
> Value: 0x0ABC = 10·256 + 11·16 + 12 = **2748** (fits in 12 bits; max 4095).
> Binary (16-bit container): `0000 1010 1011 1100`. The top 4 bits are zero because only 12 bits are valid (LSB-aligned).
> Little-endian bytes at address n, n+1: **`BC 0A`**.
> Big-endian bytes: **`0A BC`**.
> Read as LE by mistake when it is BE: 0xBC0A = 48138 — far above 4095, an obvious red flag.

A good debugging heuristic: in a 12-bit LE image, every *odd* byte (the high byte) must be ≤ 0x0F. If the even bytes are ≤ 0x0F instead, the data is big-endian. If neither pattern holds, it is not a 12-bit unpacked format at all.

### MSB-aligned versus LSB-aligned containers

PFNC `Mono12` puts the 12 valid bits in the *low* part of the 16-bit word (LSB-aligned, values 0…4095). Some SDKs and file writers instead shift the value up so that it uses the full 16-bit range (MSB-aligned: value × 16, 0…65520). Display software that assumes 16-bit full scale will show an LSB-aligned 12-bit image as almost black (max 4095/65535 = 6.2 % brightness). Both conventions exist; check the documentation and the histogram.

## Packed versus unpacked pixel layouts

**Unpacked** formats give each sample a whole number of bytes, wasting the unused bits: a 12-bit sample in a 16-bit word wastes 25 % of the memory and bandwidth. **Packed** formats concatenate the valid bits without gaps. Packing is *not* compression: it is exactly reversible, fixed-size, and content-independent.

| Format family | Bits stored / px | Pixels per group | Bytes per group | Byte-addressable? |
|---|---|---|---|---|
| Mono8 / BayerRG8 | 8 | 1 | 1 | Yes |
| Mono10 / Mono12 (unpacked 16-bit) | 16 | 1 | 2 | Yes |
| Mono10p / BayerRG10p / MIPI RAW10 | 10 | 4 | 5 | No (per group) |
| Mono12p / BayerRG12p / MIPI RAW12 / Mono12Packed | 12 | 2 | 3 | No (per group) |

Different standards pack the *same* bits in *different* positions:

* **GenICam PFNC "p" formats** (`Mono10p`, `Mono12p`, `BayerRG12p`): a continuous little-endian bit stream, LSB first — pixel 0 starts at bit 0 of byte 0.
* **MIPI CSI-2 RAW10/RAW12**: the high 8 bits of each pixel occupy whole bytes, followed by one byte collecting the low bits.
* **GigE Vision legacy `Mono12Packed`**: high bits of P0 in byte 0, low nibbles of both pixels in byte 1, high bits of P1 in byte 2.

```widget
diagram:m11-packing-layouts
```

### Worked example: packing two 12-bit pixels

Let P0 = 0xABC (2748) and P1 = 0x123 (291).

**Mono12 (unpacked, LE16)**: `BC 0A 23 01` — 4 bytes.

**Mono12p (PFNC, LSB-first bit stream)**: write P0's 12 bits into bit positions 0–11 and P1's into 12–23.

* Byte 0 = bits 0–7 = P0[7:0] = 0xBC.
* Byte 1 = bits 8–15 = P0[11:8] in the low nibble (0xA) and P1[3:0] in the high nibble (0x3) → 0x3A.
* Byte 2 = bits 16–23 = P1[11:4] = 0x12.

Result: `BC 3A 12`.

**MIPI RAW12**: byte 0 = P0 >> 4 = 0xAB; byte 1 = P1 >> 4 = 0x12; byte 2 = (P1 & 0xF) << 4 | (P0 & 0xF) = 0x3C. Result: `AB 12 3C`.

**GigE legacy Mono12Packed**: byte 0 = P0 >> 4 = 0xAB; byte 1 = (P1 & 0xF) << 4 | (P0 & 0xF) = 0x3C; byte 2 = P1 >> 4 = 0x12. Result: `AB 3C 12`.

Decoding `BC 3A 12` with the MIPI rule gives P0 = (0xBC << 4) | 0x2 = 3010, P1 = (0x3A << 4) | 0x1 = 929 — plausible-looking numbers, completely wrong. This is why a wrong packing assumption produces an image that looks "almost right but noisy" rather than an obvious error.

### Mono10p in one paragraph

Four 10-bit pixels = 40 bits = 5 bytes. With PFNC LSB-first packing, byte 0 holds P0[7:0]; byte 1 holds P0[9:8] in bits 0–1 and P1[5:0] in bits 2–7; byte 2 holds P1[9:6] and P2[3:0]; byte 3 holds P2[9:4] and P3[1:0]; byte 4 holds P3[9:2]. A decoder therefore reads 5-byte groups and extracts with shifts and masks — never by indexing bytes as pixels.

> [!TIP] Packed formats and row lengths
> If W × bits is not a multiple of 8, the last group of a row is incomplete. Most cameras restrict the width to a multiple of 4 (10-bit) or 2 (12-bit) to avoid this; others continue the bit stream across row boundaries. Check the camera's `Width` increment and the PFNC note on line padding before writing a decoder.

### Engineering dossier: bit packing

| Aspect | Detail |
|---|---|
| What is it? | Storing N-bit samples without padding them to a byte multiple. |
| Why is it needed? | Saves 37.5 % (10-bit) or 25 % (12-bit) of bandwidth and memory versus a 16-bit container, often enabling a higher frame rate on the same link. |
| Physical / mathematical principle | A bit stream with group period lcm(N, 8) bits: 40 bits for 10-bit, 24 bits for 12-bit. |
| Internal operation | The camera FPGA shifts sample bits into a byte accumulator; the host unpacks with shifts/masks (often SIMD-accelerated in the SDK). |
| Hardware involved | Camera FPGA formatter; host CPU/GPU for unpacking. |
| Algorithms / protocols | PFNC `p` formats, MIPI CSI-2 RAW10/12, GigE Vision legacy `Packed` formats. |
| Input representation | Unpacked integer samples. |
| Output representation | Byte stream with 4 px / 5 B or 2 px / 3 B groups. |
| Interface to next component | Most algorithms need unpacked 16-bit data; unpack once, immediately after acquisition. |
| Key engineering parameters | Valid bits, packing family, group size, row-boundary behaviour. |
| Selection & configuration | Use packed formats when the link is the bottleneck and the CPU has spare cycles; use unpacked when CPU is the bottleneck or for simple debugging. |
| Common misconceptions | "Packed = compressed" (no — fixed, lossless, content-independent); "all 12-bit packed formats are the same" (three incompatible layouts exist). |
| Limitations | Not byte-addressable; unpacking costs CPU; layout must be known exactly. |
| Troubleshooting | Fine vertical stripes or periodic noise every 2 or 4 pixels → wrong packing family. |
| Industrial use | High-speed inspection on bandwidth-limited links (GigE, USB), MIPI embedded sensors. |

## Worked example: a 4×4 Mono8 image

A 4 × 4 Mono8 image has W = 4, H = 4, 1 byte per pixel, stride 4 (no padding needed for 4-byte alignment), total 16 bytes.

Pixel values (decimal), indexed as row y, column x:

| y \ x | x = 0 | x = 1 | x = 2 | x = 3 |
|---|---|---|---|---|
| y = 0 | 0 | 64 | 128 | 255 |
| y = 1 | 10 | 20 | 30 | 40 |
| y = 2 | 100 | 150 | 200 | 250 |
| y = 3 | 1 | 2 | 4 | 8 |

Hexadecimal:

| y \ x | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| 0 | 0x00 | 0x40 | 0x80 | 0xFF |
| 1 | 0x0A | 0x14 | 0x1E | 0x28 |
| 2 | 0x64 | 0x96 | 0xC8 | 0xFA |
| 3 | 0x01 | 0x02 | 0x04 | 0x08 |

Binary:

| y \ x | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| 0 | 00000000 | 01000000 | 10000000 | 11111111 |
| 1 | 00001010 | 00010100 | 00011110 | 00101000 |
| 2 | 01100100 | 10010110 | 11001000 | 11111010 |
| 3 | 00000001 | 00000010 | 00000100 | 00001000 |

Check one conversion fully: 150 = 128 + 16 + 4 + 2 → bits 7, 4, 2, 1 set → `10010110` = 0x96 (9·16 + 6 = 150). ✓

Memory offsets ($\text{offset} = y \cdot 4 + x$):

| y \ x | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| 0 | 0 | 1 | 2 | 3 |
| 1 | 4 | 5 | 6 | 7 |
| 2 | 8 | 9 | 10 | 11 |
| 3 | 12 | 13 | 14 | 15 |

Raw byte buffer (16 bytes, as a hex dump would show it):

```text
offset: 00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F
bytes : 00 40 80 FF 0A 14 1E 28 64 96 C8 FA 01 02 04 08
```

Pixel (x = 2, y = 1) is at offset 1·4 + 2 = 6 → byte 0x1E = 30. ✓
Pixel (x = 1, y = 2) is at offset 2·4 + 1 = 9 → byte 0x96 = 150. ✓
Note that (x = 1, y = 2) and (x = 2, y = 1) are different pixels — the classic transposition bug reads 30 instead of 150 without any error message.

## Worked example: a 4×4 RGB24 image

Same geometry, 3 bytes per pixel in R, G, B order. Row bytes = 4 × 3 = 12 (already a multiple of 4, so stride = 12). Total = 48 bytes.

Channel values (R, G, B):

| y \ x | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| 0 | (255, 0, 0) red | (0, 255, 0) green | (0, 0, 255) blue | (255, 255, 255) white |
| 1 | (0, 0, 0) black | (128, 128, 128) grey | (255, 255, 0) yellow | (0, 255, 255) cyan |
| 2 | (255, 0, 255) magenta | (255, 128, 0) orange | (32, 64, 96) | (200, 100, 50) |
| 3 | (16, 32, 48) | (1, 2, 3) | (250, 200, 150) | (10, 20, 30) |

Offset of the first (R) byte: $\text{offset} = y \cdot 12 + x \cdot 3$; G is at +1 and B at +2.

| y \ x | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| 0 | 0 | 3 | 6 | 9 |
| 1 | 12 | 15 | 18 | 21 |
| 2 | 24 | 27 | 30 | 33 |
| 3 | 36 | 39 | 42 | 45 |

Raw buffer (hex, one row per line, `|` separates pixels):

```text
row 0 @ 0  : FF 00 00 | 00 FF 00 | 00 00 FF | FF FF FF
row 1 @ 12 : 00 00 00 | 80 80 80 | FF FF 00 | 00 FF FF
row 2 @ 24 : FF 00 FF | FF 80 00 | 20 40 60 | C8 64 32
row 3 @ 36 : 10 20 30 | 01 02 03 | FA C8 96 | 0A 14 1E
```

Check: (x = 1, y = 2) → offset 24 + 3 = 27 → bytes 27, 28, 29 = `FF 80 00` = orange (255, 128, 0). ✓ (x = 2, y = 2) → offset 30 → `20 40 60` = (32, 64, 96): 0x20 = 32, 0x40 = 64, 0x60 = 96. ✓

In **BGR24** (OpenCV's default, Windows DIB/BMP), the same orange pixel would be stored as `00 80 FF`. Interpret it as RGB and you get (0, 128, 255) — a light blue. Red and blue swap; green and grey stay correct, which is why the bug is often noticed late.

### Adding stride padding: a 3×4 RGB24 image with 4-byte alignment

Take the first three columns only (W = 3). Row bytes = 3 × 3 = 9. With 4-byte alignment (BMP rule), stride = alignUp(9, 4) = 12, padding = 3 bytes per row. Total buffer = 12 × 4 = 48 bytes, of which 36 carry pixels (25 % padding — large only because the image is tiny).

```text
row 0 @ 0  : FF 00 00 | 00 FF 00 | 00 00 FF | pp pp pp
row 1 @ 12 : 00 00 00 | 80 80 80 | FF FF 00 | pp pp pp
row 2 @ 24 : FF 00 FF | FF 80 00 | 20 40 60 | pp pp pp
row 3 @ 36 : 10 20 30 | 01 02 03 | FA C8 96 | pp pp pp
```

(`pp` = padding; its content is undefined — often 00, sometimes leftover data.)

Correct address of (x = 2, y = 1): 1 · 12 + 2 · 3 = **18** → `FF FF 00` yellow. ✓
Wrong address assuming stride = W · 3 = 9: 1 · 9 + 6 = **15** → `80 80 80` grey — the pixel to its left. On row 2 the error grows to 6 bytes (2 pixels), on row y it is 3y bytes. Over a real 2 000-row image this is the familiar **diagonal shear**.

```widget
sim:memory-inspector
```

## Image metadata and chunk data

The pixel buffer carries no description of itself, so acquisition systems attach metadata through several channels:

| Mechanism | Typical content | Where it lives |
|---|---|---|
| GenTL buffer info | Width, height, pixel format, payload size, frame ID, timestamp | Returned by the SDK with each buffer |
| GVSP leader / trailer (GigE Vision) | Block ID, timestamp, pixel format, size, offsets, padding | First and last packet of each block |
| USB3 Vision leader / trailer | Block ID, timestamp, pixel format, size | Separate small transfers around the payload |
| GenICam **chunk data** (SFNC `Chunk…` features) | `ChunkTimestamp`, `ChunkFrameID`, `ChunkExposureTime`, `ChunkGain`, line/counter status, CRC | Appended to the payload, parsed by the SDK's chunk adapter |
| File container headers | Dimensions, bit depth, colour type, compression, resolution, EXIF / XMP tags | BMP/PNG/TIFF/JPEG headers |

**Timestamps** are normally a free-running 64-bit counter inside the camera, in ns or ticks (`GevTimestampTickFrequency`), latched at a defined event (start of exposure on many cameras, end of exposure or start of readout on others — check SFNC/datasheet). They are *camera* time, not PC time; synchronise with IEEE 1588 PTP when correlating several cameras.

**Frame IDs / block IDs** increase by one per frame. A gap (…41, 42, 44…) is the most reliable indicator of a **dropped frame**, much better than counting callbacks.

> [!TIP] Turn chunk data on while debugging
> Enabling `ChunkModeActive` with timestamp, frame ID, exposure and gain costs a few dozen bytes per frame and answers most "what settings was this image taken with?" questions afterwards. Keep it in the saved file (e.g. TIFF tags or a sidecar JSON).

## Raw pixel data versus image file containers

A **raw buffer** (or `.raw`/`.bin` dump) is just the bytes. A **file container** wraps them with a header that makes them self-describing, possibly compresses them, and may reorder or convert them:

| Property | Raw buffer dump | BMP | PNG | TIFF |
|---|---|---|---|---|
| Self-describing dimensions | No | Yes | Yes | Yes |
| Row order | Top-down (camera) | Bottom-up if height > 0 | Top-down | Top-down (default orientation) |
| Row padding | As in memory | To 4 bytes | None (but a filter byte per row inside the compressed stream) | None (per strip/tile) |
| 16-bit byte order | As in memory (usually LE) | n/a in common use | Big-endian | `II` = LE, `MM` = BE |
| Colour order | Per pixel format | BGR | RGB | RGB |

To read a raw dump you need the same information the SDK had: width, height, pixel format (bits, packing, channel order, endianness), stride, and the byte offset of the first pixel if chunk data or a header precedes it. The raw decoder simulation below lets you experiment with wrong guesses and see the characteristic artefacts.

```widget
sim:raw-decoder
```

## Common bugs and how to recognise them

| Symptom | Probable cause | Fix |
|---|---|---|
| Image sheared diagonally, slanted lines | Wrong stride (padding ignored, or ROI view of a larger buffer) | Use the stride from the descriptor (`mat.step`, `bytesPerLine`) |
| Image correct but colours: red ↔ blue | RGB vs BGR order | Convert (`cv::cvtColor(…, COLOR_RGB2BGR)`) or set the camera's pixel format |
| Upside-down image | BMP with positive height (bottom-up rows), or camera `ReverseY` | Flip rows, or write BMP with negative height |
| Very dark 16-bit image | 12-bit LSB-aligned data displayed as 16-bit full scale | Scale by 16 for display, or use `Mono12` aware viewer |
| Speckled / noisy, structure still visible | Wrong packing family or endianness | Confirm PFNC vs MIPI vs legacy packing; check byte order |
| Image in 2 or 4 repeated, squashed copies | Reading 16-bit data as 8-bit (width doubled) or vice versa | Match the bytes-per-pixel to the pixel format |
| Negative values, wrap-around in maths | Signed type: Java `byte` (−128…127), C `char`, `int16` for 16-bit data | Use unsigned types (`uint8`, `uint16`) or mask `& 0xFF` |
| Overflow in averaging | Summing `uint8` in `uint8` | Accumulate in a wider type (`uint32`, `float`) |
| Garbage at the first rows | Header or chunk data treated as pixels, or vice versa | Use the payload offset reported by the SDK |
| Random corrupt frames under load | Buffer reused before processing finished | More buffers, copy, or hold the buffer until done |

> [!MISCONCEPTION] "The image is 1000 px wide, so each row is 1000 bytes"
> Only for an unpadded 8-bit single-channel format. Row bytes depend on the pixel format (Mono12 → 2000 B, RGB24 → 3000 B, Mono12p → 1500 B), and the stride may be larger still because of alignment or ROI views.

> [!MISCONCEPTION] "A RAW file from my camera is a standard format"
> "RAW" usually just means "pixel data without processing or a container". Two `.raw` files of the same scene from different cameras may differ in packing, bit alignment, Bayer phase and endianness. Always store the descriptor with the data.

## Industrial practice

* **Zero-copy acquisition**: wrap the SDK buffer directly in your image type (`cv::Mat(h, w, CV_8UC1, ptr, stride)`) and return it to the acquisition queue only when processing is done. Copying a 5 MP Mono8 frame costs about 5 MB of memory traffic per frame — negligible at 10 fps, significant at 500 fps.
* **Unpack once**: convert packed 10/12-bit formats to 16-bit immediately after acquisition, in one well-tested function; downstream code then only sees byte-addressable data.
* **Log the descriptor**: every saved debug image should carry width, height, pixel format, stride, exposure, gain, timestamp and frame ID.
* **Unit-test decoders with known patterns**: generate a ramp (0, 1, 2, …) in the camera's test-pattern mode (`TestPattern = GreyHorizontalRamp` or similar) and verify that your decoder reproduces it exactly.
* **Size buffers from the camera**: read `PayloadSize` from the device; it includes chunk data and any padding, unlike your own W × H × bpp calculation (see [Image Size & Pixel Calculations](/learn/image-size)).

## Summary

* A digital image in RAM is a 1-D byte array, row-major, origin top-left, plus a descriptor (width, height, pixel format, stride).
* Byte address of a pixel: `offset = y · stride + x · bytesPerPixel`. Stride can exceed row bytes because of alignment (BMP: 4 bytes; SIMD: 16–64 bytes) or ROI views.
* Distinguish valid bits, allocated bits, channels and bytes per pixel; a 12-bit pixel usually occupies 16 bits unless a packed format is used.
* Multi-byte samples have an endianness: PFNC unpacked formats are little-endian (0x0ABC → `BC 0A`); PNG 16-bit is big-endian.
* Packed formats (PFNC `p`, MIPI RAW10/12, GigE legacy `Packed`) save 25–37.5 % versus 16-bit containers but use mutually incompatible bit layouts.
* Metadata (frame IDs, timestamps, exposure, gain) travels in leaders/trailers and chunk data; frame-ID gaps reveal dropped frames.
* Raw buffers are not files: a container adds dimensions, format and possibly compression, row reordering (BMP bottom-up) and byte-order changes.
* The classic bugs — stride, RGB/BGR, signedness, row flip, packing and endianness — each produce a recognisable visual signature.

## Revision questions

1. Where is the origin of image coordinates in machine-vision libraries and in which direction does y increase?
2. Write the byte-offset formula for pixel (x, y) and explain each term.
3. What is the stride of a 1001-pixel-wide Mono8 image with 4-byte row alignment, and how much padding does each row carry?
4. How are the bytes of the 12-bit value 0x0ABC laid out in a little-endian 16-bit container?
5. Pack P0 = 0xABC and P1 = 0x123 as `Mono12p`, MIPI RAW12 and GigE legacy `Mono12Packed`.
6. Why does reading a BGR image as RGB leave grey and green objects unchanged?
7. What visual artefact results from ignoring row padding, and why does the error grow with the row index?
8. Which metadata field lets you detect dropped frames reliably?
9. What information must you store alongside a raw buffer dump so that it can be decoded later?
10. Why does a 12-bit image stored LSB-aligned look almost black in a viewer that expects 16-bit data?
