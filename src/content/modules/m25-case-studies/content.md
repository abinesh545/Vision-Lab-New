This module applies the whole knowledge base to seven realistic industrial projects. Each case follows the same engineering path: **requirements → design reasoning → calculations → risks → validation**. The numbers are worked in full so you can reuse the method with your own values.

> [!ASSUMPTION] About the scenarios
> The requirements in each case are **illustrative assumptions** chosen to be realistic. They are not taken from a specific customer. Product figures are marked VERIFIED only where a source is cited. Everything else is labelled ESTIMATE and must be confirmed against current datasheets before a real design.

## Case 1: Precision dimensional inspection

### Requirements

* Machined steel part, critical dimension 25.00 ± 0.02 mm (tolerance band T = 0.04 mm), part envelope about 40 × 30 mm.
* Parts are placed in a fixture by a robot; cycle time 1 s; 100 % inspection.
* Measurement capability: expanded uncertainty U (k = 2) ≤ about 15 % of T, and a gauge R&R that passes.

### Design reasoning

* **Telecentric lens**: magnification stays constant with small height and placement variations (no parallax, see the parallax example in [Module 24](/learn/cv-algorithms?s=pixel-to-world-conversion)).
* **Backlight**: a silhouette gives the highest edge contrast for outer dimensions. Collimated or telecentric backlighting reduces edge-position errors on thick parts.
* **Sensor**: 5 MP global shutter, 3.45 µm pixels (2448 × 2048) is a common class (ESTIMATE). A **0.16×** telecentric lens gives:

$$
s = \frac{3.45\ \mu\text{m}}{0.16} = 21.56\ \mu\text{m/px},\qquad
\text{FOV} = 2448 \times 21.56\ \mu\text{m} = 52.8\ \text{mm} \times 44.2\ \text{mm}
$$

  That covers the 40 × 30 mm part with margin.
* **Measurement**: sub-pixel edge points along both flanks → orthogonal line fits → distance between the lines (parallelism checked).

### Calculations

> [!CALCULATED] Pixel budget
> Tolerance band 40 µm / 21.56 µm per px = **1.86 px**. Integer-pixel edges (±0.5 px each) would be useless. With sub-pixel line fits over about 200 edge points per flank, a repeatability of about 1 µm per line is plausible (ESTIMATE: 0.1 px per point / √200 ≈ 0.007 px ≈ 0.15 µm statistically, but correlated errors such as texture and burrs dominate).

**Uncertainty budget** (standard uncertainties, 1σ):

| Contributor | Basis | u (µm) |
|---|---|---|
| Edge/line repeatability (two lines) | 1.0 µm per line × √2 | 1.41 |
| Scale calibration | Certified glass scale + calibration repeatability (ESTIMATE) | 1.00 |
| Residual distortion after correction | ESTIMATE | 1.00 |
| Temperature (steel α = 11.5 × 10⁻⁶/K, 25 mm, ±2 K uniform, uncompensated) | 25 × 11.5e-6 × 2 = 0.575 µm; /√3 | 0.33 |
| Part tilt in fixture (≤ 0.5°, cosine error) | 25 × (1 − cos 0.5°) = 0.95 µm; /√12 | 0.27 |
| Edge definition vs CMM reference (lighting, burrs) | ESTIMATE | 1.50 |

$$
u_c = \sqrt{1.41^2 + 1.0^2 + 1.0^2 + 0.33^2 + 0.27^2 + 1.5^2} = \sqrt{6.42} = 2.53\ \mu\text{m},
\qquad U = 2u_c = 5.07\ \mu\text{m}
$$

U/T = 5.07 / 40 = **12.7 %**, which meets the ≤ 15 % target.

```widget
calc:uncertainty-budget
```

> [!NOTE] Decision rules
> With U = 5 µm, a strict conformance rule (ISO 14253-1 style) accepts only parts measured within 25.00 ± (0.020 − 0.005) mm. The "guard band" costs some yield, and that is the price of measurement uncertainty.

### Risks

* Burrs and chamfers: does the backlight silhouette define the same edge as the drawing or the CMM? Agree the **edge definition** with quality.
* Dirt on the backlight or the part creates false edges → RANSAC line fits, cleaning schedule.
* Thermal: the camera mount and part temperature drift during the shift.
* Telecentric depth of field is limited, so part height variation must stay within it.

### Validation

1. Type-1 study on a calibrated master (50 repeats): Cg, Cgk ≥ 1.33 (see [Module 24](/learn/cv-algorithms?s=measurement-validation)).
2. Gauge R&R with 10 production parts × 3 load cycles × 3 repeats, with %GRR against tolerance below 10–20 %.
3. Correlation with the CMM on 30 parts (bias and linearity).
4. Golden master at every shift start; drift alarm if outside ±2 µm.
