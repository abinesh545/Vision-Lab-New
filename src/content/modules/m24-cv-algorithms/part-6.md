## Geometric fitting

Measurements are rarely taken on single edge points. Fitting a line, circle or ellipse to many sub-pixel points averages the noise down (roughly by $1/\sqrt{N}$ for independent errors) and yields the geometric quantity actually specified on the drawing.

### Least-squares line

**Orthogonal (total) least squares**: minimise the perpendicular distances. The line passes through the centroid of the points, and its direction is the eigenvector of the point covariance matrix with the largest eigenvalue (PCA). `fitLine(points, DIST_L2, ...)` returns direction (vx, vy) and a point (x0, y0). Ordinary $y = ax + b$ regression minimises *vertical* distances and fails for steep lines.

### Least-squares circle

**Algebraic (Kåsa) fit**: write the circle as $x^2 + y^2 + Dx + Ey + F = 0$, which is *linear* in D, E, F. Each point gives one equation, solved by linear least squares:

$$
x_c = -\tfrac{D}{2},\quad y_c = -\tfrac{E}{2},\quad r = \sqrt{x_c^2 + y_c^2 - F}
$$

It is fast and has no iterations, but is biased (radius too small) when the points cover only a short arc. Refine with a **geometric fit** (minimise $\sum(\lVert p_i - c\rVert - r)^2$ with Gauss–Newton/Levenberg–Marquardt) for metrology.

> [!EXAMPLE] Circle through three points
> Points (0, 0), (2, 0), (0, 2). Equations: F = 0; 4 + 2D + F = 0 → D = −2; 4 + 2E + F = 0 → E = −2.
> Centre (1, 1), r = √(1 + 1 − 0) = **√2 ≈ 1.414**.

### RANSAC

**RANSAC** (Fischler & Bolles, 1981) fits models robustly when the data contains outliers (burrs, dirt, a neighbouring edge):

1. Randomly pick a minimal sample (2 points for a line, 3 for a circle).
2. Fit the model and count **inliers** (points within distance τ).
3. Repeat N times and keep the model with the most inliers.
4. Refit by least squares on the inliers of the best model.

The number of iterations needed to find, with probability p, at least one outlier-free sample when the inlier ratio is w and the sample size is s:

$$
N = \frac{\log(1-p)}{\log\big(1 - w^{s}\big)}
$$

> [!CALCULATED] RANSAC iteration count
> p = 0.99, w = 0.5:
> line (s = 2): N = ln 0.01 / ln 0.75 = −4.605 / −0.2877 = 16.0 → **17** iterations (rounding up gives margin).
> circle (s = 3): N = −4.605 / ln 0.875 = −4.605 / −0.1335 = 34.5 → **35**.
> plane (s = 3) with w = 0.3: 1 − 0.027 = 0.973, ln = −0.02737 → N = 168.3 → **169**.

* **Parameters**: τ (inlier distance, about 2–3× the point noise σ), N or confidence p, minimum inlier count.
* **Failure modes**: τ too large swallows outliers; two equally strong structures (two edges) make the result jump between them; degenerate samples (collinear points for a circle) must be rejected.

## Camera calibration

### Engineering dossier: camera calibration (Zhang's method)

| Aspect | Detail |
|---|---|
| What is it? | Estimating the intrinsic matrix K, lens distortion coefficients, and the pose of the camera relative to a target. |
| Why is it needed? | Converting pixels to metric units and removing lens distortion are impossible without it. |
| Physical / mathematical principle | Pinhole model $s\,\tilde m = K [R \mid t]\,\tilde M$ plus radial/tangential distortion. A planar target (Z = 0) gives a homography per view: $H = K [r_1\; r_2\; t]$. |
| Internal operation | Detect target corners (sub-pixel) in ≥ 3 views → homography per view → closed-form K from constraints on $B = K^{-\top}K^{-1}$ → extrinsics → nonlinear refinement of all parameters (Levenberg–Marquardt), including distortion. |
| Hardware involved | Calibration target (chessboard, circle grid, ChArUco) with certified geometry; stable mount. |
| Algorithms / protocols | `findChessboardCorners`/`cornerSubPix`, `findCirclesGrid`, `calibrateCamera`, `undistort`, `solvePnP`. |
| Input representation | Many images of the target in varied poses. |
| Output representation | K (fx, fy, cx, cy), distortion (k1, k2, p1, p2, k3, …), per-view R and t, RMS reprojection error. |
| Interface to next component | Undistortion maps, pixel → ray conversion, pose estimation, homography to the measurement plane. |
| Key engineering parameters | Target accuracy and flatness, number/diversity of views, coverage of the image corners, distortion model complexity. |
| Selection & configuration | 15–30 views with tilts of about ±30–45°, covering the whole field, especially corners. Keep focus and aperture **fixed** after calibration. |
| Common misconceptions | "Low reprojection error = accurate system." It only measures self-consistency. Overfitting with too many distortion terms, or poor coverage, can give a low RMS and still bad measurements in uncovered regions. |
| Limitations | Telecentric lenses need a different (affine) model; temperature and focus changes invalidate calibration. |
| Troubleshooting | Large errors at the image corners → no target coverage there. Calibration differs run to run → too few or too similar views. |
| Industrial use | Every metric 2D measurement, stereo, robot guidance and 3D reconstruction. |

**Zhang's closed form.** Since $r_1$ and $r_2$ are orthonormal, each homography $H = [h_1\; h_2\; h_3]$ gives two constraints:

$$
h_1^\top B\, h_2 = 0, \qquad h_1^\top B\, h_1 = h_2^\top B\, h_2, \qquad B = K^{-\top}K^{-1}
$$

B is symmetric with 6 entries, so 5 unknowns up to scale. Three views (six equations) solve it; two views suffice if the skew is assumed zero. K follows from B by a Cholesky-like decomposition, then everything is refined by minimising the **reprojection error**:

$$
E = \sum_{i}\sum_{j} \big\lVert m_{ij} - \hat m(K, d, R_i, t_i, M_j) \big\rVert^2,
\qquad \text{RMS} = \sqrt{E / N_{points}}
$$

> [!ESTIMATE] Typical reprojection error
> A good industrial calibration with a quality target often reaches an RMS of about 0.05–0.3 px. Values above about 0.5 px suggest poor corner detection, a non-flat target, motion blur or the wrong model. Always confirm metric accuracy separately on reference artefacts.
