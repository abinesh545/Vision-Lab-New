## Stereo matching: finding correspondences

For each pixel $(u, v)$ in the left (reference) image, the matcher evaluates candidate disparities $d \in [d_{min}, d_{max}]$ by comparing a neighbourhood around $(u, v)$ with the neighbourhood around $(u - d, v)$ in the right image.

### Matching costs (block matching)

| Cost | Definition (window W) | Properties |
|---|---|---|
| **SAD** | $\sum_W \lvert I_L(u,v) - I_R(u-d,v) \rvert$ | Cheap; sensitive to gain/offset differences between cameras |
| **SSD** | $\sum_W (I_L - I_R)^2$ | Penalises large differences more; same sensitivity |
| **NCC / ZNCC** | Normalised cross-correlation (zero-mean) | Invariant to gain and offset; costlier |
| **Census** | Hamming distance between bit strings encoding whether each neighbour is darker than the centre pixel | Robust to radiometric differences and noise; hardware-friendly (XOR + popcount) |

> [!EXAMPLE] Census transform of a 3×3 window
> Window values (centre 50): `[40 60 55 / 45 50 70 / 52 30 49]`. Bit = 1 if the neighbour < centre, scanning row by row and skipping the centre: 40→1, 60→0, 55→0, 45→1, 70→0, 52→0, 30→1, 49→1, giving the code `10010011`. The cost between two pixels is the Hamming distance of their codes. A global brightness change leaves the code unchanged.

### Aggregation and optimisation

- **Local (block matching)**: aggregate costs over a window, then pick the minimum (winner-take-all). Large windows are robust in low texture but blur depth edges ("fattening"); small windows are sharp but noisy.
- **Semi-global matching (SGM, Hirschmüller 2005/2008)**: adds smoothness penalties $P_1$ (for disparity changes of ±1) and $P_2$ (for larger jumps) and aggregates costs along 4–8 (or 16) 1D paths across the image. It approximates a 2D global optimisation at linear cost and is the industrial default in many GPU, FPGA and ASIC stereo engines.
- **Learned stereo** (CNN/transformer cost volumes) achieves the best benchmark accuracy, but its behaviour outside the training distribution must be validated for metrology.

> [!VERIFIED] RealSense matching lineage
> Intel's authors describe the R200 processor as using a 7×7 Census transform, a 64-disparity search, 7×7 box-filter aggregation and subpixel refinement. The D4's algorithm is "a configurable superset" that adds techniques such as semi-global matching and cost measures beyond Census. Source: [Keselman et al., arXiv:1705.05548](https://arxiv.org/abs/1705.05548).

### Subpixel refinement

Winner-take-all gives integer disparities, but $\Delta Z$ depends on fractional pixels. A parabola fitted through the costs at $d-1$, $d$ and $d+1$ gives

$$
d_{sub} = d + \frac{C(d-1) - C(d+1)}{2\left(C(d-1) - 2C(d) + C(d+1)\right)}
$$

Good systems reach a subpixel RMS of about **0.05–0.1 px** on well-textured targets. Intel's tuning guidance says that for a well-textured target one "can expect to see Subpixel RMS < 0.1" and uses 0.08 px in its RMS-error graphs ([Intel BKM tuning slides](https://www.realsenseai.com/wp-content/uploads/2020/03/BKM-For-Tuning-D435-and-D415-Cameras-Webinar_Rev3.pdf)). Simple parabola fitting produces **pixel-locking**, a bias toward integer disparities; better interpolators and symmetric refinement reduce it.

### Post-filtering

- **Left-right consistency check**: compute disparity with left as reference and with right as reference; reject pixels where they disagree by > 1 px. This removes occlusions and mismatches.
- **Uniqueness ratio**: reject a pixel if the second-best cost is too close to the best.
- **Texture threshold**: reject pixels in flat regions.
- **Speckle filter**: remove small isolated blobs of disparity.
- **Hole filling / spatial and temporal filters**: cosmetic smoothing, which should be used carefully for measurement.

```widget
sim:stereo-vision
```
