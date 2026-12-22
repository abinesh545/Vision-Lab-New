## Selecting a 3D technology

Work through these questions in order. Each one eliminates candidates.

1. **What must be measured?** A single dimension (distance, thickness, height): point sensor or light curtain. A profile: laser line. A full surface: stereo, structured light or ToF.
2. **What accuracy, at what distance?** Use the Z² law for triangulation. If the needed accuracy at the needed distance is below about 0.5 % of Z, ToF and passive stereo are unlikely to make it.
3. **Is there motion?** A moving part favours laser line (motion is part of the method) or single-shot methods (stereo, ToF). Multi-shot structured light needs the part to stop, or very short sequences.
4. **What are the surfaces?** Transparent/mirror: confocal or special techniques. Dark: laser or more exposure. Shiny: blue laser, multiple viewing angles, polarisation.
5. **What environment?** Sunlight favours LiDAR, laser with narrow filters, or passive stereo. Dust and vibration favour light curtains and robust ToF.
6. **What is the budget and integration effort?** Count the sensor plus processing, calibration, enclosure and validation, not just the sensor price.

> [!EXAMPLE] Three quick selections
> * **Glass thickness of a smartphone cover**, ±2 µm: confocal chromatic (single-sided multi-layer measurement).
> * **Pallet volume at a dock door**, ±10 mm over 2 m³: ToF or active stereo above the pallet, or a light-curtain gate with a forklift-speed check.
> * **Solder paste height on PCBs**, ±5 µm while moving on a conveyor: laser line triangulation (µm-class head) or structured-light SPI machines with a stop-and-go stage.

## Calibration and validation common to all

* **Intrinsic calibration**: sensor-internal (factory LUT for profilers, ToF temperature/phase calibration, stereo intrinsics/extrinsics).
* **Extrinsic calibration**: sensor to world/conveyor/robot frame (plane fits, hand-eye, reference targets).
* **Validation**: measure reference artefacts (gauge blocks, spheres, step targets, reference boxes) across the full working volume. Report **repeatability** (scatter) and **bias** (offset to the reference) separately. See measurement system analysis in [Module 24](/learn/cv-algorithms?s=measurement-validation).
* **Environmental tests**: temperature (warm-up drift), ambient light changes, vibration, dirt on windows.

> [!MISCONCEPTION] "The datasheet accuracy is what I'll get"
> Datasheet figures are measured on cooperative targets under controlled conditions. Your surfaces, distances, angles, motion and temperature define the real number. Budget for a feasibility test with real parts before committing.

## Troubleshooting

| Symptom | Likely technology | Cause | Remedy |
|---|---|---|---|
| Holes on plain flat areas | Passive stereo | No texture to match | Add a projector (active stereo) or texture lighting |
| Rounded inner corners, bent floor near walls | iToF | Multipath | Reduce reflective surroundings, multipath-aware processing, change viewing angle |
| Points floating between object and background | ToF / stereo | Flying (mixed) pixels | Depth-discontinuity and confidence filtering |
| Object reported much closer than it is | iToF | Phase wrap beyond $c/2f$ | Dual-frequency mode, limit range |
| Ripple with the fringe period | Structured light | Projector gamma / non-sinusoidal fringes | Gamma calibration, more phase steps |
| Smeared or broken surfaces on moving parts | Structured light | Motion during the sequence | Shorter sequence, stop the part, single-shot method |
| Depth gets worse outdoors | Active stereo / iToF / structured light | Sunlight overwhelms projected light | Shade, narrow filters, laser/LiDAR, passive stereo |
| Missing data behind steps | Laser / structured light | Occlusion (baseline) | Second camera/view, smaller angle |
| Ghost objects in a light curtain | Light curtain | Dirty optics, misalignment, reflections | Clean, realign, check muting/reflective surfaces |

## Industrial use

* **Electronics and semiconductors**: confocal (wafer, glass), µm laser line (solder, coplanarity), structured light (SPI/AOI 3D).
* **Automotive**: laser line (gap & flush, seams), structured light (body panels, castings), stereo/structured light for bin picking.
* **Logistics and airports**: ToF/active stereo and laser line for parcel and baggage dimensioning, light curtains for height/width gates. See [Module 25](/learn/case-studies).
* **Wood, steel and process industries**: large-range laser triangulation, LiDAR and light curtains on logs, slabs and coils.
* **Robotics**: active stereo and structured light for picking, LiDAR and ToF for navigation and safety.

## Summary

* Triangulation methods (laser, stereo, structured light, point sensors) have depth error roughly ∝ Z²/(f·B). Time-of-flight methods have error roughly constant with distance, set by timing/phase noise.
* Passive stereo needs texture. Active stereo adds an uncalibrated IR pattern. Structured light uses a *calibrated* projector with Gray code + phase shifting for dense, accurate, multi-shot 3D.
* N-step phase shifting: φ = atan2(Σ I sin δ, Σ I cos δ). The modulation B is a per-pixel quality map. The Gray code fixes the fringe order.
* dToF: d = c·t/2 (1 ns ↔ 15 cm). iToF: d = c·φ/(4π f), unambiguous range c/(2f) (100 MHz → 1.5 m). Multipath and flying pixels are systematic errors.
* LiDAR is long-range ToF with cm-class accuracy. Confocal chromatic sensors measure shiny/transparent surfaces and layer thickness at nm–µm resolution over small ranges.
* Measuring light curtains give robust silhouettes with resolution of one beam pitch and length resolution v × t_scan. They are not safety devices.
* Select by measurand → accuracy at distance → motion → surfaces → environment → cost, and validate on real parts.

## Revision questions

1. Why does the depth error of triangulation methods grow with Z² while that of ToF does not?
2. What is the difference between passive stereo, active stereo and structured light?
3. How many Gray-code patterns are needed to label 128 fringe periods? Why use Gray rather than plain binary code?
4. Compute the wrapped phase from four phase-shifted intensities. What does the modulation B tell you?
5. A 100 MHz iToF camera sees an object at 2.0 m. What depth does it report without unwrapping, and how does dual-frequency operation fix it?
6. Explain multipath and flying pixels, and their effect on box dimensioning.
7. When would you choose a confocal chromatic sensor instead of a laser triangulation point sensor?
8. A measuring light curtain has 5 mm pitch and a 6 ms scan time on a 1 m/s conveyor. What are the height and length resolutions?
9. Which technologies are most affected by sunlight, and why?
10. Walk through the technology selection procedure for a moving, shiny, metal part needing ±50 µm.
