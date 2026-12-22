## Filtering

### Engineering dossier: smoothing filters

| Aspect | Detail |
|---|---|
| What is it? | Neighbourhood operations that suppress noise: **linear** (Gaussian, box, i.e. convolution) and **non-linear** (median, bilateral). |
| Why is it needed? | Derivatives (edges) and thresholds amplify noise. Smoothing first makes them stable. |
| Physical / mathematical principle | Convolution $g = f * k$; Gaussian = optimal compromise between spatial and frequency localisation. Median = rank-order statistic. |
| Internal operation | Gaussian: separable 1D passes over rows then columns. Median: sorting/histogram of each window. |
| Hardware involved | CPU SIMD, GPU; some cameras/FPGAs do it on board. |
| Algorithms / protocols | `GaussianBlur`, `blur`, `medianBlur`, `bilateralFilter`. |
| Input representation | Grey or colour image. |
| Output representation | Same size/type image (border handled by `borderType`). |
| Interface to next component | Thresholding, edge detection, matching. |
| Key engineering parameters | Gaussian: σ and kernel size. Median: window size (odd). |
| Selection & configuration | Gaussian for sensor (photon/read) noise; median for impulse (salt-and-pepper) noise and small specks while keeping edges sharp. |
| Common misconceptions | "More smoothing = more accurate measurement." Smoothing moves the edges of thin or curved features, and merges nearby features. |
| Limitations | Gaussian blurs edges (lower gradient, positional bias on corners); median removes thin lines narrower than half the window. |
| Troubleshooting | Measurements shift with σ → feature size comparable to the kernel, so reduce σ or measure on unsmoothed data with sub-pixel fitting. |
| Industrial use | Pre-processing for almost every inspection. |

### Gaussian filter

$$
G_\sigma(x,y) = \frac{1}{2\pi\sigma^2}\exp\!\left(-\frac{x^2 + y^2}{2\sigma^2}\right)
= g_\sigma(x)\,g_\sigma(y)
$$

* **Separability**: a $k \times k$ kernel costs $k^2$ multiplications per pixel directly, but only $2k$ as two 1D passes. For k = 9, that is 81 vs 18.
* **Kernel size**: 99.7 % of the weight lies within ±3σ, so use $k \approx 2\lceil 3\sigma\rceil + 1$ (σ = 1.5 → k = 11 for full support; 7 is often used in practice).
* OpenCV, when σ ≤ 0 is passed, derives it from the size: $\sigma = 0.3\,((k-1)\cdot 0.5 - 1) + 0.8$ (k = 5 → σ = 1.1).
* Noise reduction: for white noise, a Gaussian of σ (in pixels) reduces the noise standard deviation by about $1/(2\sqrt{\pi}\,\sigma)$. σ = 1 cuts the noise to about 28 %.

> [!EXAMPLE] 1D Gaussian kernel, σ = 1, k = 5
> Unnormalised weights $e^{-x^2/2}$ at x = −2…2: 0.1353, 0.6065, 1, 0.6065, 0.1353; sum = 2.4837.
> Normalised: **0.0545, 0.2442, 0.4026, 0.2442, 0.0545**. Apply it horizontally, then vertically.

### Median filter

Replaces each pixel by the median of its $k \times k$ neighbourhood.

* Removes isolated outliers completely when fewer than half of the window's pixels are outliers (an isolated hot pixel in a 3 × 3 window is replaced).
* Preserves step edges (no blurring of an ideal step), but rounds corners and deletes lines thinner than about k/2.
* Non-linear: no frequency response, not separable. OpenCV has fast paths for 8-bit images.

| Filter | Best against | Edge behaviour | Cost |
|---|---|---|---|
| Box (mean) | Gaussian noise (quick) | Blurs, ringing in frequency | Lowest (integral images) |
| Gaussian | Gaussian noise | Blurs smoothly | Low (separable) |
| Median | Salt-and-pepper, dust specks | Keeps steps, removes thin lines | Medium |
| Bilateral | Noise while keeping edges | Keeps edges, can create "staircase" | High |

## Histogram analysis

A histogram $h(i)$ counts pixels per grey level. It reveals exposure (clipping at 0 or 255), contrast (spread), and bimodality (object vs background), which decides whether global thresholding will work.

* **Saturation check**: more than a few pixels at 255 in a measurement region means the edge positions are biased. Reduce exposure.
* **Contrast stretching / equalisation** (`equalizeHist`, `CLAHE`) helps *visual* inspection and some detectors, but changes the grey values non-linearly. Do not use it before grey-value-based measurements (e.g. sub-pixel interpolation assumes a linear response).
* Region statistics (mean, σ, percentiles in an ROI) are robust "presence/absence" or "is the label there?" features.
