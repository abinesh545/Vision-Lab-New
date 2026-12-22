## Thresholding

### Engineering dossier: thresholding

| Aspect | Detail |
|---|---|
| What is it? | Converting grey values to a binary image: $b(x,y) = 1$ if $I(x,y) > T$, else 0 (or inverted). |
| Why is it needed? | It separates objects from background, the entry point for blob analysis, contours and counting. |
| Physical / mathematical principle | Classification of pixels into two classes by intensity; $T$ global (fixed or Otsu) or local (adaptive). |
| Internal operation | Global: one comparison per pixel. Otsu: histogram → maximise between-class variance. Adaptive: local mean/Gaussian mean via box/Gaussian filter, then compare. |
| Hardware involved | CPU; trivial on FPGA. |
| Algorithms / protocols | `threshold` (`THRESH_BINARY`, `THRESH_OTSU`, `THRESH_TRIANGLE`), `adaptiveThreshold`, `inRange` (colour). |
| Input representation | 8-bit grey image (Otsu requires 8-bit or 16-bit, depending on the OpenCV version). |
| Output representation | Binary mask (0/255). |
| Interface to next component | Morphology → connected components / contours. |
| Key engineering parameters | T; adaptive: blockSize (odd) and offset C. |
| Selection & configuration | Fixed T with controlled lighting (most stable, deterministic). Otsu for bimodal histograms with varying brightness. Adaptive for uneven illumination or text. |
| Common misconceptions | "Otsu always finds the right threshold." It assumes two classes. With a tiny object on a big background, or three classes, it fails. |
| Limitations | Lighting drift moves binary edges (a fixed T sits at a different point on the edge slope), so binary-edge positions are not metrology-grade. |
| Troubleshooting | Blob area changes with lamp ageing → T is a fixed value on a drifting image, so use Otsu, normalise, or measure edges with sub-pixel gradients instead. |
| Industrial use | Presence checks, counting, label/print inspection, coarse localisation before fine measurement. |

### Otsu's method

For a threshold $t$, let class 0 contain levels ≤ t and class 1 levels > t, with probabilities $\omega_0, \omega_1$ and means $\mu_0, \mu_1$. Otsu chooses

$$
t^* = \arg\max_t\; \sigma_B^2(t), \qquad
\sigma_B^2(t) = \omega_0(t)\,\omega_1(t)\,\big[\mu_0(t) - \mu_1(t)\big]^2
$$

This is equivalent to minimising the within-class variance, because total variance = within + between.

> [!EXAMPLE] Otsu by hand
> 100 pixels: 40 at level 10, 10 at 20, 10 at 200, 40 at 210.
>
> | Split | ω₀ | μ₀ | ω₁ | μ₁ | σ²_B |
> |---|---|---|---|---|---|
> | {10} / {20, 200, 210} | 0.4 | 10 | 0.6 | (200 + 2000 + 8400)/60 = 176.7 | 0.4·0.6·166.7² = **6667** |
> | {10, 20} / {200, 210} | 0.5 | 600/50 = 12 | 0.5 | 10400/50 = 208 | 0.25·196² = **9604** |
> | {10, 20, 200} / {210} | 0.6 | 2600/60 = 43.3 | 0.4 | 210 | 0.24·166.7² = **6667** |
>
> The maximum is the split between 20 and 200. Any threshold in [20, 200) gives this split, and OpenCV returns the lowest, t = 20 (pixels > 20 become foreground).

### Adaptive thresholding

$$
T(x,y) = \operatorname{mean}_{B}(x,y) - C
\quad\text{or}\quad
T(x,y) = (G_\sigma * I)(x,y) - C
$$

over a blockSize × blockSize neighbourhood B.

* **blockSize** must be larger than the features of interest (otherwise their interiors fall to the background class) and smaller than the scale of illumination variation.
* **C** sets how much darker or brighter than the local mean a pixel must be. Positive C suppresses noise in flat areas.
* Failure mode: large uniform regions (bigger than the block) produce noisy, speckled output, because there is no contrast to adapt to.

### Colour thresholding

`inRange(hsv, lower, upper, mask)` keeps pixels inside a box in HSV space. Use it for colour sorting or checking cable colour. Validate under the production illumination, since colour measurements depend on the light spectrum and white balance.

## Edge detection

### Engineering dossier: gradient edges (Sobel, Canny)

| Aspect | Detail |
|---|---|
| What is it? | Finding locations of strong intensity change: gradient magnitude and direction (Sobel), and thin connected edge curves (Canny). |
| Why is it needed? | Edges carry the geometry: dimensions, positions and shape matching all rely on them, and they are less sensitive to illumination level than thresholds. |
| Physical / mathematical principle | First derivative of a smoothed image. An edge is a local maximum of $|\nabla I|$ along the gradient direction. |
| Internal operation | Convolution with derivative kernels → magnitude/direction → (Canny) non-maximum suppression and hysteresis. |
| Hardware involved | CPU SIMD/GPU. |
| Algorithms / protocols | `Sobel`, `Scharr`, `Canny`, `Laplacian`. |
| Input representation | Grey image (8-bit or float). |
| Output representation | Gradient images (`CV_16S`/`CV_32F`) or binary edge map (Canny). |
| Interface to next component | Contours, Hough, sub-pixel edge fitting, edge-based matching. |
| Key engineering parameters | Sobel: aperture (3, 5, 7); Canny: low/high thresholds, aperture, L2 gradient flag; preceding blur σ. |
| Selection & configuration | High:low threshold ratio about 2:1 to 3:1 (Canny's recommendation). Set high so only real edges start chains. |
| Common misconceptions | "The Canny edge pixel is the edge position." It is quantised to whole pixels. Metrology needs sub-pixel refinement. |
| Limitations | Noise → broken/spurious edges; blurred or low-contrast edges vanish; corners and junctions are poorly localised. |
| Troubleshooting | Broken edges → lower the low threshold or blur less; too many edges → raise the high threshold or blur more. |
| Industrial use | Dimension gauging, contour extraction, edge-based alignment, crack detection. |

### Sobel operator

$$
G_x = \begin{bmatrix}-1 & 0 & 1\\ -2 & 0 & 2\\ -1 & 0 & 1\end{bmatrix} * I,\qquad
G_y = \begin{bmatrix}-1 & -2 & -1\\ 0 & 0 & 0\\ 1 & 2 & 1\end{bmatrix} * I
$$

$$
|\nabla I| = \sqrt{G_x^2 + G_y^2}, \qquad \theta = \operatorname{atan2}(G_y, G_x)
$$

The Sobel kernel is a smoothing [1 2 1] combined with a central difference [−1 0 1], so it is separable too. Output must be signed (`CV_16S` or `CV_32F`). The Scharr kernel (3, 10, 3) gives better rotational accuracy for 3 × 3.

### Canny edge detector (all stages)

1. **Gaussian smoothing** (σ chosen for the noise level).
2. **Gradient** magnitude and direction (Sobel).
3. **Non-maximum suppression**: keep a pixel only if its magnitude is ≥ both neighbours along the gradient direction (quantised to 0°, 45°, 90°, 135°). This thins edges to 1 px.
4. **Double threshold**: magnitude > high → strong edge; low < magnitude ≤ high → weak; below low → discarded.
5. **Hysteresis**: keep weak pixels only if they are connected (8-neighbourhood) to a strong pixel.

Canny (1986) derived the detector from three criteria: good detection, good localisation, and a single response per edge.
