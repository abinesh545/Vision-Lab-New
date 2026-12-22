## Troubleshooting Bayer data

| Symptom | Likely cause | Check / fix |
|---|---|---|
| Strong green tint with magenta fringes, fine "maze" texture | Green and R/B sites swapped (e.g. RGGB decoded as GRBG or GBRG) — one-pixel phase error | Shift the pattern by one column or row; verify ROI offsets and mirroring |
| Red and blue swapped (blue skin, orange sky) | RGGB decoded as BGGR, or RGB vs BGR channel order | Check pattern name and output channel order (OpenCV uses BGR) |
| Grey image with a fine checkerboard texture | RAW Bayer displayed as `Mono8` | Demosaic first |
| Colours correct in the camera viewer, wrong in your code | Different naming convention (PFNC vs OpenCV) | Map `BayerRG` → OpenCV classic `BG`, or use four-letter codes |
| Colours wrong only after setting a ROI | Odd `OffsetX`/`OffsetY` changed the phase | Use even offsets or update the pattern |
| Noisy salt-and-pepper image with faint structure | Packed `BayerRG12p` read as `BayerRG12` or MIPI RAW12 | Use the matching unpacker |
| Very dark image | 12-bit data in a 16-bit container displayed as 16-bit | Scale by 16 (see the ADC chapter) |
| Coloured fringes at sharp black/white edges | Demosaicing artefacts (false colour), or lens lateral chromatic aberration | Better demosaic; check lens; measure on green channel |
| Moiré on fine periodic textures (fabric, screens) | Aliasing — R/B sampled at half density | Optical low-pass, defocus slightly, higher resolution, or mono |

> [!EXAMPLE] Quick pattern test
> Put a saturated red object in the field of view. Grab RAW, and print the 2×2 tile of values at a location inside the object. The largest value marks the red site. If it is at (0,0) → RGGB; at (0,1) → GRBG; at (1,0) → GBRG; at (1,1) → BGGR.

## Industrial use

* **Colour verification and sorting**: fruit grading, pharmaceutical tablet colour, cable/wire colour order, LED colour checks — needs a colour sensor, a stable illuminant and white-balance calibration.
* **Print and label inspection**: colour registration, presence of coloured marks.
* **Robotics / pick-and-place**: colour often used as an easy segmentation cue.
* **Metrology**: usually monochrome. When a colour camera must be used for gauging, measure on the raw green sites (quincunx, 50 % density) or on a properly demosaiced luminance image, and characterise the bias.

## Summary

* Silicon is colour-blind; a **CFA** places one colour filter above each photodiode, **below the microlens**.
* The **Bayer** pattern (US 3,971,065, 1976) uses 50 % green, 25 % red, 25 % blue; green is the luminance proxy.
* **An individual Bayer photosite does NOT measure all three RGB channels** — it produces exactly one sample of one colour. RGB per pixel is interpolated.
* The four phases **RGGB, BGGR, GBRG, GRBG** are the same mosaic starting at different pixels; ROI offsets and mirroring change the phase.
* PFNC names: `BayerRG8/10/12/16` (unpacked) and `BayerRG10p/12p` (packed, LSB-first). MIPI RAW10/RAW12 pack differently.
* Each photosite → one ADC sample. Demosaicing to RGB24 **triples** the data without adding measured information.
* Mono sensors offer more light, true per-pixel resolution and NIR response; colour sensors trade those for colour information.

## Revision questions

1. Why can a bare silicon sensor not see colour?
2. Describe the vertical order of microlens, colour filter and photodiode in a colour pixel.
3. How many red, green and blue samples does a 1920 × 1200 Bayer sensor deliver?
4. Why does the Bayer pattern contain twice as many green elements?
5. An RGGB sensor is read with `OffsetX = 1`. What pattern does the image have?
6. Why must `BayerRG10p` not be decoded with a MIPI RAW10 unpacker?
7. Compute the size of a 2448 × 2048 frame as `BayerRG12p` and as `RGB8`.
8. What visual symptom indicates RGGB data decoded as GRBG?
9. Give three reasons a mono sensor is preferred for dimensional measurement.
10. How does OpenCV's classic Bayer naming differ from PFNC naming?
