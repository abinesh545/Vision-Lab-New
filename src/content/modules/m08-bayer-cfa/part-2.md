### How ROI offset and flipping change the apparent pattern

The pattern is a property of the *silicon*, but its *name* depends on which pixel your image starts at.

| Operation on an RGGB sensor | Resulting pattern at (0,0) |
|---|---|
| ROI `OffsetX` odd | GRBG |
| ROI `OffsetY` odd | GBRG |
| Both offsets odd | BGGR |
| `ReverseX` (horizontal mirror), even width | GRBG |
| `ReverseY` (vertical flip), even height | GBRG |
| Both mirrors | BGGR |
| 2×2 binning in the colour domain / decimation by 2 | Pattern collapses — needs colour-aware binning |

> [!CALCULATED] Why a vertical flip of RGGB gives GBRG
> RGGB rows alternate: row 0 = R G R G…, row 1 = G B G B… With an even height H the last row (H−1) is odd → G B G B. After flipping it becomes row 0, so the first tile reads G B / R G = **GBRG**.

Many cameras restrict ROI offsets to even values or automatically report a changed `PixelFormat` when you mirror — but not all, and not all SDKs propagate the change to your demosaic call. Treat the pattern as something you **verify**, not assume.

## Why twice as many green samples

Bryce Bayer's 1976 patent (US 3,971,065, Eastman Kodak) assigns half of all elements to green because green is the best proxy for **luminance** — the brightness channel human vision resolves most finely. The patent calls these "luminance-sensitive" elements and places them in a checkerboard so that luminance is sampled as densely as possible, with red and blue ("chrominance") sampled at half that density in each direction.

The physiological basis: the photopic luminous efficiency function $V(\lambda)$ peaks at 555 nm (green); in the common luma weighting $Y' = 0.299R' + 0.587G' + 0.114B'$ (BT.601), green contributes almost 59 %. Detail is perceived mostly through luminance, colour mostly at lower spatial resolution — exactly the principle later exploited by chroma subsampling (see [Digital Colour Representation](/learn/colour-representation)).

| Channel | Fraction of photosites | Sampling grid |
|---|---|---|
| Green | 50 % | Quincunx (checkerboard) |
| Red | 25 % | Every 2nd column of every 2nd row |
| Blue | 25 % | Every 2nd column of every 2nd row, offset by (1,1) |

> [!NOTE] Consequence for measurement
> The red and blue channels are sampled at **half the pixel pitch in each direction** — their Nyquist limit is half that of the monochrome sensor. A thin red line one pixel wide can fall entirely between red samples.

## One photosite, one ADC sample

The CFA changes nothing downstream of the photodiode. Each photosite still has one floating diffusion, one column ADC conversion, one code. The ADC does not "know" the colour; the colour is implied by the **position** of the sample in the mosaic. Consequences:

* A Bayer sensor produces exactly the same number of ADC samples and the same raw data rate as its monochrome twin.
* Bit depth (8/10/12 bit) applies per photosite, exactly as in [the ADC chapter](/learn/adc).
* Gain can be applied per colour channel in the analog domain on some sensors (white balance in analog), but more often white balance is digital.
* Saturation can occur in one channel while others are unsaturated — e.g. a bright yellow object saturates R and G but not B, giving false hue shifts after white balance.

## RAW Bayer representation in memory

A RAW Bayer frame is stored exactly like a monochrome image: a 2-D array of single samples, row by row. Nothing in the buffer says "this is red" — that information is only in the **pixel format name**.

| Format (PFNC) | Bits valid | Storage | Bytes / px | Layout |
|---|---|---|---|---|
| `BayerRG8` | 8 | 1 byte | 1 | one byte per photosite |
| `BayerRG10` | 10 | 16-bit LE container | 2 | LSB-aligned, upper 6 bits zero |
| `BayerRG10p` | 10 | PFNC packed | 1.25 | 4 px in 5 bytes, LSB-first bit stream |
| `BayerRG12` | 12 | 16-bit LE container | 2 | LSB-aligned, upper 4 bits zero |
| `BayerRG12p` | 12 | PFNC packed | 1.5 | 2 px in 3 bytes, LSB-first bit stream |
| `BayerRG16` | 16 | 16-bit LE | 2 | full 16 bits |
| MIPI RAW10 | 10 | MIPI packed | 1.25 | 4 MSB bytes then 1 byte of 2-bit LSBs |
| MIPI RAW12 | 12 | MIPI packed | 1.5 | 2 MSB bytes then 1 byte of two 4-bit LSB nibbles |

> [!WARNING] PFNC "p" ≠ MIPI RAWn
> Both pack 4 × 10-bit pixels into 5 bytes, but the bit order is different. PFNC `BayerRG10p` is a contiguous LSB-first bit stream; MIPI CSI-2 RAW10 stores the 8 MSBs of each pixel in whole bytes and gathers the 2 LSBs of four pixels in the fifth byte. Embedded MIPI sensors (e.g. on SoC boards) deliver RAW10/RAW12; GenICam cameras deliver PFNC formats. Unpack with the matching routine.

```widget
calc:packed-vs-unpacked
```

> [!CALCULATED] Memory for one 2448 × 2048 Bayer frame
> Pixels: $2448 \times 2048 = 5{,}013{,}504$.
> * `BayerRG8`: 5,013,504 B ≈ 5.01 MB.
> * `BayerRG10p`: × 1.25 = 6,266,880 B ≈ 6.27 MB.
> * `BayerRG12p`: × 1.5 = 7,520,256 B ≈ 7.52 MB.
> * `BayerRG12` (16-bit container): × 2 = 10,027,008 B ≈ 10.03 MB.
> * After demosaicing to `RGB8` (RGB24): × 3 = 15,040,512 B ≈ 15.04 MB — **3× the `BayerRG8` size**, with no new measured information.

