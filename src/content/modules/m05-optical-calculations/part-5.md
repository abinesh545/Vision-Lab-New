
### Step 6 — Depth of field and diffraction at m = 0.374

Assume $N = 4$, $c = 2$ px $= 5.48$ µm:

* Working F-number $N_w = 4 \times 1.374 = 5.50$.
* Airy diameter $= 2.44 \times 0.55 \times 5.50 = 7.38$ µm $= 2.7$ px — acceptable.
* DOF $\approx 2 \times 4 \times 0.00548 \times 1.374 / 0.374^2 = 0.43$ mm.

Any part-height variation or fixture play beyond about ±0.2 mm will defocus edges; stopping down to f/8 doubles DOF but makes the Airy disk 5.4 px. This is tight for a micrometre measurement.

### Step 7 — Is ±5 µm plausible?

**Rule of ten:** tolerance band 10 µm → desired object pixel ≈ 1 µm. We have 7.32 µm/px, about 7× too coarse. Sub-pixel interpolation at 1/10 px would give ≈ 0.73 µm edge repeatability, at 1/5 px ≈ 1.46 µm — plausible for repeatability, but accuracy depends on the systematic terms below.

> [!ASSUMPTION] Inputs for the uncertainty budgets
> Standard uncertainties (k = 1) estimated for a well-engineered lab-grade set-up. Edge repeatability from sub-pixel estimates; calibration residual from typical calibrations; target certificate ±2 µm (k = 2) → 1.0 µm; thermal: steel part 15 mm, ±2 K, rectangular; mechanical: fixture/mount drift. These are design assumptions, not measured values.

**Budget A — mono camera (VCXU.2-57M), ≈ 0.37× bi-telecentric lens, collimated backlight**

| Contributor | Basis | $u_i$ (µm) | $u_i^2$ |
|---|---|---|---|
| Edge location repeatability | 0.1 px × 7.324 µm | 0.73 | 0.536 |
| Calibration residual (distortion, scale) | 0.1 px | 0.73 | 0.536 |
| Calibration target certificate | ±2 µm at k = 2 | 1.00 | 1.000 |
| Residual telecentric / height effects | estimate | 0.50 | 0.250 |
| Thermal expansion | 0.345 µm / √3 | 0.20 | 0.040 |
| Mechanical stability | estimate | 1.00 | 1.000 |
| **Combined** $u_c$ | $\sqrt{3.363}$ | **1.83** | 3.363 |
| **Expanded** $U$ (k = 2) | | **3.67** | |

**Budget B — colour VCXU.2-57C + OPT 12 mm on extension tubes (entocentric)**

| Contributor | Basis | $u_i$ (µm) | $u_i^2$ |
|---|---|---|---|
| Edge location (Bayer, lens-limited edges) | 0.2 px | 1.46 | 2.146 |
| Calibration residual (0.55 % distortion lens, close range) | 0.2 px | 1.46 | 2.146 |
| Target certificate | | 1.00 | 1.000 |
| Perspective: ±0.05 mm height at 7.5 mm off-axis, $u_{EP}$ ≈ 44 mm | 8.52 µm / √3 | 4.92 | 24.19 |
| Thermal | | 0.20 | 0.040 |
| Mechanical (screw mount + tubes) | | 1.00 | 1.000 |
| **Combined** $u_c$ | $\sqrt{30.52}$ | **5.52** | 30.52 |
| **Expanded** $U$ (k = 2) | | **11.0** | |

> [!CALCULATED] Verdict
> Test-uncertainty ratio TUR = tolerance half-width / U.
> Budget A: $5/3.67 = 1.36$. Budget B: $5/11.0 = 0.45$.
> Common practice asks for TUR ≥ 4 (≥ 10 preferred), i.e. $U \le 1.25$ µm. **Neither configuration can verify ±5 µm.** Budget B cannot even resolve the tolerance; Budget A could support a ±15 µm tolerance with TUR ≈ 4.

