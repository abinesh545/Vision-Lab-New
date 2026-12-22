
## Working distance and focal length estimation

From the thin-lens equation (real-is-positive, distances to the principal planes) and $m = v/u$:

$$
v = f(1+m), \qquad u = f\left(1 + \frac{1}{m}\right) \quad\Rightarrow\quad f = \frac{u\,m}{1+m}
$$

Substituting $m = s/\text{FOV}$:

$$
f = \frac{u \cdot s}{\text{FOV} + s} \;\approx\; \frac{\text{WD} \cdot s}{\text{FOV} + s}
$$

The approximation replaces $u$ by the working distance WD, which ignores the offset between the lens front and the front principal plane. For $m \ll 1$ it reduces to the familiar $f \approx \text{WD}\cdot s/\text{FOV}$.

> [!WARNING] Where the approximation breaks
> At short distances the principal-plane offset (often 5–30 mm for C-mount lenses) is a large fraction of WD. Treat $f$ from this formula as a starting point; confirm with the vendor's lens calculator or by measuring FOV on a prototype.

```widget
calc:focal-length
```

```widget
calc:working-distance
```

### Worked example: choosing a lens for a 100 mm field

> [!CALCULATED] 2/3″ 5 MP camera, FOV 100 mm wide, WD 350 mm
> $s_H = 8.446$ mm. $f = 350 \times 8.446/(100 + 8.446) = 2956.1/108.446 = 27.26$ mm → choose 25 mm.
> Check: $m = 25/(350 - 25) = 0.07692$; FOV $= 8.446/0.07692 = 109.8$ mm ≥ 100 ✓.
> Object pixel $= 3.45/0.07692 = 44.9$ µm/px.

## Pixel scale: px/mm, mm/px and µm/px

The object-space pixel size (sampling distance) is

$$
p_{obj} = \frac{p}{m} = \frac{\text{FOV}}{N_{px}}
$$

and its reciprocal is the pixel density in px/mm. The two expressions agree because $\text{FOV} = N_{px}\,p/m$.

| Quantity | Formula | Units | Typical use |
|---|---|---|---|
| Object pixel | $p/m$ or FOV/N | µm/px or mm/px | Uncertainty, feature size in px |
| Pixel density | $m/p$ or N/FOV | px/mm | Converting tolerances to pixels |
| Feature size in px | feature / $p_{obj}$ | px | Detection reliability (≥ 3–4 px) |

```widget
calc:pixel-to-mm
```

## Spatial sampling versus measurement accuracy

### Engineering dossier: sampling and accuracy

| Aspect | Detail |
|---|---|
| What is it? | The relation between object pixel size and the uncertainty with which a dimension can actually be measured. |
| Why is it needed? | Designers often equate µm/px with accuracy; real accuracy can be 10× better (sub-pixel) or 10× worse (calibration, perspective, mechanics). |
| Physical / mathematical principle | Nyquist sampling; edge-spread function; least-squares fitting over many edge points; GUM error propagation. |
| Internal operation | An edge spreads over several pixels (lens PSF + pixel aperture); its position is estimated by interpolating grey values. |
| Hardware involved | Sensor (SNR, bit depth), lens (MTF), illumination (contrast, stability). |
| Algorithms / protocols | Sub-pixel edge detection (gradient peak interpolation, moment-based, ESF fitting), circle/line fitting, calibration. |
| Input representation | Grey-level profile across the edge. |
| Output representation | Edge position with sub-pixel resolution and a standard uncertainty. |
| Interface to next component | Uncertainty budget and the decision rule (pass/fail with guard bands). |
| Key engineering parameters | Object pixel, edge contrast, SNR, MTF at edge frequencies, number of edge points fitted. |
| Selection & configuration | Start with object pixel ≤ tolerance band / 10; adjust based on validated sub-pixel performance. |
| Common misconceptions | "1/100 px sub-pixel accuracy" — achievable in repeatability on synthetic edges, almost never in accuracy on real parts. |
| Limitations | Edge quality of the part itself (burrs, radii, roughness), illumination edge bias. |
| Troubleshooting | Good repeatability, poor accuracy → systematic errors (calibration, perspective, edge bias). |
| Industrial use | Dimensional gauging, positioning, robot guidance. |

The **sampling theorem** reminds us that the sensor reconstructs spatial frequencies only up to $1/(2 p_{obj})$ in object space. But an edge position is not a frequency to be resolved — it is a **parameter to be estimated**. With an edge blurred over 3–5 pixels and good SNR, interpolation locates it far more finely than one pixel.

> [!PRINCIPLE] Rule of ten
> A long-standing metrology heuristic says the measuring instrument's resolution should be about **1/10 of the tolerance band** (the full width, e.g. 10 µm for ±5 µm). For vision, that starts the design at an object pixel ≤ 1 µm for a ±5 µm tolerance. Sub-pixel methods may justify a coarser pixel, but only with a validated uncertainty budget.
