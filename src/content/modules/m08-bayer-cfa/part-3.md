### Worked example: reading a 4 × 2 BayerRG8 buffer

> [!EXAMPLE] Interpreting raw bytes
> A `BayerRG8` image, width 4, receives these 8 bytes (row 0 then row 1):
> `C8 64 C6 62 66 1E 64 20`
>
> | | col 0 | col 1 | col 2 | col 3 |
> |---|---|---|---|---|
> | row 0 | R = 200 | G = 100 | R = 198 | G = 98 |
> | row 1 | G = 102 | B = 30 | G = 100 | B = 32 |
>
> Reading: red samples ≈ 199, green ≈ 100, blue ≈ 31 — a uniform orange-ish surface (before white balance). Note that *no* location has all three values; e.g. at (0,0) we know R = 200 but G and B must be estimated from neighbours.
> If the same bytes were wrongly interpreted as `BayerGR8` (GRBG), the decoder would treat 200 and 198 as *green*, 100 and 98 as *red* — producing a strongly green-tinted image.

## Before and after demosaicing

| | RAW Bayer (`BayerRG8`) | Demosaiced (`RGB8`) |
|---|---|---|
| Samples per pixel | 1 | 3 |
| Measured values per pixel | 1 | 1 (other 2 interpolated) |
| Bytes per pixel (8-bit) | 1 | 3 |
| Linear? | Yes (raw sensor response, after black level) | Depends: often gamma-encoded and colour-corrected |
| Where produced | Sensor | Camera ISP or host |
| Best for | Storage, transmission, custom pipelines | Display, colour analysis |

Transmitting RAW Bayer and demosaicing on the host uses one third of the link bandwidth compared with RGB24 — often the deciding factor on GigE or USB links (see the ISP chapter: [Camera-side ISP vs host-side processing](/learn/isp-demosaicing?s=camera-side-isp-vs-host-side-processing)).

```widget
sim:bayer-demosaic
```

## Mono vs colour sensors for measurement

### Engineering dossier: choosing mono or colour

| Aspect | Detail |
|---|---|
| What is it? | The decision whether a measurement camera needs a CFA. |
| Why is it needed? | Colour costs light, resolution and NIR response; it is only worth paying if the task needs colour. |
| Physical / mathematical principle | Filter transmission (light), sampling density (resolution), filter NIR behaviour. |
| Internal operation | Mono: every pixel full-spectrum. Colour: 1 channel per pixel + interpolation. |
| Hardware involved | Same silicon; CFA layer; IR-cut filter on colour models. |
| Algorithms / protocols | Colour: demosaic + WB + CCM. Mono: none needed. |
| Input representation | Light. |
| Output representation | Mono8/12 vs Bayer → RGB. |
| Interface to next component | Measurement algorithms (edges, blobs, OCR). |
| Key engineering parameters | Effective resolution, QE per channel, SNR at given light. |
| Selection & configuration | Gauging / dimension measurement → mono. Colour verification → colour. Mono + coloured light can separate many colours. |
| Common misconceptions | "Colour camera converted to grey = mono camera." No — see below. |
| Limitations | Mono cannot tell red from green objects of equal grey value. |
| Troubleshooting | Edge measurements on a colour camera noisier/biased → use raw green channel or switch to mono. |
| Industrial use | Most metrology uses mono; colour for sorting, presence-of-colour, print checks. |

| Criterion | Monochrome sensor | Bayer colour sensor |
|---|---|---|
| Spatial sampling | Every pixel measures the scene | Green: 50 %, R/B: 25 % each; detail between samples is interpolated |
| Light efficiency | All in-band photons counted | Filters absorb much of the light (estimate: 2–3× fewer electrons per pixel under white light) |
| NIR imaging | Full NIR response of silicon (no IR-cut filter) | IR-cut filter usually fitted; filters leak NIR unequally |
| Edge accuracy | Best; no interpolation artefacts | Zipper, false colour near edges; sub-pixel edge bias possible |
| Colour information | None (use coloured lighting/filters to create contrast) | Yes |
| Data per frame (8-bit) | 1 B/px | 1 B/px raw, 3 B/px after demosaic |

> [!TIP] Getting colour contrast with a mono camera
> Illuminate with a colour that is absorbed by the feature and reflected by the background (e.g. red light makes red marks bright and blue/green marks dark). A mono camera plus a narrow-band LED and matching bandpass filter often beats a colour camera for detecting a single colour feature, with better resolution and ambient-light rejection.

