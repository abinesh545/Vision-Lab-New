## Monochrome output from a colour camera

Many colour cameras offer `Mono8` as a pixel format. Where does that grey image come from?

| Method | How | Data | Quality |
|---|---|---|---|
| Demosaic + luma | Full RGB per pixel, then $Y' = w_R R + w_G G + w_B B$ | 1 B/px | Smooth, but every value mixes interpolated samples; inherits demosaic artefacts |
| Single channel | Use only G (or R/B) after demosaic | 1 B/px | Spectrally selective; still interpolated at non-G sites |
| Raw green sites only | Take the 50 % measured G samples (quincunx) | ½ samples | Only measured values, but irregular grid |
| 2×2 colour binning / superpixel | Combine R + 2G + B of each tile into one value | ¼ resolution | Measured values only, robust, half resolution per axis |
| Raw mosaic as grey | Show Bayer data directly | 1 B/px | Checkerboard texture on coloured objects — not a valid gray image |

### Engineering dossier: colour-camera mono vs native mono

| Aspect | Detail |
|---|---|
| What is it? | Comparing a grey image computed from a Bayer sensor with one from a sensor without CFA. |
| Why is it needed? | Engineers often "just switch the colour camera to Mono8" and expect mono performance. |
| Physical / mathematical principle | Filter absorption (fewer photons), sampling density (interpolation), filter NIR behaviour. |
| Internal operation | Colour: CFA → demosaic → weighted sum. Mono: direct per-pixel measurement. |
| Hardware involved | Same pixel array; CFA and usually an IR-cut filter on the colour version. |
| Algorithms / protocols | Luma conversion (BT.601/709), binning. |
| Input representation | Bayer mosaic vs full-spectrum samples. |
| Output representation | `Mono8`/`Mono12` in both cases — identical format, different content. |
| Interface to next component | Measurement algorithms. |
| Key engineering parameters | SNR at equal light, MTF/resolution, NIR QE. |
| Selection & configuration | Measurement-critical → native mono. |
| Common misconceptions | "Mono8 output from a colour camera = mono camera." |
| Limitations | Colour-camera grey has lower SNR, lower true resolution, no NIR. |
| Troubleshooting | Edge noise or a faint checkerboard on coloured parts → interpolation/CFA residue. |
| Industrial use | Use native mono for gauging, OCR at the resolution limit, NIR illumination. |

| Property | Native monochrome | Grey from Bayer colour |
|---|---|---|
| Photons per pixel (white light) | All in-band photons | Reduced by filter absorption (estimate 2–3× fewer) |
| Per-pixel measurement | Yes, every pixel | Partly interpolated |
| Effective resolution | Full sensor resolution | Lower; depends on demosaic, colour of object |
| NIR sensitivity | Full silicon response (if no IR-cut) | Usually blocked by IR-cut filter |
| Response to coloured objects | Depends on QE(λ) only | Depends on luma weights + CCM + WB |
| Artefacts | None from CFA | Zipper/false-colour residue at edges, checkerboard on saturated colours |

> [!TIP] If you must use a colour camera for measurement
> Request RAW Bayer at full bit depth, disable gamma/sharpening, and either (a) use 2×2 superpixel binning for robust grey values at half resolution, or (b) illuminate with a single colour matching one filter (e.g. green LED) and use the corresponding raw sites. Characterise the residual bias against a reference.

## Bit depth and RGB48

RGB48 (`RGB16`) stores 16 bits per channel, usually carrying 10–14 meaningful bits from the sensor. It is used when colour data must remain linear and precise (colour measurement, HDR, scientific imaging). The memory and bandwidth cost is double that of RGB24 and six times that of `BayerRG8` — usually it is better to transmit RAW Bayer at 12 bits and demosaic to RGB48 only on the host if needed.

## Summary

* RGB24 = 3 B/px; **OpenCV uses BGR**; memory byte order may differ from the order in a packed word name.
* Grayscale is one sample/px; binary images are usually stored as 0/255 bytes.
* **Luma** ($Y'$, gamma-encoded) ≠ **luminance** ($Y$, linear).
* Gray weights: **BT.601** 0.299/0.587/0.114, **BT.709** 0.2126/0.7152/0.0722; results differ, and applying them to gamma-encoded values is an approximation.
* **YCbCr** = luma + two colour differences; BT.601 limited range: $Y' = 16 + 219E'_Y$, $C_b = 128 + 224(B' - E'_Y)/1.772$, $C_r = 128 + 224(R' - E'_Y)/1.402$. Full range (JFIF) uses 0–255.
* Subsampling: 4:4:4 = 3 B/px, 4:2:2 = 2 B/px, 4:2:0 = 1.5 B/px (8-bit).
* Layouts: YUYV/UYVY (interleaved 4:2:2), NV12/NV21 (semi-planar 4:2:0), I420/YV12 (planar 4:2:0).
* A colour camera can output mono, but it is **not** a native monochrome sensor: fewer photons, interpolated values, no NIR.

## Revision questions

1. What byte order does OpenCV expect for a 3-channel 8-bit image?
2. What is the difference between luma and luminance?
3. Convert (200, 100, 50) to gray with BT.601 and BT.709 weights.
4. Why does applying luminance weights to sRGB-encoded values give a different result from the linear computation?
5. Write the BT.601 limited-range equations for Y', Cb and Cr.
6. What does Y' = 16 mean in limited range, and what happens if it is displayed as full range?
7. Compute the bytes per pixel for 4:2:2 and 4:2:0 at 8 bits.
8. Describe the memory layout of NV12 and I420.
9. What symptom suggests U and V are swapped?
10. Give three reasons a native mono sensor outperforms a colour sensor's Mono8 output for measurement.
