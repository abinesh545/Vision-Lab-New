
## Lens aberrations

Paraxial (first-order) optics assumes small angles ($\sin\theta \approx \theta$). Real rays at larger heights and angles deviate, producing **aberrations**. Lens designers balance them with element shapes, glass types and the stop position. You cannot remove them in the field, but you must know their symptoms.

| Aberration | Cause | Symptom in the image | Field dependence | Mitigation |
|---|---|---|---|---|
| Spherical | Marginal rays focus closer than paraxial rays | Overall haze/softness, low contrast wide open | Whole field | Stop down 1–2 stops |
| Coma | Off-axis bundles focus at different heights | Comet-shaped points toward the edge | Grows ∝ field | Stop down; better lens |
| Astigmatism | Different focus for tangential/sagittal lines | Radial and circular lines not sharp at the same focus | Grows ∝ field² | Better lens; compromise focus |
| Field curvature | Sharp image lies on a curved surface | Centre sharp, corners soft (or vice versa) | ∝ field² | Stop down; focus at ~70 % field |
| Axial chromatic | n(λ) → f(λ) | Colour fringes/soft edges at all positions; focus shift between colours | Whole field | Monochromatic LED, apochromatic lens, refocus per λ |
| Lateral chromatic | Magnification depends on λ | Colour fringes growing toward edges; edge position depends on colour | ∝ field | Monochromatic light, software per-channel scaling |
| Distortion | Magnification depends on field height | Straight lines appear curved; positions wrong but sharp | ∝ field³ (dominant term) | Calibration and correction; low-distortion or telecentric lens |

### Spherical aberration

A spherical surface bends marginal rays (far from the axis) more strongly than paraxial ones, so they cross the axis closer to the lens. The best focus is a compromise "circle of least confusion", surrounded by a halo. It scales roughly with the cube of the aperture, which is why **stopping down by one or two stops markedly improves sharpness** before diffraction takes over. Aspheric elements correct it directly.

### Chromatic aberration

Because $n$ varies with λ, a lens has a slightly different focal length for each colour.

* **Axial (longitudinal)**: red, green and blue focus at different distances. With a white light and a colour camera, edges show purple/green fringes; with a mono camera and white light, edges are just softer. If you switch from 525 nm to 850 nm illumination, **refocus**: many visible-designed lenses shift focus by tens of micrometres or more in the NIR.
* **Lateral (transverse)**: magnification differs by colour, so the R, G and B images have slightly different sizes. An edge measured in the red channel is at a different position from the same edge in blue — a direct measurement error near the field edge.

> [!TIP] The cheapest apochromat
> Narrow-band monochromatic LED illumination plus a mono camera eliminates both chromatic aberrations at a stroke. That is one reason precision gauging is almost always done with single-colour (often blue or green) light.

## Lens distortion

### Engineering dossier: geometric distortion

| Aspect | Detail |
|---|---|
| What is it? | A field-dependent change of magnification that moves image points away from their ideal (pinhole) positions without blurring them. |
| Why is it needed? | It must be known and corrected for any measurement of positions or distances across the field. |
| Physical / mathematical principle | Stop position relative to the elements makes chief-ray height a non-linear function of field angle. |
| Internal operation | Stop in front of a positive group → barrel; stop behind → pincushion; symmetric designs have little distortion. |
| Hardware involved | Low-distortion lenses (< 0.1 %), telecentric lenses (often < 0.1 %). |
| Algorithms / protocols | Brown–Conrady model; calibration with a checkerboard/circle grid (Zhang's method); undistortion maps (e.g. OpenCV `calibrateCamera`, `initUndistortRectifyMap`). |
| Input representation | Ideal normalised image coordinates $(x, y)$. |
| Output representation | Distorted coordinates $(x_d, y_d)$; datasheet value in % at the image corner. |
| Interface to next component | Feeds the calibration model used by measurement software. |
| Key engineering parameters | Max distortion (%), distortion profile shape (monotonic or "wavy"/moustache), centration. |
| Selection & configuration | For metrology choose ≤ 0.1 % or calibrate; keep the calibration valid by fixing focus and aperture. |
| Common misconceptions | "0.5 % is negligible" — at the corner of a 2464-pixel-wide sensor it is several pixels. |
| Limitations | High-order or wavy profiles need more coefficients; distortion changes with focus distance and wavelength. |
| Troubleshooting | Residual errors after calibration that grow toward the edges → model too simple, or calibration target not covering the field. |
| Industrial use | All 2D metrology, robot guidance, stereo rectification. |

Radial distortion percentage is defined as

$$
D\,[\%] = \frac{r_d - r_u}{r_u} \times 100
$$

where $r_u$ is the ideal (undistorted) radius and $r_d$ the actual radius. **Barrel** distortion ($D < 0$) pulls the corners inward; **pincushion** ($D > 0$) pushes them outward.

> [!CALCULATED] What 0.55 % distortion means in pixels
> A 1/1.8″ sensor with 2.74 µm pixels has a half-diagonal of 4.39 mm. At the corner: $\Delta r = 0.0055 \times 4.39$ mm $= 0.0241$ mm $= 24.1$ µm $= 8.8$ pixels. Uncorrected, that is a gross measurement error; after calibration, residuals of ~0.05–0.2 px are typical.

### The Brown–Conrady model

In normalised coordinates $(x, y)$ with $r^2 = x^2 + y^2$ (the convention used by OpenCV):

$$
\begin{aligned}
x_d &= x\,(1 + k_1 r^2 + k_2 r^4 + k_3 r^6) + 2 p_1 x y + p_2 (r^2 + 2x^2) \\
y_d &= y\,(1 + k_1 r^2 + k_2 r^4 + k_3 r^6) + p_1 (r^2 + 2y^2) + 2 p_2 x y
\end{aligned}
$$

* $k_1, k_2, k_3$ — **radial** terms. In this convention $k_1 < 0$ gives barrel, $k_1 > 0$ pincushion.
* $p_1, p_2$ — **tangential (decentering)** terms caused by elements not perfectly centred or a sensor not perpendicular to the axis.

## Vignetting

Vignetting is the fall-off of image brightness toward the edges. Three mechanisms add up:

1. **Natural vignetting** (cos⁴ law). For an off-axis point at field angle θ, image irradiance falls as $\cos^4\theta$: one cos from the oblique projection of the pupil, one from the oblique incidence on the sensor, two from the inverse-square increase in distance. At 20° it is $0.940^4 = 0.78$; at 30°, 0.56.
2. **Mechanical vignetting**: lens barrels, hoods, filters or a too-small image circle physically block off-axis bundles. Dark, often sharply bounded corners; worse wide open.
3. **Optical vignetting**: the entrance pupil seen from off-axis is clipped by element apertures ("cat's-eye" pupil). Reduces with stopping down.

> [!ESTIMATE] A 12 mm lens on a 2/3″ sensor
> Corner field angle: $\arctan(5.5/12) = 24.6°$ → $\cos^4 24.6° \approx 0.68$. Real lenses often deviate from cos⁴ (pupil aberration can reduce or increase it), so check the manufacturer's relative-illumination curve. Sensor micro-lenses add their own angle-dependent loss (pixel vignetting / chief-ray-angle mismatch).

Correct vignetting with **flat-field correction** (dividing by a reference image of a uniform target), not by blindly raising gain, and remember that the corners have lower SNR even after correction.
