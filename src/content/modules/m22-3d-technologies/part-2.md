## Active stereo

Active stereo is stereo plus a **projector that adds texture**, typically a laser diode with a diffractive optical element (DOE) that projects a pseudo-random infrared dot pattern. The cameras still match left against right. The projector is *not* calibrated against the cameras and only makes the matching unambiguous.

| Aspect | Detail |
|---|---|
| What is it? | Stereo pair + uncalibrated pattern projector (often 850 nm IR dots). |
| Why is it needed? | It fixes passive stereo's main weakness, untextured surfaces, while keeping single-shot capture. |
| Principle | Same as stereo: $Z = fB/d$. The pattern only supplies features to match. |
| Strengths | Single shot (moving objects OK), works in the dark, cheap, compact. Still works without the projector if the scene has texture. |
| Weaknesses | The projected pattern is weak against sunlight; Z² error; dot patterns blur at short range; multiple units can interfere a little (less than with ToF, because the extra pattern adds texture rather than corrupting a timing signal). |
| Typical use | Bin picking, depalletising, logistics, robot guidance at 0.3–3 m (ESTIMATE). |

> [!NOTE] RealSense D400 family
> The Intel RealSense D415/D435/D455 are active stereo cameras (IR projector + stereo pair). The **D405 has no projector**. It is a short-range passive stereo camera with an 18 mm baseline (D400 series datasheet). This matters for the baggage case study in [Module 25](/learn/case-studies).

## Structured light

### Engineering dossier: structured light (fringe projection)

| Aspect | Detail |
|---|---|
| What is it? | A *calibrated* projector (DLP/LCoS/MEMS laser) projects a sequence of coded patterns. A camera images them, and each camera pixel decodes *which projector column* illuminated it. Projector and camera then form a triangulation pair. |
| Why is it needed? | It gives dense, high-accuracy full-field 3D (often tens of µm over a field of tens of cm; ESTIMATE) without moving the part. |
| Physical / mathematical principle | Camera ray ∩ projector plane (column) → 3D point. Coding gives the correspondence. Phase shifting gives sub-pixel projector coordinates. |
| Internal operation | Project N patterns → capture N images (synchronised) → decode Gray code (coarse order) → compute wrapped phase → unwrap with Gray code → triangulate. |
| Hardware involved | DLP projector (fast, binary patterns at kHz rates), 1–2 cameras, trigger sync, GPU. |
| Algorithms / protocols | Binary/Gray code, N-step phase shifting, multi-frequency (heterodyne) unwrapping. |
| Input representation | A stack of N images. |
| Output representation | Organised point cloud / depth map; per-pixel quality (modulation $B$). |
| Interface to next component | Point cloud to matching/measurement software. |
| Key engineering parameters | Number of patterns (speed vs robustness), fringe period, projector resolution, exposure per pattern, triangulation angle. |
| Selection & configuration | Fewer patterns for moving scenes. More phase steps and frequencies for accuracy. Use blue projection for shiny metals. |
| Common misconceptions | "Structured light is a snapshot technique." Multi-pattern methods need the scene to **stay still** during the sequence (roughly 50–500 ms; ESTIMATE). |
| Limitations | Motion artefacts, inter-reflections on concave shiny parts, subsurface scattering, ambient light reducing fringe contrast. |
| Troubleshooting | Ripples with the fringe period → projector gamma non-linearity, so calibrate gamma or use more phase steps. Jumps by one fringe → unwrapping errors, so check Gray-code decoding thresholds. |
| Industrial use | Bin picking (high-end), dimensional inspection of castings and sheet metal, dental/medical scanning, reverse engineering. |

### Gray code

A binary code of $n$ patterns separates $2^n$ stripes. A **Gray code** changes only one bit between neighbouring stripes, so a decoding error at a stripe edge costs only one stripe, not half the field.

> [!EXAMPLE] How many Gray-code patterns?
> Projector width 1024 columns, fringe period 16 columns → 1024 / 16 = 64 periods. To label each period: $2^n \ge 64 \Rightarrow n = 6$ patterns. Adding 4 phase-shift images gives 10 images, plus typically one all-white and one all-black image for thresholding: **12 images**.

### N-step phase shifting

Project sinusoidal fringes shifted by $\delta_n = 2\pi n/N$:

$$
I_n(x,y) = A(x,y) + B(x,y)\cos\big(\varphi(x,y) - \delta_n\big), \quad n = 0,\dots,N-1
$$

$A$ is the ambient + mean intensity, $B$ the modulation, $\varphi$ the wanted phase. For $N \ge 3$:

$$
\varphi = \operatorname{atan2}\!\left(\sum_n I_n \sin\delta_n,\; \sum_n I_n \cos\delta_n\right),
\qquad
B = \frac{2}{N}\sqrt{\Big(\sum I_n \sin\delta_n\Big)^2 + \Big(\sum I_n\cos\delta_n\Big)^2}
$$

The phase is **wrapped** to $(-\pi, \pi]$. The Gray code gives the fringe order $k$, and the absolute phase is $\Phi = \varphi + 2\pi k$. The projector column is then $u_p = \Phi \cdot P / 2\pi$, with $P$ the fringe period in projector pixels.

> [!EXAMPLE] 4-step phase shift at one pixel
> δ = 0°, 90°, 180°, 270°; measured I = 150, 180, 110, 80.
> Σ I sin δ = 150·0 + 180·1 + 110·0 + 80·(−1) = 100.
> Σ I cos δ = 150·1 + 180·0 + 110·(−1) + 80·0 = 40.
> φ = atan2(100, 40) = **68.2°** (1.190 rad). B = (2/4)·√(100² + 40²) = 0.5 × 107.7 = **53.9** grey levels. A = mean = (150 + 180 + 110 + 80)/4 = 130.
> A low B relative to noise flags an unreliable pixel (dark surface, shadow, saturation).

> [!TIP] Why the modulation B is so useful
> $B$ is a free per-pixel quality map. Thresholding it removes shadows, dark regions and saturated areas before triangulation. This is the structured-light equivalent of a laser profiler's peak-intensity validity check.

Multi-frequency (temporal heterodyne) unwrapping replaces the Gray code by two or three sinusoids of slightly different periods. Their beat phase has one long period that resolves the order. It is more robust to blur than binary edges, but sensitive to phase noise.
