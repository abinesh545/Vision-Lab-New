
## Case study: 15 × 15 mm field at ±5 µm

### Requirements and candidate hardware

| Requirement | Value |
|---|---|
| Field of view | 15 × 15 mm |
| Working distance scenarios | 20 mm and 100 mm |
| Target accuracy | ±5 µm (tolerance band 10 µm) |
| Candidate camera | Baumer VCXU.2-57C |
| Candidate lens | OPT 12 mm (OPT-C1218-5M) |

> [!VERIFIED] Baumer VCXU.2-57C
> USB 3.0, colour, Sony IMX548 global-shutter CMOS, 1/1.8″, 2464 × 2048 px, 2.74 × 2.74 µm pixels, up to 75 fps, C-mount. Sources: [Baumer product page](https://www.baumer.com/int/en/product-overview/industrial-cameras-image-processing/industrial-cameras/cx-series/vcxg-vcxu-cameras/global-shutter-cameras/vcxu/vcxu-2-57c/p/47305), [datasheet](https://media.baumer.com/Baumer_VCXU.2-57C_EN_20250722_DS.pdf). A monochrome variant, VCXU.2-57M, uses the same sensor. Checked 2026-12-21; confirm the current datasheet revision.

> [!VERIFIED] OPT-C1218-5M (published values)
> 12 mm, F1.8–F16, C-mount, for sensors up to 2/3″, up to 140 lp/mm, distortion < 0.55 %, working distance 150 mm – ∞ ([OPT](https://en.optmv.com/content/details75_981.html), [Eureca](https://www.eureca.de/651-1-OPT_5MP_Fixed_Focal_Length_Lenses_06230022.html)). The principal-plane positions are **not** published; see [lens specifications](/learn/lens-specifications) for details and caveats.

### Step 1 — Required magnification

The square field must fit the **short** sensor axis (5.612 mm):

$$
m = \frac{s_V}{\text{FOV}_V} = \frac{5.6115\ \text{mm}}{15\ \text{mm}} = 0.3741
$$

Resulting long-axis field: $\text{FOV}_H = 6.7514/0.3741 = 18.05$ mm. The full image is therefore 18.05 × 15.00 mm.

### Step 2 — Object-space pixel size

$$
p_{obj} = \frac{p}{m} = \frac{2.74\ \mu\text{m}}{0.3741} = 7.324\ \mu\text{m/px}
\qquad
\frac{1}{p_{obj}} = 136.5\ \text{px/mm}
$$

Cross-check: $15\ \text{mm}/2048\ \text{px} = 7.324\ \mu\text{m/px}$ ✓.

### Step 3 — Thin-lens geometry for f = 12 mm

$$
u = f\left(1 + \frac{1}{m}\right) = 12 \times (1 + 2.6731) = 44.08\ \text{mm}
$$

$$
v = f(1 + m) = 12 \times 1.3741 = 16.49\ \text{mm}
$$

Extension beyond infinity focus: $v - f = 4.49$ mm. Object-to-image distance $u + v = 60.57$ mm.

> [!CALCULATED] What this means for the 12 mm lens
> * The lens must focus at $u \approx 44$ mm from its front principal plane. Its published working range starts at **150 mm**, so the built-in helicoid cannot do it.
> * The required 4.49 mm of extra image distance can be supplied by **extension tubes** (e.g. 5 mm tube, then fine-adjust; the exact tube depends on the lens's helicoid travel at its MOD setting: at MOD, $x' = 144/138 = 1.04$ mm is already available, so ≈ 3.5–4.5 mm of tubes).
> * The physical working distance (front of lens to part) is **less than 44 mm** by the unknown front-vertex-to-principal-plane offset — perhaps 30–40 mm. Measure on a prototype.
> * The lens was designed for distant objects; at $m = 0.37$ aberrations (especially field curvature and spherical aberration) increase. The "140 lp/mm" rating is not guaranteed at this magnification.

### Step 4 — Feasibility at WD = 100 mm

Required focal length (thin lens, $u \approx$ WD):

$$
f = \frac{u\,s}{\text{FOV} + s} = \frac{100 \times 5.6115}{15 + 5.6115} = \frac{561.15}{20.6115} = 27.2\ \text{mm}
$$

| Option at u ≈ 100 mm | m | FOV (H × V, mm) | µm/px | Notes |
|---|---|---|---|---|
| 12 mm (OPT-C1218-5M) | 12/88 = 0.136 | 49.5 × 41.1 | 20.1 | Below its 150 mm MOD — needs $v - f = 1.64$ mm (≈ 0.6 mm more than the helicoid gives); field far too large |
| 25 mm lens | 25/75 = 0.333 | 20.3 × 16.8 | 8.2 | Covers 15 × 15 ✓; $v = 33.3$ mm → 8.3 mm extension beyond infinity focus (tube needed) |
| 35 mm lens | 35/65 = 0.538 | 12.5 × 10.4 | 5.1 | Field too small ✗ |
| ~0.37× bi-telecentric lens with ~100 mm WD | 0.37 (fixed) | ≈ 18 × 15 | ≈ 7.3 | Constant scale over depth; check vendor catalogues for exact WD |

At 100 mm WD the 12 mm lens is simply the wrong focal length. A 25 mm lens with an extension tube, a dedicated macro lens, or (best for measurement) a telecentric lens with $m \approx 0.35$–$0.4$ is needed.

### Step 5 — Feasibility at WD = 20 mm

$$
f = \frac{20 \times 5.6115}{20.6115} = 5.4\ \text{mm}
$$

With the 12 mm lens focused at $u = 20$ mm: $v = 1/(1/12 - 1/20) = 30$ mm, $m = 1.5$, FOV $= 5.612/1.5 = 3.7$ mm — far too small, and it would need 18 mm of extension. A 5–6 mm lens at 20 mm is technically conceivable but problematic for measurement:

* very short entrance-pupil distance → large perspective error: $7.5\ \text{mm} \times 0.1\ \text{mm}/20\ \text{mm} = 37.5$ µm per 0.1 mm of height change;
* short focal-length C-mount lenses usually have high distortion and are not corrected for close range;
* there is almost no space for illumination between lens and part.

> [!TIP] Engineering recommendation for the 20 mm constraint
> Challenge the requirement first: is 20 mm a real mechanical limit? If yes, consider a folding mirror or prism so that the optics sit farther away, or a compact telecentric/macro lens whose specified working distance fits (check vendor data). Otherwise, design for ≥ 60–100 mm.