### Step 8 — What would it take?

To reach $U \approx 1.25$ µm, every large term must shrink. An illustrative **Budget C** — 1× bi-telecentric lens on 2.74 µm mono pixels (2.74 µm/px, field 6.75 × 5.61 mm, so the 15 mm part is measured in several fields or only its critical features are imaged), 0.1 px edge and calibration terms (0.27 µm each), ±1 µm target (0.5 µm), telecentric residual 0.2 µm, thermal 0.2 µm, mechanics 0.5 µm:

$$
u_c = \sqrt{0.075 + 0.075 + 0.25 + 0.04 + 0.04 + 0.25} = \sqrt{0.730} = 0.85\ \mu\text{m}, \quad U = 1.71\ \mu\text{m}
$$

TUR = 2.9 — still short of 4, and stitching fields adds a stage-position term. A ±5 µm tolerance over a 15 mm part is at the edge of what area-scan vision can verify; it typically needs some combination of higher magnification (multiple fields or a high-resolution sensor), monochrome blue/green illumination, telecentric optics with collimated backlight, temperature control, a rigid fixture, and a validated gauge R&R study.

> [!TIP] Recommendations for this case
> 1. Replace the colour VCXU.2-57C with the **monochrome VCXU.2-57M** (same sensor, no Bayer interpolation).
> 2. Replace the 12 mm entocentric lens with a **bi-telecentric lens** of ≈ 0.37× (single field) or higher magnification for critical features, plus a **collimated backlight** (blue or green).
> 3. Reconsider the 20 mm WD; ≈ 60–120 mm WD is typical for telecentric lenses in this magnification range (check vendor data).
> 4. Negotiate which features really need ±5 µm; measure those at higher magnification.
> 5. Validate with a certified artefact and a gauge R&R study before release.

## Summary

* Sensor size $= N \times p$; the VCXU.2-57C is 6.751 × 5.612 mm (8.78 mm diagonal).
* $m = s/\text{FOV}$; the shorter sensor axis limits a square field. For 15 × 15 mm: $m = 0.374$, image 18.05 × 15 mm.
* $f = u\,m/(1+m) \approx \text{WD}\cdot s/(\text{FOV} + s)$; WD (lens front) ≠ $u$ (principal plane).
* Object pixel $p/m$: 7.32 µm/px here; 136.5 px/mm.
* With f = 12 mm, $u = 44.1$ mm and 4.49 mm extension are needed; the lens's 150 mm MOD makes extension tubes mandatory. At 100 mm a ~25–27 mm lens (or telecentric) is needed; at 20 mm a ~5.4 mm lens with severe practical problems.
* Sub-pixel edge location of 1/5–1/10 px is realistic only under good conditions; systematic errors do not average out.
* GUM budget: $u_c = \sqrt{\sum u_i^2}$, $U = 2u_c$; demand TUR ≥ 4.
* ±5 µm is not achievable with the candidate camera and lens; even a telecentric mono set-up reaches U ≈ 3.7 µm.

## Revision questions

1. Compute the active area and diagonal of a 2464 × 2048 sensor with 2.74 µm pixels.
2. Why must a square FOV be fitted to the shorter sensor axis?
3. Derive $f = u\,s/(\text{FOV} + s)$ from the thin-lens equation.
4. For f = 12 mm and m = 0.3741, compute u, v and the extension beyond infinity focus.
5. Why is the datasheet working distance smaller than u, and why does it matter at short distances?
6. Compute µm/px and px/mm for a 15 mm field on 2048 px.
7. Which focal length is required at u = 100 mm for the 15 mm field, and which standard lens would you choose?
8. List four reasons why a 20 mm working distance is problematic for this measurement.
9. What sub-pixel performance is realistic and on what does it depend?
10. Build a GUM budget with at least five contributors and compute U at k = 2.
11. Define TUR and state the usual target. What U is needed for ±5 µm?
12. Recommend a hardware configuration for ±5 µm on a 15 mm part and justify it.
