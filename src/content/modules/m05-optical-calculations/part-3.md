
## Sub-pixel measurement

Sub-pixel edge detection estimates edge position to a fraction of a pixel by modelling the grey-level transition. Common methods: parabolic interpolation of the gradient peak, centre of gravity of the gradient, moment-preserving edge models, or least-squares fitting of an error-function edge (ESF). When many edge points are combined into a line or circle fit, random errors average down roughly as $1/\sqrt{n}$.

> [!ESTIMATE] Realistic sub-pixel performance
> Under good conditions (high-contrast backlit or well-lit edges, SNR > ~40 dB, stable illumination, edge spread 2–5 px, monochrome sensor, calibrated system) a single-edge repeatability of about **1/5 to 1/10 px** (σ) is realistic. Claims of 1/50–1/100 px usually describe repeatability on synthetic or ideal targets, not accuracy on production parts. Performance degrades with noise, low MTF, Bayer demosaicing, part edge burrs and illumination edge bias. **Validate on your own parts.**

The limiting factors:

* **SNR** — edge-location noise $\sigma_x \approx \sigma_I / \lvert dI/dx \rvert$: noise divided by edge slope (grey levels per pixel). Double the contrast or halve the noise and $\sigma_x$ halves.
* **Edge quality** — MTF at the edge frequencies (lens-limited edges are shallower), defocus.
* **Systematic bias** — illumination geometry (diffuse backlight bias on round parts), threshold choice, asymmetric PSF; these do **not** average out.
* **Colour sensors** — Bayer sampling: each colour plane is sub-sampled and demosaicing interpolates edges, adding pattern-dependent errors (see [Bayer CFA](/learn/bayer-cfa)). Use a monochrome camera for precision measurement.

## Measurement uncertainty

### Engineering dossier: uncertainty budget (GUM)

| Aspect | Detail |
|---|---|
| What is it? | A quantitative statement of the dispersion of values reasonably attributable to the measurand, built from all identified error sources (JCGM 100, "GUM"). |
| Why is it needed? | To decide whether a system can verify a tolerance, and to set guard bands for pass/fail decisions. |
| Physical / mathematical principle | Each source → standard uncertainty $u_i$; uncorrelated sources combine by root-sum-square; expanded uncertainty $U = k\,u_c$. |
| Internal operation | Type A: statistics of repeated measurements. Type B: other information (datasheets, certificates, physics), converted with an assumed distribution. |
| Hardware involved | Calibration artefacts (certified glass scales, dot grids, gauge blocks), thermometers. |
| Algorithms / protocols | GUM, ISO 14253-1 decision rules, gauge R&R (MSA). |
| Input representation | Error sources and their magnitudes/distributions. |
| Output representation | $U$ at k = 2 (≈ 95 % coverage), ratio of tolerance to U. |
| Interface to next component | Pass/fail limits = tolerance minus guard band ≈ U. |
| Key engineering parameters | Largest contributors (they dominate RSS), coverage factor, test-uncertainty ratio (TUR). |
| Selection & configuration | Attack the largest term first; aim for TUR ≥ 4 (tolerance half-width / U), better 10. |
| Common misconceptions | "Repeatability = accuracy"; summing errors linearly (too pessimistic) or forgetting systematic terms (too optimistic). |
| Limitations | Correlated errors need covariance terms; budgets are only as good as their inputs. |
| Troubleshooting | Measured gauge R&R far above budget → missing or under-estimated contributor. |
| Industrial use | Qualifying measurement systems, customer acceptance, ISO 9001 / IATF 16949 MSA. |

The combined standard uncertainty for uncorrelated contributions (sensitivity coefficients already applied):

$$
u_c = \sqrt{\sum_i u_i^2}, \qquad U = k\,u_c \quad (k = 2 \text{ for} \approx 95\,\%)
$$

Type B conversions from a bound $\pm a$:

| Assumed distribution | Standard uncertainty |
|---|---|
| Rectangular (uniform) — e.g. temperature known only to lie within ±a | $a/\sqrt{3}$ |
| Triangular | $a/\sqrt{6}$ |
| Normal, quoted at k = 2 (certificate) | $a/2$ |

```widget
calc:uncertainty-budget
```

## Calibration

Calibration establishes the mapping from pixel coordinates to millimetres, including scale, distortion and (for entocentric lenses) perspective. In practice:

1. Fix focus, iris and working distance; lock all screws.
2. Image a **certified calibration target** (chrome-on-glass dot grid or checkerboard, certificate uncertainty typically 0.5–2 µm) covering the whole field, at several positions/tilts for a full pinhole model (Zhang's method), or flat in the measuring plane for 2D gauging.
3. Fit the camera model (focal length in px, principal point, Brown–Conrady distortion) or, for telecentric lenses, an affine model with distortion.
4. Check residuals (RMS and max, in px and µm); typical good results are 0.05–0.2 px RMS.
5. **Verify** with an independent artefact (gauge block, ring gauge) not used in the fit.

> [!WARNING] Calibration transfers, it does not create, accuracy
> The certificate uncertainty of the target, its thermal expansion (glass ≈ 3–8 ppm/K, steel ≈ 11.5 ppm/K), and differences between target and part (edge type, height, surface) all enter the uncertainty budget.

## Optical and mechanical tolerances

| Source | Mechanism | Typical magnitude / remedy |
|---|---|---|
| Working-distance change | Scale ∝ 1/u for entocentric lenses | $\Delta s/s \approx -\Delta u/u$: 0.1 mm at 44 mm → 0.23 % → 34 µm over 15 mm. Telecentric lens or fixed datum |
| Part height variation | Perspective | $x\,\Delta z/u_{EP}$; telecentric reduces to $\Delta z \tan\theta_t$ |
| Part tilt | Cosine foreshortening | $L(1 - \cos\alpha)$: 1° on 15 mm → 2.3 µm |
| Lens/camera mount creep | Thread settling, temperature | Lock screws, lens supports, periodic verification |
| Temperature | Part and target expansion; lens focus drift | $\Delta L = \alpha L \Delta T$; steel 15 mm, 2 K → 0.35 µm |
| Vibration | Image motion during exposure | Short strobe, rigid mounts |
| Focus drift | DOF exceeded, breathing | Lock focus; check sharpness metric |
| Sensor/flange tolerances | Tilt → scale gradient and corner defocus | Calibrate; specify cameras with sensor-tilt tolerance |

> [!CALCULATED] Tilt and thermal examples
> Tilt: $15\,\text{mm} \times (1 - \cos 1°) = 15 \times 0.0001523 = 0.0023$ mm $= 2.3$ µm.
> Thermal: $\alpha_{steel} = 11.5 \times 10^{-6}\,\text{K}^{-1}$, $L = 15$ mm, $\Delta T = 2$ K: $\Delta L = 11.5\times10^{-6} \times 15 \times 2 = 3.45\times10^{-4}$ mm $= 0.345$ µm.
