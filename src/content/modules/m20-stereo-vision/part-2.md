## Camera model: intrinsics, extrinsics and distortion

### Intrinsics: the K matrix

A pinhole camera maps a point in camera coordinates $(X, Y, Z)$ to pixel coordinates $(u, v)$:

$$
\begin{bmatrix} u \\ v \\ 1 \end{bmatrix} \sim
K \begin{bmatrix} X/Z \\ Y/Z \\ 1 \end{bmatrix},\qquad
K = \begin{bmatrix} f_x & s & c_x \\ 0 & f_y & c_y \\ 0 & 0 & 1 \end{bmatrix}
$$

- $f_x, f_y$: focal lengths in pixels (equal for square pixels).
- $c_x, c_y$: principal point, where the optical axis meets the sensor. It is close to, but not exactly at, the image centre.
- $s$: skew, essentially 0 for modern sensors.

### Extrinsics: R and t

The pose of camera 2 relative to camera 1 is a rotation $R$ (3×3) and a translation $t$ (3×1): $X_2 = R X_1 + t$. For a stereo rig, $\lVert t \rVert$ is the **baseline**. Extrinsics are estimated during stereo calibration, typically by imaging a checkerboard or ChArUco target in many poses with both cameras.

### Lens distortion

Real lenses bend straight lines. The common Brown–Conrady model (used by OpenCV and, in a modified form, by Intel RealSense) acts on normalised coordinates $x = X/Z$, $y = Y/Z$, $r^2 = x^2 + y^2$:

$$
x_d = x(1 + k_1 r^2 + k_2 r^4 + k_3 r^6) + 2p_1 xy + p_2 (r^2 + 2x^2)
$$

$$
y_d = y(1 + k_1 r^2 + k_2 r^4 + k_3 r^6) + p_1 (r^2 + 2y^2) + 2p_2 xy
$$

- $k_1, k_2, k_3$: **radial** distortion (barrel for negative $k_1$, pincushion for positive).
- $p_1, p_2$: **tangential** distortion, from lens elements not perfectly centred or parallel to the sensor.

> [!WARNING] Distortion matters at subpixel level
> Stereo depth depends on disparity accuracy of about **0.1 px**. An uncorrected distortion of 1 px at the image edge produces a depth error far larger than the matching noise. Calibration quality usually limits stereo accuracy before the matcher does.

## Epipolar geometry

For a point seen at pixel $x_1$ in image 1, its match in image 2 must lie on a line, the **epipolar line**. This is because the ray through $x_1$, seen from camera 2, projects to a line. All epipolar lines pass through the **epipole**, the image of the other camera's centre.

- **Essential matrix** (normalised/calibrated coordinates): $E = [t]_\times R$, satisfying $\hat{x}_2^\top E \hat{x}_1 = 0$.
- **Fundamental matrix** (pixel coordinates): $F = K_2^{-\top} E K_1^{-1}$, satisfying $x_2^\top F x_1 = 0$. $F$ is 3×3 and rank 2. It can be estimated from point correspondences (8-point algorithm, RANSAC) even without calibration.

> [!PRINCIPLE] Why epipolar geometry matters for speed
> It reduces correspondence search from 2D (the whole image) to 1D (along a line). Rectification then makes that line a pixel row, so the search becomes a simple, memory-friendly scan.

## Rectification

**Rectification** applies a homography (plus distortion correction) to each image, as if both cameras were rotated to be perfectly fronto-parallel with identical intrinsics:

1. Undistort using $k_1 \ldots k_3, p_1, p_2$.
2. Rotate both cameras so their x-axes are parallel to the baseline (e.g. Bouguet's method splits the rotation $R$ equally between the two).
3. Apply a common new camera matrix, so that epipolar lines are horizontal rows and the epipoles are at infinity.
4. Resample via a precomputed **remap lookup table** (bilinear interpolation).

After rectification, a point at row $v$ in the left image is at the same row $v$ in the right image, and only the column differs by $d$. Rectification is a per-pixel resampling, which is why it is often done in hardware. Intel's D4 vision processor lists "image rectification for camera optics and alignment compensation" as a hardware feature (see [camera hardware](/learn/camera-hardware)).

> [!TIP] Check rectification with a horizontal-line test
> Draw horizontal lines across a rectified stereo pair. The same feature should sit on the same line in both images to within ~0.1–0.2 px. A vertical misalignment of even 0.5 px degrades matching sharply, because the matching windows no longer contain the same content.
