
## Why megapixel ratings are not enough for measurement

### Engineering dossier: lens fitness for metrology

| Aspect | Detail |
|---|---|
| What is it? | The set of lens properties that, beyond nominal resolution, decide measurement accuracy. |
| Why is it needed? | A lens that produces "sharp-looking" images can still produce wrong dimensions. |
| Physical / mathematical principle | Measurement error = scale error + distortion residual + perspective error + edge-location noise + mechanical drift. |
| Internal operation | Each lens property feeds one or more terms of the uncertainty budget. |
| Hardware involved | Lens, mount, camera, fixture, calibration target. |
| Algorithms / protocols | Calibration (pinhole + Brown–Conrady), sub-pixel edge detection, GUM uncertainty budget. |
| Input representation | Datasheet MTF, distortion, telecentricity, DOF; measured calibration residuals. |
| Output representation | Expected measurement uncertainty (µm, k = 2). |
| Interface to next component | Measurement software and the uncertainty budget ([calculations](/learn/optical-calculations)). |
| Key engineering parameters | MTF at Nyquist, distortion and its stability, telecentric slope, DOF at working N, focus/iris lockability, thermal stability. |
| Selection & configuration | Choose for the worst-case condition (edge of field, edge of DOF, temperature extremes). |
| Common misconceptions | "5 MP lens + 5 MP camera = 5 MP accuracy". |
| Limitations | Datasheets rarely give MTF at your distance or thermal data; testing is required. |
| Troubleshooting | Systematic errors that vary across the field → distortion/calibration; vary with part height → perspective; vary with time → mechanics/temperature. |
| Industrial use | Gauging, alignment, robot guidance. |

| Factor | Why the MP rating does not cover it | Effect on measurement |
|---|---|---|
| MTF across the field | MP class says nothing about corner contrast or contrast at your N and distance | Edge position noise and bias increase where MTF is low |
| Distortion | 0.55 % = ~9 px at a 1/1.8″ corner | Systematic position error unless calibrated; calibration residuals remain |
| Telecentricity | Conventional lenses change scale with object distance | 17 µm error for 0.1 mm height change at 7.5 mm off-axis and 44 mm distance (see [lens optics](/learn/lens-optics)) |
| Depth of field | Varies with N and m | Defocused edges shift and widen |
| Calibration | Scale and distortion must be measured for this lens, at this focus, iris and distance | Without it, mm/px is a guess |
| Sub-pixel algorithm | Precision depends on edge contrast (MTF) and SNR | 1/5–1/10 px only with good edges and high SNR |
| Mechanical stability | Focus/iris rings, C-mount thread, lens weight | Drift of scale and position over time and temperature |
| Chromatic effects | White light + colour camera | Colour-dependent edge positions |

> [!PRINCIPLE] Resolution is necessary, not sufficient
> Lens resolution (MTF) determines how precisely an edge can be **located** (repeatability). Accuracy also requires that the located position is correctly **mapped** to millimetres: that is the job of calibration, low distortion, constant magnification (telecentricity) and mechanical stability.

## Troubleshooting lens-related problems

| Symptom | Likely spec-related cause | Action |
|---|---|---|
| Dark or soft corners | Image circle < sensor diagonal | Lens for larger format |
| Cannot focus at the required distance | Below MOD | Extension tube, different f, macro lens |
| Cannot reach infinity focus | CS lens on C camera; extra spacer | Remove spacer, correct mount |
| Image never quite sharp on small-pixel sensor | Lens rated for larger pixels | Higher-resolution lens class |
| Sharp at f/4, soft at f/11 | Diffraction | Open aperture, use blue light, accept less DOF |
| Calibration drifts after a shift | Focus/iris ring moved, lens loosened | Lock screws, thread-locker, lens support |
| Colour fringes at edges | Lateral chromatic aberration | Mono camera + narrowband light |

## Summary

* "OPT 12 mm 1:1.8 C 2/3-inch 5 MP" encodes focal length (12 mm), maximum aperture (f/1.8, D = 6.67 mm), C-mount (1″-32 UN, FFD 17.526 mm), maximum sensor format (2/3″ ≈ 11 mm image circle) and a resolution class (≈ 3.45 µm pixels, ≈ 145 lp/mm).
* The case-study lens is the OPT-C1218-5M: published as up to 140 lp/mm, distortion < 0.55 % (one source < 0.7 %), F1.8–F16, WD 150 mm – ∞ (distributor data).
* CS-mount FFD is 12.526 mm: C lens on CS camera needs a 5 mm spacer; CS lens on C camera cannot focus.
* The "inch" format comes from vidicon tubes: diagonal ≈ inch × 16 mm.
* A sensor is covered when its diagonal ≤ image circle; the 1/1.8″ VCXU.2-57C (8.78 mm) fits a 2/3″ lens.
* The 2.74 µm pixels of the VCXU.2-57C (Nyquist 182.5 lp/mm) exceed what a 140 lp/mm lens delivers: the system is lens-limited.
* FOV at the 150 mm MOD on this camera is ≈ 78 × 65 mm; smaller fields need extension, a different lens or a telecentric lens.
* Lens selection is a 12-step process from task definition to prototype measurement; MP rating is only the first filter.

## Revision questions

1. Decode each token of "12 mm 1:1.8 C 2/3-inch 5 MP".
2. What is the entrance-pupil diameter of a 12 mm f/1.8 lens?
3. Why does a CS-mount lens not work on a C-mount camera, while the reverse works with a spacer?
4. Explain the origin of the "inch" sensor format and estimate the diagonal of a 1/1.8″ sensor.
5. Compute the horizontal angle of view of a 12 mm lens on a sensor 6.751 mm wide.
6. What does a 5 MP rating imply for a 2/3″ lens in lp/mm, and why is that not a guarantee of image quality?
7. A lens resolves 140 lp/mm. To what pixel pitch does that correspond, and what happens on a 2.74 µm sensor?
8. Compute the FOV and object pixel size of the 12 mm lens on the VCXU.2-57C at u = 150 mm.
9. List the steps of a systematic lens selection.
10. Name five factors beyond the MP rating that determine measurement accuracy.
11. How many pixels does 0.55 % distortion displace a corner point on a 1/1.8″, 2.74 µm sensor?
