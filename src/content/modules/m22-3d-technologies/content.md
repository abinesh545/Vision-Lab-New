Laser triangulation ([Module 21](/learn/laser-triangulation)) is one tool among many. Industrial 3D sensing also uses passive and active stereo, structured-light projection, time-of-flight cameras, LiDAR, single-point laser displacement sensors (triangulation and confocal chromatic) and measurement light curtains. Each makes a different trade between **accuracy, speed, working distance, cost and robustness to surfaces and environment**.

This module explains how each principle works, where its errors come from, and where it fits. It ends with one large comparison table and a selection procedure.

```widget
diagram:m22-3d-principles
```

> [!ESTIMATE] How to read the numbers in this module
> Accuracy, range and cost figures are **typical ranges across product classes**, given for orientation only. They are not specifications of any particular device. Always design against the datasheet of the specific model, and validate on your own parts.

## Two physical families

Almost all optical 3D methods fall into two families:

* **Triangulation** (laser line, stereo, structured light, point triangulation sensors). Depth comes from the angle between two lines of sight separated by a baseline $B$. For a camera of focal length $f$ (in pixels) and disparity or displacement $d$:

$$
Z = \frac{f\,B}{d}
\qquad\Rightarrow\qquad
\delta Z \approx \frac{Z^2}{f\,B}\,\delta d
$$

  Depth error grows **with the square of distance**. A longer baseline or a longer focal length improves it, but at the cost of more occlusion and a smaller overlap.

* **Time of flight** (dToF, iToF, LiDAR). Depth comes from the travel time of light, $d = c\,t/2$. The error is set mainly by timing or phase noise, and is **roughly constant with distance** until the signal gets weak. There is no baseline, so there is very little occlusion.

> [!PRINCIPLE] The Z² law decides the working distance
> Halving the distance to a triangulation sensor improves its depth precision about 4×. That is why micro laser heads sit tens of millimetres from the part, while ToF sensors dominate at many metres.

A third group measures **without imaging**: confocal chromatic sensors (wavelength-coded focus) and light curtains (beam interruption). They give a few numbers (a distance, a height, a width) rather than a point cloud.

## Laser triangulation recap

| Aspect | Detail |
|---|---|
| What is it? | A laser line plus an angled camera. One profile per frame; motion builds the 3D surface. |
| Principle | Ray–plane intersection; δz ≈ δx/sin θ. |
| Strengths | Very high precision (µm class on micro heads); high profile rates (kHz); robust thanks to bright laser and narrow-band filter. |
| Weaknesses | Needs relative motion; occlusion; speckle; problems on shiny and translucent surfaces. |
| Typical use | Inline profile inspection on conveyors and robots. |

Details, timing and a 2500 mm/s robot calculation are in [Module 21](/learn/laser-triangulation).

## Passive stereo

### Engineering dossier: passive stereo

| Aspect | Detail |
|---|---|
| What is it? | Two (or more) calibrated cameras viewing the same scene. Depth comes from matching corresponding pixels and measuring disparity. |
| Why is it needed? | It gives a full depth image from one snapshot with no projector, using cheap cameras. It also works outdoors and at long range when there is texture. |
| Physical / mathematical principle | Epipolar geometry. After rectification, matches lie on the same row, and $Z = fB/d$. |
| Internal operation | Calibrate → rectify → cost computation (SAD, census, NCC) → aggregation (block matching, SGM) → disparity refinement (sub-pixel, left-right check) → reprojection to 3D. |
| Hardware involved | Two synchronised global-shutter cameras on a rigid bar; a GPU/FPGA/ASIC for matching (e.g. the RealSense D4 vision processor). |
| Algorithms / protocols | Semi-Global Matching (Hirschmüller 2008), census transform, block matching, learned stereo networks. |
| Input representation | A synchronised image pair. |
| Output representation | Disparity map → depth map → point cloud (organised, one point per pixel). |
| Interface to next component | Depth image over USB/GigE; SDK converts it to a point cloud. |
| Key engineering parameters | Baseline, focal length, resolution, disparity search range (sets minimum Z), sub-pixel precision (often 0.05–0.2 px; ESTIMATE). |
| Selection & configuration | Baseline ≈ Z/10 … Z/30 as a rule of thumb (ESTIMATE). Choose the disparity range for the closest Z. |
| Common misconceptions | "Stereo works on any surface." Passive stereo needs **texture**. Blank walls, uniform cardboard and glossy panels give holes or wrong matches. |
| Limitations | Textureless and repetitive surfaces; occlusion; Z² error growth; calibration drift. |
| Troubleshooting | Holes on plain surfaces → add texture (projector = active stereo). Wavy depth → poor rectification or rolling-shutter mismatch. |
| Industrial use | Bin picking (with projector), mobile robots, palletising, outdoor/agricultural vision. |

The full geometry, the disparity-to-depth derivation and the error calculator are covered in [Module 20](/learn/stereo-vision).

> [!EXAMPLE] Stereo depth error at two distances
> f = 640 px, B = 50 mm, sub-pixel matching δd = 0.1 px.
> At Z = 500 mm: δZ = 500² × 0.1 / (640 × 50) = 25,000 / 32,000 = **0.78 mm**.
> At Z = 2000 mm: δZ = 2000² × 0.1 / 32,000 = 400,000 / 32,000 = **12.5 mm**. That is 16× worse for 4× the distance.
