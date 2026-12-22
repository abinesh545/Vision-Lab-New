## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Measured size drifts during the day | Lighting drift with fixed threshold; thermal expansion; focus change | Gradient-based edges; temperature compensation; golden-sample checks |
| Dimension differs between image centre and corners | Uncorrected lens distortion; poor calibration coverage | Recalibrate with corner coverage; undistort points |
| Size wrong by a constant percentage | Scale calibrated at a different plane height (parallax) | Calibrate at the measured plane; telecentric lens |
| Blob count fluctuates | Touching objects, noise specks, threshold on a slope | Opening, area filter, watershed/distance transform for touching parts |
| Template match jumps between positions | Repetitive pattern; low template distinctiveness | Larger/unique template; geometric constraints |
| Canny edges broken | Thresholds too high; low contrast; over-smoothing | Lower low threshold; improve lighting; smaller σ |
| Circle radius too small on partial arcs | Algebraic fit bias | Geometric (LM) circle fit |
| RANSAC result unstable | τ too big/small; two competing structures | Tune τ from noise σ; restrict ROI |
| Sub-pixel results "stick" to integers | Saturation; too sharp (aliased) edges | Reduce exposure; slight defocus; check MTF vs pixel |

## Industrial use

* **Dimensional gauging**: sub-pixel edges + line/circle fits + calibrated scale (shafts, stamped parts, connectors).
* **Presence/absence and counting**: thresholds + blobs (tablets, screws, seals).
* **Alignment**: template or geometric matching → pose → robot or stage correction.
* **Surface defects**: background subtraction / top-hat + blobs, texture features.
* **OCR/code reading**: adaptive threshold + segmentation (or dedicated readers).
* Measurement systems are released via MSA and monitored with golden samples.

## Summary

* `cv::Mat` is a ref-counted header + data. ROIs are views. Use signed/float depths for derivatives. OpenCV colour images are BGR.
* Gaussian smoothing (separable, σ sets the scale) handles sensor noise; the median removes impulse noise while keeping steps.
* Otsu maximises σ²_B = ω₀ω₁(μ₀ − μ₁)². Adaptive thresholds compare each pixel against a local mean minus C.
* Sobel gives gradients. Canny = smooth → gradient → non-maximum suppression → double threshold → hysteresis.
* Morphology (erode/dilate/open/close) cleans masks. Contours (Suzuki–Abe) and connected components extract regions. Moments give area, centroid and orientation.
* NCC template matching is lighting-robust but not rotation-invariant. Hu moments and edge-based geometric matching handle pose.
* Sub-pixel edges (parabola, normal interpolation, Zernike) improve repeatability. Least-squares and RANSAC fits turn points into geometry: N = log(1−p)/log(1−wˢ).
* Zhang's method calibrates K and distortion from planar views. DLT estimates homographies. Pixel→mm needs the right plane (parallax!).
* Validate with MSA: repeatability, reproducibility, bias, %GRR, ndc, Cg/Cgk, plus golden samples.

## Revision questions

1. Why must Sobel output be stored in a signed or float type? What happens in `CV_8U`?
2. Derive the cost advantage of a separable 9 × 9 Gaussian.
3. Compute the Otsu between-class variance for a given split of a small histogram.
4. When does adaptive thresholding fail, and how do blockSize and C influence the result?
5. List the five stages of the Canny detector and the role of hysteresis.
6. Give the set definitions of erosion and dilation, and explain opening vs closing.
7. How are the centroid and orientation of a blob computed from moments?
8. Write the NCC formula. Why is it invariant to brightness and contrast changes?
9. Compute the number of RANSAC iterations for a circle fit with 40 % inliers at 99 % confidence.
10. What does Zhang's method need as input, what does it output, and why is a low reprojection error not proof of accuracy?
11. A part's top surface is 10 mm above the calibration plane at a 400 mm working distance. What scale error results?
12. Define Cg and Cgk, and explain the difference between repeatability and accuracy.
