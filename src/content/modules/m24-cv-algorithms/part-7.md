## Homography and perspective transformation

A **homography** maps points on one plane to another plane under perspective projection: $\tilde x' \sim H \tilde x$, with H a 3 × 3 matrix defined up to scale (8 degrees of freedom).

### Direct Linear Transform (DLT)

Each correspondence $(x, y) \leftrightarrow (x', y')$ gives two linear equations in the 9 entries of H:

$$
\begin{bmatrix}
-x & -y & -1 & 0 & 0 & 0 & x'x & x'y & x' \\
0 & 0 & 0 & -x & -y & -1 & y'x & y'y & y'
\end{bmatrix} h = 0
$$

Stack the equations for n ≥ 4 points (no three collinear) into $A h = 0$ (A is 2n × 9). Solve by SVD: h is the right singular vector of the smallest singular value. Hartley's **normalisation** (shift points to zero mean, scale to mean distance √2) is essential for numerical stability. `findHomography` does this and adds RANSAC/LMedS for outliers. `getPerspectiveTransform` takes exactly 4 points.

**Perspective transformation** applies H to an image (`warpPerspective`) or to points (`perspectiveTransform`). Typical uses are rectifying a tilted view of a plane into a "top view", mapping a conveyor region to belt coordinates, and document or label rectification.

## Pixel-to-world conversion

```widget
calc:pixel-to-mm
```

Three levels of rigour:

1. **Simple scale** (camera perpendicular to a planar part, lens distortion negligible or corrected, ideally a telecentric lens):

$$
s = \frac{\text{FOV}}{N_{px}}\ \ [\text{mm/px}], \qquad L_{mm} = L_{px}\cdot s
$$

2. **Plane homography**: undistort the points with the calibrated K and d, then map them with an image→plane homography found from a target lying *on the measurement plane*. This handles camera tilt.
3. **Full 3D**: back-project rays with K, R, t and intersect them with the known surface (plane at height h, cylinder, …).

> [!EXAMPLE] Scale and its parallax trap
> FOV 100 mm over 2448 px → s = 100 / 2448 = **0.04085 mm/px** (40.85 µm/px). An edge-to-edge distance of 1000.0 px → 40.85 mm.
> With an entocentric (normal) lens at a working distance of 300 mm, calibrated on the conveyor plane, a part whose top surface is 5 mm higher appears larger by about Δz/WD = 5/300 = **1.67 %**. On 40.85 mm that is **0.68 mm**, far beyond any sub-pixel precision. Remedies: calibrate at the measured plane's height, compensate with known height, or use a telecentric lens.

> [!MISCONCEPTION] "Sub-pixel edges make the measurement accurate"
> Sub-pixel edges improve **repeatability**. Accuracy needs correct scale (calibration at the right plane), distortion correction, the right edge definition for the lighting, and temperature stability.

## Measurement validation

### Engineering dossier: measurement system analysis

| Aspect | Detail |
|---|---|
| What is it? | Proving that the vision system measures with known, sufficient **precision** and **accuracy** for the tolerance: MSA (AIAG), gauge R&R, type-1 studies, golden samples. |
| Why is it needed? | A measurement whose variation is comparable to the tolerance accepts bad parts and rejects good ones. |
| Physical / mathematical principle | Observed variation = part variation + measurement variation. Measurement variation = repeatability (equipment) + reproducibility (operators/fixtures/stations) + bias, linearity and stability effects. |
| Internal operation | Repeated measurements of reference or production parts under controlled variations → statistics (σ, bias, %GRR, ndc, Cg/Cgk). |
| Hardware involved | Reference artefacts (gauge blocks, certified glass scales, golden parts measured by a CMM). |
| Algorithms / protocols | AIAG MSA manual (ANOVA or average-and-range GR&R), VDA 5 / type-1 studies (Cg, Cgk), linearity and stability studies. |
| Input representation | Repeated measurement data. |
| Output representation | %GRR, ndc, bias, Cg/Cgk, acceptance decision. |
| Interface to next component | Release to production; periodic re-verification with golden samples. |
| Key engineering parameters | Tolerance T, σ of repeatability, bias, number of parts/trials/operators. |
| Selection & configuration | For automated systems "operators" are often replaced by load/unload cycles, fixtures or stations. Part presentation must vary as in production. |
| Common misconceptions | "Repeatable = accurate." A system can repeat to 1 µm and be 50 µm off (bias). |
| Limitations | Reference uncertainty must be much smaller than the system's; studies at one temperature say nothing about drift. |
| Troubleshooting | Good static repeatability but poor GR&R → part placement or presentation varies, so improve the fixture or add alignment. |
| Industrial use | Mandatory in automotive (PPAP) and medical; good practice everywhere. |

### Key metrics

* **Repeatability**: scatter of repeated measurements of the same feature without changes (σ_EV).
* **Reproducibility**: scatter between operators, fixtures, stations or reloads (σ_AV).
* **Gauge R&R**: $\sigma_{GRR} = \sqrt{\sigma_{EV}^2 + \sigma_{AV}^2}$. AIAG guidance: %GRR below 10 % is acceptable; 10–30 % may be acceptable depending on the application; above 30 % is unacceptable. It is expressed against total variation or against the tolerance ($6\sigma_{GRR}/T$).
* **ndc** (number of distinct categories) $= 1.41 \cdot \sigma_{parts}/\sigma_{GRR}$, should be ≥ 5.
* **Bias**: mean measured minus reference value. **Linearity**: bias as a function of size.
* **Type-1 study** (VDA 5 / common in Europe), measuring one reference part about 25–50 times:

$$
C_g = \frac{0.2\,T}{6\,s}, \qquad C_{gk} = \frac{0.1\,T - |\bar x - x_{ref}|}{3\,s}, \qquad \text{both} \ge 1.33
$$

> [!EXAMPLE] Type-1 study
> Tolerance ±0.1 mm → T = 0.2 mm. 50 repeats on a reference part (x_ref = 10.000 mm): mean 10.003 mm, s = 0.004 mm.
> Cg = 0.04 / 0.024 = **1.67**. Cgk = (0.02 − 0.003) / 0.012 = **1.42**. Both ≥ 1.33 → capable for this tolerance.

**Golden samples**: known good and known bad parts (including borderline defects) run at every start-up or shift. They catch drift, a dirty lens, a moved camera or lighting failure before production parts are affected.
