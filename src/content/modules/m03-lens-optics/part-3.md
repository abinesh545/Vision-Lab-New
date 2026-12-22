
## Aperture, F-number and pupils

### Engineering dossier: aperture and F-number

| Aspect | Detail |
|---|---|
| What is it? | The **aperture stop** (iris diaphragm) is the opening that limits the size of the ray bundle from each object point. The **F-number** is $N = f/D$, where $D$ is the entrance-pupil diameter. |
| Why is it needed? | It trades light (∝ 1/N²) against depth of field (∝ N), aberrations (fewer at larger N) and diffraction (worse at larger N). |
| Physical / mathematical principle | Image irradiance $E \propto \dfrac{\pi L}{4 N_w^2}$ for radiance $L$; Airy diameter ∝ λN; geometric blur ∝ 1/N. |
| Internal operation | Overlapping blades form a near-circular opening, typically placed near the optical centre of the lens. |
| Hardware involved | Manual iris ring with lock screw, or motorised/P-iris in some lenses. Fixed-aperture lenses exist for robustness. |
| Algorithms / protocols | Exposure/aperture trade-off; focus/aperture set-up procedure. |
| Input representation | F-stop setting (1.4, 2, 2.8, 4, 5.6, 8, 11, 16: each step ×√2 in N, ×½ in light). |
| Output representation | Image brightness, DOF, sharpness. |
| Interface to next component | Sets the cone angle of light hitting the sensor (relevant for microlens acceptance and filter angle shift). |
| Key engineering parameters | Max aperture (min N), working F-number $N_w$, iris range, entrance-pupil position. |
| Selection & configuration | Usually best sharpness 1–2 stops below maximum aperture; stop down for DOF until diffraction blur reaches ~2 px. |
| Common misconceptions | "f/1.8 is always better" — wide open often has more aberrations and less DOF. |
| Limitations | Light loss at large N; diffraction; vignetting at small N. |
| Troubleshooting | Image sharp centre, soft edges wide open → stop down 1–2 stops; soft everywhere at f/16 → diffraction. |
| Industrial use | Every set-up: the iris is the main knob that balances DOF, sharpness and exposure. |

### Entrance and exit pupils

The **entrance pupil** is the image of the aperture stop seen from the object side; the **exit pupil** is its image seen from the sensor side. The F-number is defined with the entrance-pupil diameter. The entrance-pupil **position** is the perspective centre of the lens: it is the point the pinhole camera model places at the origin, and it is the point about which you rotate for parallax-free panoramas. In an object-side telecentric lens the entrance pupil is at infinity.

### Working (effective) F-number

The datasheet F-number applies to an object at infinity. At finite magnification, the image is formed farther away ($v = f(1+m)$), so the light cone is narrower:

$$
N_w \approx N\,(1 + m)
$$

(assuming a pupil magnification of 1). At $m = 0.37$ an f/4 setting behaves like f/5.5 for exposure, diffraction and depth of focus; at $m = 1$ like f/8. This is often forgotten in close-up machine vision.

## Circle of confusion and depth of field

```widget
diagram:m03-depth-of-field
```

Only one object plane is imaged perfectly sharply. A point nearer or farther focuses behind or in front of the sensor, and its ray cone cuts the sensor in a small disc: the **blur circle**. If that disc is no larger than an acceptable diameter $c$ — the **circle of confusion** — the point is considered "in focus". For machine vision a sensible choice is $c \approx 1$–$2$ pixel pitches (film photography's 0.03 mm convention is far too large).

### Derivation intuition

The aperture diameter is $D = f/N$. A point that comes to focus a distance $\Delta v$ from the sensor produces a blur circle of diameter $\approx D\,\Delta v / v$ by similar triangles. Requiring this to be $\le c$ gives an allowed image-side shift $\Delta v \le c\,v/D = c\,N\,v/f = N c (1+m)$. Converting image-side shift to object-side shift via the longitudinal magnification ($\Delta u \approx \Delta v / m^2$) and counting both directions:

$$
\text{DOF} \approx \frac{2\,N\,c\,(1+m)}{m^2}
$$

This approximation is valid when the object is well inside the hyperfocal distance (true for almost all machine vision set-ups). The exact limits, with hyperfocal distance $H = f^2/(Nc) + f$, are

$$
u_{near} = \frac{u\,(H - f)}{H - 2f + u}, \qquad u_{far} = \frac{u\,(H - f)}{H - u}
$$

> [!CALCULATED] Depth of field worked example
> $f = 12$ mm, $m = 0.374$ (so $u = 44.08$ mm), $N = 4$, pixel 2.74 µm, $c = 2$ px $= 5.48$ µm $= 0.00548$ mm.
> $\text{DOF} \approx 2 \times 4 \times 0.00548 \times 1.374 / 0.374^2 = 0.06024 / 0.1399 = 0.43$ mm.
> At $N = 8$ the DOF doubles to 0.86 mm — but see the diffraction section: at $N_w = 8 \times 1.374 = 11$ the Airy disk is 14.8 µm, i.e. 5.4 pixels. DOF and resolution must be traded.

Key relationships (at fixed $c$):

| Change | Effect on DOF |
|---|---|
| Double N (stop down 2 stops) | ×2 |
| Double magnification (closer / longer f) | ≈ ×¼ (for small m) |
| Larger pixels with c tied to pixel size | ∝ c |
| Same FOV, smaller sensor (shorter f) | Larger DOF (m smaller) |

### Depth of focus

**Depth of focus** is the image-side counterpart: the tolerance on the sensor position for a given $c$:

$$
\delta_{image} \approx 2\,N_w\,c = 2\,N\,(1+m)\,c
$$

> [!EXAMPLE] How precise must the sensor position be?
> $N = 2.8$, $m \approx 0$, $c = 3.45$ µm: $\delta = 2 \times 2.8 \times 3.45 = 19.3$ µm total (±9.7 µm). A sensor tilted by 10 µm across its width, a C-mount thread not seated, or a stack of filters added after focusing can all exceed this. Mechanical flange-distance tolerances are therefore not academic: they are why high-resolution cameras specify sensor tilt and flange accuracy.
