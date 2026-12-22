The sensor delivers a mosaic of single-colour, linear, slightly offset and noisy samples ([Colour Filter Arrays & Bayer](/learn/bayer-cfa)). What you see on screen — a clean, colour-correct, pleasant RGB picture — is the output of a chain of algorithms called the **image signal processor (ISP)**. For a machine-vision engineer the ISP matters twice: once because it determines what your algorithms receive, and again because many of its "improvements" (gamma, sharpening, noise reduction) are designed for human viewers and can **bias measurements**.

```widget
diagram:m09-isp-pipeline
```

## The canonical ISP pipeline and why order matters

| # | Stage | Domain | Purpose |
|---|---|---|---|
| 1 | Black-level correction | RAW, linear | Remove pedestal / dark offset so that zero light = 0 |
| 2 | Defective pixel correction | RAW | Replace hot/dead pixels |
| 3 | Lens shading correction | RAW | Flatten vignetting and colour shading |
| 4 | White balance | RAW | Equalise channel gains so grey is grey |
| 5 | Demosaicing | RAW → RGB | Estimate the two missing colours at each pixel |
| 6 | Colour correction matrix | RGB, linear | Sensor RGB → standard (e.g. linear sRGB) primaries |
| 7 | Noise reduction | RGB / YUV | Suppress temporal and spatial noise |
| 8 | Gamma / tone mapping | RGB | Linear → perceptual encoding (sRGB) |
| 9 | Sharpening | RGB / luma | Enhance edges for viewing |
| 10 | Colour space conversion / output | RGB → YUV / Mono | Output format, chroma subsampling |

This is a common arrangement; real ISPs differ (noise reduction is often done partly in the Bayer domain, sharpening often on luma only). The *reasons* behind the order are more important than the exact list:

> [!PRINCIPLE] Ordering rules
> * **Black level first**: every later stage that multiplies (white balance, CCM, shading gains) assumes zero light = zero code. Multiplying an offset shifts colours and grey levels.
> * **Defects before demosaicing**: interpolation spreads one hot pixel into a 3×3 or 5×5 coloured blotch; correcting a single raw sample is easy.
> * **Linear operations in linear space**: white balance, shading, CCM and demosaicing interpolation assume signals proportional to light. Apply them **before** gamma.
> * **White balance before demosaicing**: many demosaic algorithms use inter-channel correlation (colour differences); unbalanced channels make those differences wrong and increase false colour.
> * **Sharpening late**: sharpening amplifies noise; doing it after noise reduction avoids enhancing what NR should remove.

## Black-level correction

### Engineering dossier: black level

| Aspect | Detail |
|---|---|
| What is it? | Subtraction of the dark offset (pedestal) from every raw sample. |
| Why is it needed? | Sensors add an offset so noise around zero is not clipped; linear maths needs zero = no light. |
| Physical / mathematical principle | $x' = \max(x - b, 0)$, optionally per channel / per column. |
| Internal operation | Optical black (shielded) pixels measure the dark level each frame; a clamp loop tracks it. |
| Hardware involved | Optical-black rows/columns on the sensor, digital subtractor. |
| Algorithms / protocols | GenICam `BlackLevel`, `BlackLevelSelector`. |
| Input representation | Raw DN with offset. |
| Output representation | Raw DN, zero-referenced. |
| Interface to next component | Defect correction / shading. |
| Key engineering parameters | Offset value, per-channel offset, drift with temperature. |
| Selection & configuration | Keep a small positive pedestal in output if you do your own processing — clipping at 0 biases dark means. |
| Common misconceptions | "Black level is a brightness control." It is a calibration offset. |
| Limitations | Clipping negative noise biases the mean of very dark regions upwards. |
| Troubleshooting | Colour cast in shadows, grey ramps not passing through zero → offset not subtracted. |
| Industrial use | Essential before any radiometric/photometric measurement or flat-field correction. |

> [!CALCULATED] Why the offset must go before white balance
> 12-bit raw, black level 64 DN. A dark grey patch reads R = 164, G = 264, B = 189 (including offset). Correct gains (from linear data) are $g_R = 2.0$, $g_B = 1.6$.
> * Correct: subtract first → R = 100, G = 200, B = 125 → ×gains → 200, 200, 200 (neutral).
> * Wrong: gains on offset data → R = 328, G = 264, B = 302.4 → a pink cast in the shadows.

## Defective pixel correction

Hot pixels (high dark current), dead/stuck pixels and RTS "blinkers" exist in every sensor. Two approaches:

* **Static map**: factory or user-calibrated list of coordinates; replace each with an interpolation of **same-colour** neighbours (distance 2 in a Bayer mosaic).
* **Dynamic detection**: compare each sample with its same-colour neighbours; if it deviates by more than a threshold from the median/min/max, replace it.

> [!WARNING] Dynamic defect correction can remove real features
> A genuine one-pixel feature (a star, a laser speckle, a tiny particle) looks exactly like a hot pixel. For metrology or particle detection, prefer a static defect map and disable aggressive dynamic correction.

## Lens shading correction

Vignetting (natural $\cos^4\theta$ fall-off, mechanical vignetting, microlens–CRA mismatch) makes corners darker, and often colour-dependent. Correction multiplies each sample by a position- and channel-dependent gain from a calibration map:

$$
x'(i,j,c) = x(i,j,c) \cdot G_c(i,j), \qquad G_c(i,j) = \frac{\bar{F}_c}{F_c(i,j)}
$$

where $F_c$ is a flat-field image of a uniform target. The cost: corner pixels are amplified, so their noise is amplified too.

