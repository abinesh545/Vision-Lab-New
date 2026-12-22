A silicon photodiode counts electrons. An electron created by a red photon is indistinguishable from one created by a blue photon — the photodiode is **colour-blind**. Every colour camera therefore has to add something that separates wavelengths *before* the light reaches the silicon. In almost every industrial colour area-scan camera this is a **colour filter array (CFA)**, most often the **Bayer pattern**. This chapter explains what that filter physically is, what each pixel really measures, how the data looks in memory, and what it costs you compared with a monochrome sensor.

```widget
diagram:m08-bayer-patterns
```

## Monochrome and colour sensors

A **native monochrome sensor** has no colour filters. Every photosite receives the full spectrum that the optics pass (often roughly 350–1,000 nm for silicon, unless an IR-cut filter is fitted) and reports one value: total collected charge weighted by the QE curve.

A **colour sensor** is, in nearly all machine-vision cameras, *the same silicon* with one extra layer: a mosaic of tiny colour filters, one per photosite. Manufacturers frequently offer a sensor in both variants (often distinguished by a suffix in the part number); the pixel array, ADC and readout are the same.

> [!PRINCIPLE] What a colour sensor actually measures
> Each photosite measures **one number**: the charge produced by light that passed **its own** filter. A "red" photosite reports how much red-band light arrived; it says nothing about green or blue at that location. Full RGB per pixel is *estimated* later by interpolation (demosaicing).

> [!MISCONCEPTION] "A 5-megapixel colour camera measures 5 million RGB triples."
> No. An individual Bayer photosite does **not** measure all three RGB channels. A 5 MP Bayer sensor makes 5 million single-colour measurements: 2.5 million green, 1.25 million red and 1.25 million blue. The other 10 million colour values of the RGB output image are interpolated.

Alternatives exist but are niche in industrial area-scan: three-chip prism cameras (one sensor per colour, true RGB per pixel), multi-line trilinear line-scan sensors, stacked-photodiode sensors that use absorption depth, and multispectral/polarisation filter mosaics that follow the same "one filter per pixel" idea with other filter types.

## The colour filter array

### Engineering dossier: Bayer CFA

| Aspect | Detail |
|---|---|
| What is it? | A repeating 2×2 mosaic of red, green and blue absorptive filters, one filter per photosite, with two greens per tile. |
| Why is it needed? | Silicon cannot distinguish wavelengths; filters give each photosite a known spectral response. |
| Physical / mathematical principle | Spectral filtering: signal $= \int \Phi(\lambda)\,T_c(\lambda)\,\eta(\lambda)\,d\lambda$ for filter colour $c$. |
| Internal operation | Light → microlens → colour filter absorbs out-of-band light → photodiode collects in-band photons. |
| Hardware involved | Pigment/dye filter layer (sub-µm thick) deposited lithographically on the wafer. |
| Algorithms / protocols | Demosaicing (next chapter); PFNC Bayer pixel format names. |
| Input representation | Broadband light at each pixel. |
| Output representation | One sample per photosite, from a known colour channel. |
| Interface to next component | Photodiode → ADC → RAW Bayer buffer (`BayerRG8`, `BayerRG12p` …). |
| Key engineering parameters | Pattern phase (RGGB/BGGR/GBRG/GRBG), filter transmission curves, IR leakage, crosstalk. |
| Selection & configuration | Choose colour only when colour information is needed; select pattern-correct demosaic. |
| Common misconceptions | "Each pixel is RGB." "The pattern is the same regardless of ROI/flip." |
| Limitations | ≈ ½–⅔ of light absorbed by filters; interpolation artefacts; reduced effective resolution. |
| Troubleshooting | Magenta/green or blue/orange casts → wrong pattern phase. |
| Industrial use | Colour sorting, food grading, wire-colour checks, label inspection. |

### Physical position in the pixel stack

From top to bottom, a colour photosite consists of:

1. **Microlens** — focuses incoming light into the pixel.
2. **Colour filter** — directly beneath the microlens, above the silicon (in FSI sensors above the metal stack; in BSI sensors directly on the thinned back surface).
3. **Planarisation / anti-reflection layers**.
4. **Silicon photodiode** — converts photons that got through the filter into electrons.

Because the filter sits between the lens and the photodiode, filter misalignment or light arriving at steep angles can let light through the *neighbour's* filter → **optical crosstalk**, which desaturates colours and is partly corrected by the colour correction matrix in the ISP.

### Filter transmission and the IR problem

Typical red, green and blue pigment filters have broad, overlapping pass bands and — importantly — all of them become largely **transparent in the near-infrared** (above ~700–800 nm). Without an IR-cut filter, NIR light adds roughly equal signal to all three channels, washing out colours. Most colour machine-vision cameras therefore have an IR-cut filter in front of the sensor (check whether yours does — it matters if you plan to use NIR illumination).

> [!ESTIMATE] Light lost in the filter
> Each filter passes roughly one third of the visible spectrum, and its in-band peak transmission is below 100 %. Compared with a monochrome version of the same sensor under white light, each colour channel collects very roughly 25–50 % of the electrons. Exact values come from the QE curves in the datasheet or EMVA 1288 report for each channel.

## The four Bayer phases

The Bayer mosaic is always "two greens on one diagonal, red and blue on the other", but where the tile *starts* — at pixel (0,0) — determines its name. Names are read left-to-right, top-to-bottom over the first 2×2 tile:

| Name | Row 0 | Row 1 | PFNC 8-bit format |
|---|---|---|---|
| RGGB | R G | G B | `BayerRG8` |
| BGGR | B G | G R | `BayerBG8` |
| GBRG | G B | R G | `BayerGB8` |
| GRBG | G R | B G | `BayerGR8` |

In GenICam PFNC the two letters after "Bayer" are the first two pixels of the first row, so `BayerRG` = RGGB, `BayerGB` = GBRG, and so on.

> [!WARNING] OpenCV names the pattern differently
> OpenCV's classic codes (`COLOR_BayerBG2BGR`, …) name the pattern by the **second row, second and third columns** — not by the first two pixels. A camera delivering `BayerRG8` (RGGB) is therefore converted with OpenCV's `COLOR_BayerBG2BGR` in the classic naming. Newer OpenCV 4.x versions also provide explicit four-letter names (`COLOR_BayerRGGB2BGR`, …). Baumer documents exactly this mismatch: https://www.baumer.com/ca/en/service-support/technical-information-industrial-cameras/baumer-gapi-and-opencv/a/baumer-gapi-and-opencv — always check the conversion code against a known red object.

