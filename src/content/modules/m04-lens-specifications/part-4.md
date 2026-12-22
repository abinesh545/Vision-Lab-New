
## Working distance, MOD, FOV and magnification

### Working distance and minimum object distance

* **Working distance (WD)**: distance from the **front of the lens** (front element or front mechanical edge) to the object. Datasheets give a range, e.g. "150 mm – ∞".
* **Minimum object distance (MOD)**: the closest object distance at which the lens can focus with its built-in focus travel. Some vendors measure MOD from the front of the lens, others from the sensor plane — read the drawing.

The thin-lens equation uses $u$ measured from the front principal plane, which lies somewhere inside (or outside) the lens. For back-of-envelope work we approximate $u \approx \text{WD}$ and flag the error. For a 12 mm lens the offset between front vertex and principal plane is typically several millimetres to a few tens of millimetres — negligible at 500 mm, significant at 50 mm.

> [!CALCULATED] FOV of the 12 mm lens on the VCXU.2-57C
> Sensor 6.751 × 5.612 mm, pixel 2.74 µm, thin-lens $m = f/(u - f)$, assuming $u \approx$ WD.
>
> | u (mm) | m | FOV H × V (mm) | Object pixel (µm/px) |
> |---|---|---|---|
> | 150 (MOD) | 12/138 = 0.0870 | 77.6 × 64.5 | 31.5 |
> | 300 | 12/288 = 0.0417 | 162.0 × 134.7 | 65.8 |
> | 500 | 12/488 = 0.0246 | 274.6 × 228.2 | 111.4 |
>
> Example row 1: $\text{FOV}_H = s_H/m = 6.751/0.08696 = 77.6$ mm; object pixel $= 2.74/0.08696 = 31.5$ µm.

The smallest field this lens can image without accessories is therefore about **78 × 65 mm**. To see a smaller field you need either an **extension tube** (adds image distance, enables closer focus), a **longer focal length** at a larger distance, or a **macro / telecentric** lens designed for that magnification. The [calculations module](/learn/optical-calculations) works this through for a 15 × 15 mm field.

### Optical magnification

$$
m = \frac{s}{\text{FOV}} = \frac{v}{u} \approx \frac{f}{u - f}
$$

A datasheet that lists a "magnification range" (e.g. 0 – 0.09×) is simply reporting $m$ from infinity to MOD. For a fixed-focal lens, magnification and working distance are coupled: choose one and the other follows.

```widget
calc:field-of-view
```

## Lens selection methodology

A repeatable, defensible selection follows these steps:

1. **Define the measurement task.** Feature size, tolerance band, required repeatability, part size and height variation, speed, environment.
2. **Fix the field of view.** Part size + positioning tolerance + margin (typically 10–20 %).
3. **Fix the object-space resolution.** Smallest feature ≥ 3–4 px for detection; for measurement, object pixel ≤ tolerance band / 10 as a starting rule (sub-pixel algorithms may relax this; see [calculations](/learn/optical-calculations)).
4. **Choose the sensor.** Pixels needed = FOV / object pixel per axis; pick a sensor with enough pixels and a suitable pixel size (larger pixels: more full-well/SNR; smaller: more resolution, stricter lens demands). Prefer monochrome for measurement.
5. **Compute magnification** $m = s/\text{FOV}$ (limiting axis).
6. **Choose working distance** from mechanics (clearances, lighting space, safety), then compute $f \approx u\,m/(1 + m)$.
7. **Pick a real lens** with the nearest focal length, check that its MOD ≤ required distance (or plan extension), that its image circle ≥ sensor diagonal, and that its mount matches.
8. **Check resolution.** Lens MTF at sensor Nyquist at the intended F-number and distance; Airy diameter ≤ 2–3 px.
9. **Check depth of field** at that F-number against part height variation; iterate F-number vs. diffraction.
10. **Check distortion and telecentricity** needs: if part height varies or tolerance is tight, consider telecentric.
11. **Check light budget** at the chosen F-number and exposure ([illumination](/learn/illumination)).
12. **Prototype and measure**: slanted-edge MTF, calibration residuals, repeatability (gauge R&R) on real parts.

> [!TIP] Format headroom
> Choosing a lens rated for one format larger than the sensor (e.g. 2/3″ lens on 1/1.8″) generally improves corner sharpness and relative illumination because the sensor uses the best-corrected centre of the field — provided the lens's resolution rating matches the sensor's pixel pitch.
