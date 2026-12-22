This chapter turns the optics of [lens optics](/learn/lens-optics) and the datasheet literacy of [lens specifications](/learn/lens-specifications) into the arithmetic every vision engineer does before ordering hardware: sensor size, field of view, magnification, focal length, working distance, pixel scale, and — most importantly — an honest estimate of the achievable **measurement uncertainty**. It ends with a full case study: a 15 × 15 mm field, ±5 µm tolerance, a Baumer VCXU.2-57C camera and an OPT 12 mm lens, at 20 mm and 100 mm working distance.

> [!PRINCIPLE] Three different "resolutions"
> 1. **Sampling resolution** — object-space pixel size (µm/px). Pure geometry.
> 2. **Optical resolution** — the smallest detail the lens transfers with useful contrast (MTF, Airy disk).
> 3. **Measurement uncertainty** — how close a reported dimension is to the truth, including calibration, environment and mechanics.
> They are related but not interchangeable. Only (3) answers "can we hold ±5 µm?".

## Sensor dimensions and pixel pitch

The active sensor area follows directly from resolution and pixel pitch $p$:

$$
s_H = N_H \cdot p, \qquad s_V = N_V \cdot p, \qquad s_D = \sqrt{s_H^2 + s_V^2}
$$

> [!CALCULATED] Baumer VCXU.2-57C (Sony IMX548)
> $N_H \times N_V = 2464 \times 2048$ px, $p = 2.74$ µm (see the verified specification in the case study below).
> $s_H = 2464 \times 2.74\,\mu\text{m} = 6751.4\,\mu\text{m} = 6.751$ mm
> $s_V = 2048 \times 2.74\,\mu\text{m} = 5611.5\,\mu\text{m} = 5.612$ mm
> $s_D = \sqrt{6.751^2 + 5.612^2} = \sqrt{45.58 + 31.49} = 8.779$ mm (matches the 8.78 mm in Baumer's EMVA 1288 sheet).

Always compute from pixel count × pitch of the **actually read-out** region. If you use a region of interest (ROI) or binning, the sensor dimension and effective pixel pitch change accordingly (2×2 binning doubles $p$ and halves the pixel count).

## Field of view and magnification

```widget
diagram:m05-fov-geometry
```

### Engineering dossier: FOV and magnification

| Aspect | Detail |
|---|---|
| What is it? | FOV: the object-plane area imaged onto the sensor. Magnification $m$: ratio of image size to object size. |
| Why is it needed? | It fixes the object-space pixel size and determines which lens and distance are required. |
| Physical / mathematical principle | Similar triangles through the lens: $m = s/\text{FOV} = v/u$; thin-lens equation links $u$, $v$, $f$. |
| Internal operation | The lens images the object plane at scale $m$; the sensor samples it with pitch $p$. |
| Hardware involved | Sensor, lens, mounting (sets distance), spacers/extension tubes. |
| Algorithms / protocols | Calibration determines the true scale (mm/px) and distortion. |
| Input representation | Sensor size (mm), FOV (mm), distances (mm), focal length (mm). |
| Output representation | $m$ (dimensionless, often written 0.37×), FOV (mm), µm/px. |
| Interface to next component | Feeds focal-length/WD selection and the uncertainty budget. |
| Key engineering parameters | Limiting axis, aspect-ratio mismatch, margins for part positioning. |
| Selection & configuration | Use the axis that requires the smaller $m$ so that the whole required field fits. |
| Common misconceptions | "FOV = sensor size × WD / f" is exact — it is an approximation valid only for $u \gg f$. |
| Limitations | Thin-lens model; principal-plane offsets and distortion change real FOV by a few %. |
| Troubleshooting | Measured FOV ≠ computed → principal plane offset, nominal f tolerance, WD measured to wrong reference. |
| Industrial use | Every system design. |

$$
m = \frac{s}{\text{FOV}} \quad\Rightarrow\quad \text{FOV} = \frac{s}{m}
$$

When the required field is square but the sensor is not (as here, 6.751 × 5.612 mm), the **short sensor axis limits** a square field: fit the 15 mm on the 5.612 mm axis, and the long axis then shows more than 15 mm.

```widget
calc:magnification
```

```widget
calc:field-of-view
```
