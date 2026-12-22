## White balance

The R, G and B channels have different sensitivities, and the illuminant has its own spectrum. White balance scales the channels so that a neutral (grey/white) object yields equal values:

$$
R' = g_R R, \quad G' = g_G G, \quad B' = g_B B, \qquad \text{usually } g_G = 1
$$

**Grey-world** assumes the scene averages to grey: $g_R = \bar{G}/\bar{R}$, $g_B = \bar{G}/\bar{B}$. **White-patch** uses the brightest region. In machine vision the reliable method is a **one-time calibration on a grey reference card** under the actual illumination, then fixed gains (`BalanceRatio` / `BalanceRatioSelector` in GenICam).

> [!EXAMPLE] Calibrating white balance on a grey card
> Black-level-corrected means on the card: $\bar R = 820$, $\bar G = 1640$, $\bar B = 1093$.
> $g_R = 1640/820 = 2.000$; $g_B = 1640/1093 = 1.500$.
> After gains: R = 1640, G = 1640, B = 1639.5 → neutral.

> [!WARNING] Auto white balance in inspection
> Continuous auto-WB adjusts to the *scene*, not the light. A conveyor full of red parts will be pushed toward cyan. For colour measurement use fixed, calibrated gains and controlled illumination.

## Demosaicing fundamentals

### Engineering dossier: demosaicing

| Aspect | Detail |
|---|---|
| What is it? | Estimating the two missing colour values at every photosite of a CFA image. |
| Why is it needed? | Each photosite measured one colour only; RGB output needs three. |
| Physical / mathematical principle | Interpolation from neighbouring samples, often exploiting inter-channel correlation (colour differences vary slowly). |
| Internal operation | Convolution kernels selected by site type, optionally steered by local gradients. |
| Hardware involved | ISP block in sensor/FPGA/SoC, or host CPU/GPU. |
| Algorithms / protocols | Nearest neighbour, bilinear, Hamilton–Adams, Malvar–He–Cutler, VNG, AHD, learned methods. |
| Input representation | Bayer mosaic, 1 sample/px. |
| Output representation | RGB, 3 samples/px. |
| Interface to next component | Colour correction matrix. |
| Key engineering parameters | Kernel size (line buffers), artefact level, compute cost. |
| Selection & configuration | Choose the pattern correctly; choose quality vs speed; consider avoiding demosaic altogether for measurement. |
| Common misconceptions | "Demosaicing recovers the true colour at each pixel." It estimates. |
| Limitations | Zipper, false colour, moiré, edge bias. |
| Troubleshooting | Colour fringes at edges, maze patterns → wrong pattern or weak algorithm. |
| Industrial use | Every colour camera output; host-side when transmitting RAW. |

Notation: in an RGGB mosaic there are four site types — R sites, B sites, G sites in R rows (Gr), and G sites in B rows (Gb).

### Nearest neighbour

Copy the nearest sample of the missing colour (e.g. use the R in the same 2×2 tile for all four pixels). Cheapest possible; produces blocky colour edges and strong zipper artefacts. Useful only for previews.

### Bilinear interpolation — exact kernels

Bilinear demosaicing averages the nearest available samples of each colour:

| Site | Missing value | Estimate |
|---|---|---|
| R or B site | G | $\hat G = \frac14 (G_N + G_S + G_E + G_W)$ |
| R site | B | $\hat B = \frac14 (B_{NE} + B_{NW} + B_{SE} + B_{SW})$ |
| B site | R | $\hat R = \frac14 (R_{NE} + R_{NW} + R_{SE} + R_{SW})$ |
| Gr site (R row) | R | $\hat R = \frac12 (R_W + R_E)$ |
| Gr site (R row) | B | $\hat B = \frac12 (B_N + B_S)$ |
| Gb site (B row) | R | $\hat R = \frac12 (R_N + R_S)$ |
| Gb site (B row) | B | $\hat B = \frac12 (B_W + B_E)$ |

Equivalently, place each channel's samples in a zero-filled full-size plane and convolve:

$$
K_G = \frac14 \begin{bmatrix} 0 & 1 & 0 \\ 1 & 4 & 1 \\ 0 & 1 & 0 \end{bmatrix}, \qquad
K_{R,B} = \frac14 \begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}
$$

At a site where the channel was measured, the centre weight (4/4 = 1) returns the original value because the neighbours of the same channel are zero in the zero-filled plane at the relevant positions.

> [!CALCULATED] Bilinear G at an R site
> Neighbours G_N = 100, G_S = 104, G_E = 98, G_W = 102 → $\hat G = (100 + 104 + 98 + 102)/4 = 101$.

Bilinear interpolation treats each channel independently and averages *across* edges, so it blurs and produces **zipper** artefacts (alternating light/dark pixels along edges) and **false colour** (colour fringes where R, G and B are interpolated from different sides of an edge).

### Edge-aware demosaicing: Hamilton–Adams

Hamilton and Adams (Kodak patent US 5,629,734) interpolate green **along** an edge rather than across it, using both a green gradient and a second-order term from the centre channel (here R at an R site):

$$
\Delta H = |G_{W} - G_{E}| + |2R_{0} - R_{WW} - R_{EE}|, \qquad
\Delta V = |G_{N} - G_{S}| + |2R_{0} - R_{NN} - R_{SS}|
$$

* If $\Delta H < \Delta V$: $\hat G = \frac{G_W + G_E}{2} + \frac{2R_0 - R_{WW} - R_{EE}}{4}$
* If $\Delta V < \Delta H$: $\hat G = \frac{G_N + G_S}{2} + \frac{2R_0 - R_{NN} - R_{SS}}{4}$
* If equal: average of both estimates.

($R_{WW}$ is the red sample two pixels to the west.) The Laplacian correction term uses the measured red curvature to sharpen the green estimate. R and B are then interpolated on colour differences ($R - G$, $B - G$), which vary slowly within objects.

