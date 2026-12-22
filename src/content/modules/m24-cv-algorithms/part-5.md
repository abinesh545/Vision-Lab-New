## Template matching

### Engineering dossier: template matching (NCC)

| Aspect | Detail |
|---|---|
| What is it? | Sliding a template image T over the search image I and scoring the similarity at each position. |
| Why is it needed? | It locates a known pattern (fiducial, logo, part) to anchor further measurements, and verifies presence/print quality. |
| Physical / mathematical principle | Normalised cross-correlation: invariant to linear brightness/contrast changes. |
| Internal operation | Compute the score map (FFT-based for large templates); find maxima (`minMaxLoc`); optionally refine to sub-pixel with a parabola fit around the peak. |
| Hardware involved | CPU/GPU; O(N·M) cost per scale and angle. |
| Algorithms / protocols | `matchTemplate` with `TM_CCOEFF_NORMED`, `TM_CCORR_NORMED`, `TM_SQDIFF_NORMED`; image pyramids for speed. |
| Input representation | Search image, template (same type), optional mask. |
| Output representation | Score map of size (W−w+1) × (H−h+1); best location(s) and score. |
| Interface to next component | Position/offset → ROI placement, coordinate transform. |
| Key engineering parameters | Template content/size, score threshold, pyramid levels, angle/scale search ranges. |
| Selection & configuration | Choose a template with distinctive, non-repetitive structure. Threshold the score from validation data (e.g. accept > 0.8). |
| Common misconceptions | "NCC handles rotation." Plain NCC tolerates only a few degrees of rotation and a few percent of scale. Beyond that, search over angles/scales or use shape-based matching. |
| Limitations | Rotation/scale sensitivity, occlusion, non-linear lighting changes, cost. |
| Troubleshooting | Multiple similar peaks → repetitive pattern, so enlarge the template or add constraints. Score drops on some parts → lighting/specular change, so prefer edge-based matching. |
| Industrial use | Fiducial alignment, label verification, part localisation in fixtures. |

$$
R(x,y) = \frac{\sum_{x',y'} \big(T'(x',y')\big)\big(I'(x+x', y+y')\big)}
{\sqrt{\sum_{x',y'} T'(x',y')^2 \cdot \sum_{x',y'} I'(x+x',y+y')^2}}
$$

with $T' = T - \bar T$ and $I' = I - \bar I_{\text{window}}$. That is OpenCV's `TM_CCOEFF_NORMED`. R ranges from −1 to 1; 1 means a perfect match up to gain and offset.

> [!CALCULATED] Why pyramids matter
> Brute force: a 100 × 100 template in a 2000 × 2000 image ≈ 1901² × 10⁴ ≈ 3.6 × 10¹⁰ multiply-adds per angle. Searching at ½ resolution cuts this 16× (4× fewer positions × 4× fewer template pixels); two levels cut it 256×. The match is then refined at full resolution in a small window.

## Shape matching

* **Hu moments**: seven combinations of normalised central moments $\eta_{pq} = \mu_{pq}/\mu_{00}^{1 + (p+q)/2}$ that are invariant to translation, scale and rotation (Hu 1962). `matchShapes` compares contours via log-scaled Hu moments. It is fast, but weak at discriminating similar shapes and sensitive to segmentation noise.
* **Edge-based (geometric) matching**: the model is a set of edge points with gradient directions. The score is the mean of $|\cos(\theta_{model} - \theta_{image})|$ (or the dot product of normalised gradients) over model points, searched over pose (x, y, angle, scale) with pyramids. It is robust to lighting changes, partial occlusion and clutter, and is the principle behind commercial "shape-based matching" tools (implementation details are proprietary). The generalised Hough transform is a related voting approach.

| Method | Invariance | Robustness | Accuracy | Speed |
|---|---|---|---|---|
| NCC template | Translation (+ small rotation) | Linear lighting | Sub-pixel with peak fit | Medium (pyramids) |
| Hu moments | Translation, rotation, scale | Needs clean segmentation | Low (no pose) | Very fast |
| Edge-based geometric | Translation, rotation, scale | Lighting, occlusion, clutter | Sub-pixel pose | Fast with pyramids |

## Feature extraction

"Features" are numbers that describe an image region and feed decisions or classifiers:

* **Intensity**: mean, σ, percentiles, histogram bins in an ROI.
* **Geometric**: area, perimeter, circularity, aspect ratio, convexity, Hu moments, rotated box.
* **Edge/gradient**: edge density, dominant orientation, HOG.
* **Keypoints**: ORB/SIFT/AKAZE detectors and descriptors. Useful for textured objects and image stitching. Rarely used for precision measurement, because the keypoint positions are not tied to physical edges.
* **Texture**: local binary patterns, co-occurrence statistics, for surface classification.

Choose features that physically relate to the defect (e.g. "dark blob area > 0.2 mm²") and record their distributions on good parts. That makes thresholds defensible.

## Sub-pixel edge detection

Integer edge positions limit measurement resolution to ±0.5 px. Because an edge spreads over several pixels (optics blur), its position can be estimated to a **fraction** of a pixel.

**Parabolic fit on the gradient profile.** Sample the gradient magnitude across the edge, $g_{-1}, g_0, g_{+1}$ around the maximum:

$$
\delta = \frac{g_{-1} - g_{+1}}{2\,(g_{-1} - 2g_0 + g_{+1})}, \qquad x_{edge} = x_0 + \delta
$$

> [!EXAMPLE] Parabolic sub-pixel edge
> Gradient magnitudes 40, 100, 70 at x = 49, 50, 51.
> δ = (40 − 70) / (2 × (40 − 200 + 70)) = −30 / −180 = **+0.167 px** → edge at x = 50.167.

* **Gradient interpolation along the normal**: sample the gradient along the gradient direction with bilinear interpolation (so 2D edges at any angle can be fitted), then apply the parabola. Used by Canny-based sub-pixel variants (e.g. Devernay's method).
* **Edge-model fitting**: fit an ideal blurred step (error function) to the intensity profile by least squares. Accurate and gives contrast and width, but slower.
* **Zernike moments** (Ghosal & Mehrotra, 1993): compute a few orthogonal Zernike moments in a circular window. Their ratios give the edge's orientation, offset from the window centre and step height in closed form, robust to noise.

> [!ESTIMATE] Achievable sub-pixel precision
> With good contrast, little noise and a well-focused image, edge repeatability of about 1/10 to 1/50 px is common. Accuracy is usually limited by lens distortion, calibration, illumination (e.g. a backlight vs a front light shifts the apparent edge) and part presentation. It is not limited by the interpolation formula.

> [!WARNING] Saturation destroys sub-pixel accuracy
> A clipped intensity profile is flat-topped, and the fitted edge shifts towards the unclipped side. Keep measured edges inside the linear range of the sensor.
