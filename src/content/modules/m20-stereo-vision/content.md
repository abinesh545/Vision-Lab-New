A single camera measures **directions**, not distances: every pixel corresponds to a ray, and every point along that ray lands on the same pixel. Stereo vision recovers the missing third coordinate the way human eyes do. Two cameras a known distance apart see the same point from slightly different positions, and the **shift** between the two images (disparity) encodes depth. This module develops stereo from geometry to depth maps and point clouds, derives the depth-uncertainty law that governs every stereo system, and applies it to the Intel RealSense D405.

## Monocular vs stereo

| Approach | How depth is obtained | Limitation |
|---|---|---|
| Monocular, calibrated | Only if extra knowledge exists: known object size, known plane (e.g. conveyor), focus/defocus cues, learned priors | Scale ambiguity in general |
| Monocular + motion (structure-from-motion) | Camera moves; successive views act as a stereo pair with an unknown baseline | Scale unknown without odometry; scene must be static |
| **Stereo (binocular)** | Two calibrated cameras with a known baseline; triangulation per pixel | Needs texture and correspondences; accuracy falls with Z² |
| Active (laser triangulation, structured light, ToF) | Project a known pattern or measure time | Covered in the laser triangulation and other-3D modules |

> [!PRINCIPLE] Depth needs two rays
> A 3D point is the intersection of two rays from two known viewpoints. Everything in stereo vision serves one of two goals: knowing the rays precisely (calibration and rectification) or finding which pixels belong together (correspondence).

## Binocular geometry and triangulation

```widget
diagram:m20-stereo-geometry
```

Consider the ideal **rectified** configuration: two identical pinhole cameras, image planes coplanar, optical axes parallel, separated horizontally by the **baseline** $B$. A point $P = (X, Y, Z)$ in the left camera's frame projects to

$$
u_L = f_x \frac{X}{Z} + c_x, \qquad u_R = f_x \frac{X - B}{Z} + c_x
$$

on the same image row $v$. The **disparity** is the horizontal shift:

$$
d = u_L - u_R = \frac{f_x B}{Z}
$$

and therefore the triangulation law is

$$
Z = \frac{f_x \, B}{d}
$$

with $f_x$ in **pixels**, $B$ in metres or millimetres (this sets the unit of $Z$), and $d$ in pixels.

> [!MISCONCEPTION] "Use the lens focal length in mm"
> The formula needs the focal length **in pixels**: $f_{px} = f_{mm} / p$, where $p$ is the pixel pitch. Equivalently, $f_{px} = (W/2)/\tan(\text{HFOV}/2)$. A 4 mm lens on 3.45 µm pixels gives $f_{px} = 4/0.00345 \approx 1159$ px. If you bin 2×2, $f_{px}$ halves, and so does every disparity.

Key consequences of $Z = f B / d$:

- **Disparity is inversely proportional to depth.** Near objects shift a lot; far objects hardly shift at all. Infinity has $d = 0$.
- **Longer baseline or longer focal length means more disparity per metre**, and therefore better depth resolution, but a larger minimum distance and more occlusion.
- **Disparity has a finite search range** $[d_{min}, d_{max}]$ set by the matcher, which bounds the working range: $Z_{min} = f B / d_{max}$.

### Engineering dossier: stereo triangulation

| Aspect | Detail |
|---|---|
| What is it? | Computing 3D coordinates from the pixel shift of a point seen by two calibrated cameras |
| Why is it needed? | Passive, full-field 3D measurement with standard cameras, robust outdoors (with texture) |
| Physical / mathematical principle | Pinhole projection, similar triangles, epipolar geometry; $Z = fB/d$ |
| Internal operation | Calibrate → rectify → match (cost, aggregation, winner-take-all, subpixel) → filter → triangulate → point cloud |
| Hardware involved | Two synchronised (ideally global-shutter) cameras on a rigid bar; optional pattern projector; FPGA/ASIC/GPU for matching |
| Algorithms / protocols | Zhang calibration, Brown–Conrady distortion, Bouguet/Hartley rectification, SAD/SSD/NCC/Census, SGM, LR check |
| Input representation | Two synchronised images + calibration (K, D, R, t) |
| Output representation | Disparity map (often 16-bit fixed point), depth map, XYZ point cloud |
| Interface to next component | Point cloud processing: plane fit, segmentation, registration, measurement |
| Key engineering parameters | Baseline, $f_{px}$, disparity range, subpixel accuracy, window size, resolution, fps |
| Selection & configuration | Choose $B$ and $f$ so the required ΔZ at max range is met and $Z_{min}$ is below the nearest object |
| Common misconceptions | "Depth error is constant" — it grows with $Z^2$ |
| Limitations | Texture dependence, occlusions, repetitive patterns, specular surfaces, calibration drift |
| Troubleshooting | Holes → texture/exposure/projector; waviness → calibration; offset → baseline/scale error |
| Industrial use | Bin picking, palletising, AMR obstacle detection, volume measurement, robot guidance |
