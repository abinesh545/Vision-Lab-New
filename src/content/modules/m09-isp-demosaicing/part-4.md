## Noise reduction and sharpening

**Noise reduction (NR)** ranges from simple spatial filters (Gaussian, median, bilateral) to temporal filters (averaging aligned frames) and advanced non-local methods. Chroma noise is often filtered more strongly than luma, because the eye is less sensitive to colour detail.

**Sharpening** is usually an *unsharp mask*:

$$
y = x + k\,(x - \text{blur}(x))
$$

> [!CALCULATED] Halo from an unsharp mask
> 1-D step: [100, 100, 100, 200, 200, 200]; 3-tap box blur; $k = 1$.
> * Index 2: blur $= (100 + 100 + 200)/3 = 133.3$ → $y = 100 + (100 - 133.3) = 66.7$ (undershoot).
> * Index 3: blur $= (100 + 200 + 200)/3 = 166.7$ → $y = 200 + (200 - 166.7) = 233.3$ (overshoot).
> The edge now has dark and bright **halos** of ±33 grey levels.

> [!WARNING] NR and sharpening vs measurement
> Halos shift gradient maxima and threshold crossings, create false double edges, and distort profile widths (e.g. laser line widths, print line widths). Spatial NR blurs small defects and rounds corners; temporal NR smears moving objects. For metrology set sharpening to 0, NR off (or characterised), gamma 1.0 — and do any necessary filtering yourself with known kernels.

## Camera-side ISP vs host-side processing

### Engineering dossier: where to run the ISP

| Aspect | Detail |
|---|---|
| What is it? | Choosing whether demosaicing, colour correction etc. run in the camera or on the PC/embedded host. |
| Why is it needed? | It decides link bandwidth, host CPU load, latency and data fidelity. |
| Physical / mathematical principle | RAW8 = 1 B/px; RGB24 = 3 B/px; YUV422 = 2 B/px. |
| Internal operation | Camera FPGA ISP streams RGB; or camera sends RAW and host demosaics (CPU SIMD / GPU). |
| Hardware involved | Camera FPGA/ASIC; host CPU, GPU, frame grabber FPGA. |
| Algorithms / protocols | GenICam `PixelFormat` selects what the camera sends. |
| Input representation | RAW Bayer. |
| Output representation | RAW to the host, or RGB/YUV/Mono. |
| Interface to next component | GigE Vision, USB3 Vision, CoaXPress, MIPI. |
| Key engineering parameters | Bandwidth, host load, latency, algorithm quality and control. |
| Selection & configuration | Bandwidth-limited links → send RAW. Weak host → camera ISP. Measurement → RAW for full control. |
| Common misconceptions | "RGB from the camera is higher quality." It is the same data, interpolated earlier and larger. |
| Limitations | Camera ISPs are fixed-function; host ISPs cost CPU/GPU time. |
| Troubleshooting | Dropped frames with RGB8 but not with BayerRG8 → link saturated. |
| Industrial use | High-speed colour inspection usually transmits RAW Bayer. |

> [!CALCULATED] Bandwidth of a 5 MP colour camera at 50 fps
> 2448 × 2048 = 5,013,504 px.
> * BayerRG8: 5,013,504 B × 50 = 250.7 MB/s.
> * RGB8 (RGB24): 15,040,512 B × 50 = 752.0 MB/s.
> A USB3 Vision link (practical payload in the order of 350–400 MB/s — estimate; depends on host controller) can carry the RAW stream but not the RGB stream. A GigE Vision link (~115–120 MB/s) carries neither at this rate.

## FPGA, DSP and vision-processor implementations

Camera ISPs process pixels as a **stream**, one (or a few) pixels per clock, without storing the full frame:

* **Line buffers**: a $k \times k$ kernel needs $k-1$ previous lines in on-chip RAM. A 5×5 Malvar demosaic on 2448-pixel lines at 12 bits needs $4 \times 2448 \times 12 = 117{,}504$ bits ≈ 14.7 kB of block RAM.
* **Fixed-point arithmetic**: coefficients are scaled integers. A CCM coefficient 1.6 in Q-format with 10 fractional bits is $\text{round}(1.6 \times 1024) = 1638$ (representing 1.5996). Accumulators are sized to avoid overflow, then rounded and saturated.
* **LUTs** implement gamma: a 12-bit-in, 8-bit-out gamma LUT has 4,096 entries of 1 byte.
* **Pipelining**: each stage adds a few clock cycles of latency, but throughput stays at one pixel per clock; total latency is typically a few lines, not a frame.
* **Vision processors / SoC ISPs** (e.g. in embedded MIPI systems) implement the same blocks in hardened logic with tunable parameters; GPUs on the host run demosaic kernels massively in parallel.

## Experiment with the pipeline

Use the simulation to vary the ISP stages and watch how a test scene changes. Pay attention to what happens to an edge profile when sharpening is on, and to shadow colours when black-level correction is skipped.

```widget
sim:isp-pipeline
```

## Troubleshooting ISP effects

| Symptom | Likely cause | Fix |
|---|---|---|
| Pink/green shadows | Black level not subtracted before WB/CCM | Order and value of black-level correction |
| Colour cast that changes with scene content | Auto white balance | Fixed calibrated gains |
| Bright/dark halos at edges | Sharpening | Disable for measurement |
| Small defects vanish | Dynamic defect correction / NR | Static defect map; NR off |
| Grey values not proportional to exposure | Gamma / LUT active | Gamma 1.0, LUT off |
| Corners noisier than centre | Lens shading gain | Expected; better optics or more light |
| Coloured fringes on B/W edges | Demosaic artefacts or lateral chromatic aberration | Better algorithm; check lens; mono camera |

## Summary

* The ISP turns the linear mosaic into viewable RGB: black level → defects → shading → white balance → **demosaic** → CCM → NR → gamma → sharpening → output.
* Order matters: offsets before gains, linear operations before gamma, defects before interpolation.
* **Bilinear** demosaicing averages 2 or 4 neighbours per missing value; **Hamilton–Adams** chooses the interpolation direction from gradients plus a Laplacian term; **Malvar–He–Cutler** adds a fixed Laplacian correction with 5×5 kernels.
* Artefacts: zipper, false colour, moiré, edge bias.
* CCM maps sensor RGB to standard RGB but amplifies noise; sRGB gamma ($V = 1.055L^{1/2.4} - 0.055$) is for viewing — keep data linear for measurement.
* Sharpening halos and NR distort measurements.
* Sending RAW (1 B/px) instead of RGB24 (3 B/px) cuts bandwidth by 3×.
* Hardware ISPs stream through line buffers with fixed-point maths.

## Revision questions

1. Why must black-level correction precede white balance?
2. Write the bilinear estimates of G at an R site and R at a Gb site.
3. How does Hamilton–Adams choose the interpolation direction?
4. Why do the Malvar–He–Cutler kernel weights sum to one?
5. Name three demosaicing artefacts and their causes.
6. What does a CCM do, and why does it increase noise?
7. Compute the sRGB 8-bit code for 18 % linear reflectance.
8. Why can sharpening bias sub-pixel edge measurements?
9. Compute the bandwidth saving of sending BayerRG8 instead of RGB8.
10. How many line buffers does a 5×5 streaming kernel need, and why?
