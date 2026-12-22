### Gradient-corrected linear interpolation: Malvar–He–Cutler

Malvar, He and Cutler (ICASSP 2004) showed that a *fixed* linear 5×5 filter can capture most of the benefit of edge-aware methods: start from the bilinear estimate and add a scaled Laplacian of the **measured** channel at that site. For G at an R site:

$$
\hat G(i,j) = \hat G_{bilinear}(i,j) + \alpha\,\Delta_R(i,j), \qquad \Delta_R = R(i,j) - \tfrac14\left(R_{i-2,j} + R_{i+2,j} + R_{i,j-2} + R_{i,j+2}\right)
$$

with gains $\alpha = 1/2$ (G at R/B), $\beta = 5/8$ (R/B at G), $\gamma = 3/4$ (R at B, B at R). Written as 5×5 kernels (scale 1/8):

$$
G@R:\ \frac18\begin{bmatrix}
0&0&-1&0&0\\ 0&0&2&0&0\\ -1&2&4&2&-1\\ 0&0&2&0&0\\ 0&0&-1&0&0
\end{bmatrix}
\qquad
R@B:\ \frac18\begin{bmatrix}
0&0&-\tfrac32&0&0\\ 0&2&0&2&0\\ -\tfrac32&0&6&0&-\tfrac32\\ 0&2&0&2&0\\ 0&0&-\tfrac32&0&0
\end{bmatrix}
$$

$$
R@G\text{ (R row)}:\ \frac18\begin{bmatrix}
0&0&\tfrac12&0&0\\ 0&-1&0&-1&0\\ -1&4&5&4&-1\\ 0&-1&0&-1&0\\ 0&0&\tfrac12&0&0
\end{bmatrix}
$$

(The R@G kernel for a G site in a B row is the transpose.) Each kernel's weights sum to 8/8 = 1, so flat areas pass unchanged. The paper reports a clear improvement over bilinear interpolation and about 0.5 dB PSNR over a previously published linear method, with filters that are nearly optimal in a Wiener sense — at the cost of 5×5 support — i.e. **four line buffers** in a streaming implementation.

> [!CALCULATED] Kernel sum check for G@R
> Weights: centre 4, four ×2, four ×(−1): $4 + 4\cdot2 - 4\cdot1 = 8$ → ÷8 = 1 ✓.

### Demosaicing artefacts

| Artefact | Appearance | Cause | Mitigation |
|---|---|---|---|
| Zipper | Alternating bright/dark pixels along edges | Interpolating across an edge with alternating site types | Edge-directed interpolation |
| False colour | Coloured fringes at black/white edges and fine detail | R, G, B estimated from different sides of an edge | Colour-difference interpolation, chroma median filtering |
| Moiré / maze | Coloured or labyrinth patterns on fine periodic textures | Aliasing: R/B sampled at half pitch | Optical low-pass filter, higher resolution, mono sensor |
| Edge bias | Sub-pixel shift of detected edges by colour | Asymmetric interpolation | Measure on raw green sites or on a mono camera |

```widget
sim:bayer-demosaic
```

## Colour correction matrix

The sensor's R, G, B filter curves are not those of any standard colour space. A **3×3 colour correction matrix (CCM)** maps white-balanced, linear sensor RGB to linear target RGB (e.g. linear sRGB / BT.709 primaries):

$$
\begin{bmatrix} R_s \\ G_s \\ B_s \end{bmatrix} =
\begin{bmatrix} m_{11} & m_{12} & m_{13} \\ m_{21} & m_{22} & m_{23} \\ m_{31} & m_{32} & m_{33} \end{bmatrix}
\begin{bmatrix} R \\ G \\ B \end{bmatrix}
$$

It is computed by least-squares fitting from images of a colour chart with known reference values. Rows usually sum to 1 so that white stays white after white balance; off-diagonal terms are typically negative, undoing the spectral overlap of the filters (and optical crosstalk).

> [!MODEL] Applying an illustrative CCM
> Matrix (illustrative, not from a real camera): rows [1.6, −0.4, −0.2], [−0.3, 1.5, −0.2], [0.0, −0.5, 1.5]. Row sums: 1.0, 1.0, 1.0.
> Input (0.5, 0.4, 0.3):
> * $R_s = 1.6(0.5) - 0.4(0.4) - 0.2(0.3) = 0.80 - 0.16 - 0.06 = 0.58$
> * $G_s = -0.3(0.5) + 1.5(0.4) - 0.2(0.3) = -0.15 + 0.60 - 0.06 = 0.39$
> * $B_s = 0 - 0.5(0.4) + 1.5(0.3) = -0.20 + 0.45 = 0.25$
>
> Colours become more saturated. **Noise cost**: for uncorrelated equal noise per channel, the output noise of row 1 is $\sqrt{1.6^2 + 0.4^2 + 0.2^2} = \sqrt{2.76} = 1.66\times$ the input noise.

## Gamma correction and the sRGB transfer function

Sensor data is linear in light. Displays and image files (JPEG, PNG) expect a **gamma-encoded** signal that allocates more codes to dark tones, matching human lightness perception. The sRGB encoding (IEC 61966-2-1) for linear $L \in [0,1]$:

$$
V = \begin{cases} 12.92\,L & L \le 0.0031308 \\ 1.055\,L^{1/2.4} - 0.055 & L > 0.0031308 \end{cases}
$$

and decoding: $L = V/12.92$ for $V \le 0.04045$, else $L = \left(\frac{V + 0.055}{1.055}\right)^{2.4}$.

> [!CALCULATED] 18 % grey in sRGB
> $L = 0.18$: $0.18^{1/2.4} = e^{\ln(0.18)/2.4} = e^{-0.7145} = 0.4895$; $V = 1.055 \times 0.4895 - 0.055 = 0.4614$ → 8-bit $0.4614 \times 255 = 117.6 \approx 118$.
> A surface reflecting 18 % of the light is stored near mid-scale, not at 46 (= 0.18 × 255).

> [!WARNING] Why measurement pipelines keep linear data
> Gamma is non-linear: averaging, sub-pixel edge interpolation, flat-field correction, photometric stereo and intensity-based thickness or reflectance measurements all assume values proportional to light. A 50 % threshold edge on gamma-encoded data is not at the 50 % light position. Set the camera's `Gamma` to 1.0 (or disable the LUT) for measurement, and apply gamma only for display.

