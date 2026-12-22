Laser line triangulation is the main way industrial systems measure 3D shape *on the move*: a weld seam on a robot, a tyre tread on a conveyor, glue beads, battery cells, PCB solder joints. A laser projects a thin line onto the part, a camera looks at the line from an angle, and the line's sideways displacement in the image is converted to height. Every camera frame gives one **profile**, a 1D cross-section of (x, z) points. Moving the part or the sensor, and stacking profiles, builds a **height map** or **point cloud**.

This module goes bottom-up. It starts with the optics and geometry, moves on to sub-pixel peak detection, then covers the timing that sets profile spacing (time vs encoder triggering) and the coordinate maths that turns robot-mounted profiles into one point cloud. It finishes with a fully worked robot case at 2500 mm/s. Throughout, keep one key distinction in mind: **sampling pitch is not accuracy**.

```widget
diagram:m21-triangulation-geometry
```

## Laser line projection

### Engineering dossier: laser line projection

| Aspect | Detail |
|---|---|
| What is it? | A laser diode whose beam is spread into a thin, flat fan (a "light sheet") by a cylindrical lens or Powell lens. Where the sheet meets the surface, it draws a bright line. |
| Why is it needed? | It gives one well-defined, very bright feature per image column, so the camera can find it unambiguously and with sub-pixel precision, even on surfaces with no texture. |
| Physical / mathematical principle | The light sheet is a plane in 3D. Each camera pixel defines a viewing ray. A ray meets a plane in exactly one point, so every detected line pixel maps to one 3D point. |
| Internal operation | Diode → collimator → line-generating optic (Powell lens for more uniform intensity along the line than a cylindrical lens) → optional window/filter. The camera has a narrow band-pass filter matched to the laser wavelength. |
| Hardware involved | Laser diode (often 405 nm blue or 450 nm blue for shiny metals and hot surfaces, 660 nm red as a common default), line optic, band-pass filter, area sensor (CMOS) with fast ROI readout, FPGA or SoC for peak detection. |
| Algorithms / protocols | Per-column peak detection (centre of gravity, Gaussian/parabolic fit), calibration lookup (pixel → mm), output over GigE / proprietary Ethernet protocols, sometimes GenICam/GigE Vision. |
| Input representation | The camera image of the laser line: an intensity cross-section across the line in every column. |
| Output representation | One profile = N points of (x, z) (often with intensity and validity flags) per trigger. |
| Interface to next component | Profiles are streamed to a PC or PLC. The host stacks them with the motion coordinate (encoder count or robot pose). |
| Key engineering parameters | Wavelength, laser class (eye safety), line width (thickness), line length / fan angle, intensity uniformity along the line, speckle contrast. |
| Selection & configuration | Blue (405/450 nm) often gives a thinner, less-speckled line on metals and penetrates less into organic material. Red is cheap and suits many plastics. Choose the laser class to fit the safety concept of the cell. |
| Common misconceptions | "A thinner line is always better." A line narrower than about 3–5 pixels on the sensor stops sub-pixel algorithms working well, because the peak is then only 1–2 pixels wide and the result gets "pixel locking". |
| Limitations | Speckle, subsurface scattering (plastics, skin, food), specular reflections and multiple reflections inside concave parts. |
| Troubleshooting | Noisy profile on shiny metal → try blue laser, reduce exposure, tilt sensor. Doubled peaks → secondary reflection, so use peak selection rules or change the angle. |
| Industrial use | Weld seam tracking, tyre and rubber profiles, glue/sealant bead inspection, battery tab height, wood and log scanning, road surface profiling. |

The "thickness" of the line matters in two places. Across the line (in the camera image) it sets how many pixels take part in the sub-pixel peak estimate. Along the motion direction it sets the physical footprint each profile averages over. That footprint is widened further by motion during the exposure ([Required calculation](/learn/laser-triangulation?s=required-calculation-robot-at-2500-mms)).

> [!WARNING] Laser safety
> Industrial profilers range from Class 2/2M up to 3R and above. A head with a higher class needs a safety concept (enclosures, interlocks, labelling, trained personnel) under IEC 60825-1. Treat laser class as a project-level requirement, not just a datasheet detail.

## Triangulation geometry

### Engineering dossier: triangulation geometry

| Aspect | Detail |
|---|---|
| What is it? | The fixed geometric arrangement of laser plane and camera: baseline, triangulation angle θ between the laser sheet and the camera's optical axis, and stand-off distance. |
| Why is it needed? | Height can only be measured because the camera sees the laser from a different direction. With θ = 0 no displacement would appear. |
| Physical / mathematical principle | A height change Δz moves the laser spot along the laser plane. Seen from the camera, the component perpendicular to the line of sight is Δz·sin θ. |
| Internal operation | The geometry is fixed mechanically in the sensor head and characterised by factory calibration (a pixel → (x, z) lookup table or polynomial). |
| Hardware involved | Rigid housing (thermal stability!), laser, lens, sensor (often Scheimpflug-tilted), calibration target. |
| Algorithms / protocols | Ray–plane intersection, lookup-table calibration, Scheimpflug imaging model. |
| Input representation | Sub-pixel row position of the laser line in each column. |
| Output representation | Metric (x, z) in the sensor coordinate frame. |
| Interface to next component | Profiles in sensor coordinates → stacking/transform stage. |
| Key engineering parameters | θ, stand-off (reference distance), measurement range (FS), field of view in X (near/ref/far), magnification. |
| Selection & configuration | Large θ (≈ 30–45°): fine z resolution, more occlusion. Small θ (≈ 10–20°): fewer shadows, coarser z. Reverse mounting (camera perpendicular, laser inclined) is another option. |
| Common misconceptions | "Z resolution equals pixel size." It depends on θ, magnification and the sub-pixel algorithm. |
| Limitations | Occlusion (laser shadow and camera shadow), non-linear z scale across the range, X width that changes with distance. |
| Troubleshooting | Missing data behind steps → occlusion. Rotate the part/sensor or use a dual-camera head (one each side of the laser). |
| Industrial use | Every laser profiler. The geometry choice defines the product family (micro heads for electronics up to metre-range heads for logs and logistics). |

### Height sensitivity

Take the common arrangement in which the laser sheet is perpendicular to the reference plane and the camera views at angle θ to the sheet. A height change Δz moves the illuminated point straight up along the sheet. The camera only sees the component of that motion perpendicular to its line of sight:

$$
\Delta x_{\text{obj}} = \Delta z \, \sin\theta
\qquad\Longrightarrow\qquad
\delta z \approx \frac{\delta x_{\text{obj}}}{\sin\theta} = \frac{p_{\text{pix}}}{M\,\sin\theta}\cdot s
$$

where $p_{\text{pix}}$ is the pixel pitch, $M$ is the optical magnification, and $s$ is the repeatable sub-pixel fraction (e.g. 1/8 px).

> [!MODEL] Simplified first-order model
> The equation ignores perspective (magnification changes across the range), Scheimpflug tilt and lens distortion. Real sensors replace it with a full calibration table. Use it for design reasoning, not for datasheet-level numbers.

> [!EXAMPLE] Z resolution versus triangulation angle
> Pixel 5 µm, magnification M = 0.25 → object-space pixel = 5 / 0.25 = 20 µm. Peak detection repeatable to 1/8 px → 20 / 8 = 2.5 µm across the line.
>
> | θ | sin θ | δz = 2.5 µm / sin θ |
> |---|---|---|
> | 15° | 0.2588 | 9.66 µm |
> | 30° | 0.5000 | 5.00 µm |
> | 45° | 0.7071 | 3.54 µm |
> | 60° | 0.8660 | 2.89 µm |
>
> Going from 30° to 60° only improves δz by a factor 1.73, yet the occluded region behind a step of height h grows from h·tan 30° = 0.58 h to h·tan 60° = 1.73 h. That is a factor of 3.

### Measurement range versus resolution

The sensor ROI has a limited number of rows $R$ in the direction in which the line moves. The z range is about

$$
Z_{\text{range}} \approx \frac{R \cdot p_{\text{pix}}}{M \sin\theta}
$$

so fine z resolution and large range pull against each other. With the numbers above, R = 512 rows and θ = 30° give 512 × 20 µm / 0.5 = 20.5 mm. Reading fewer rows (a smaller ROI) raises the profile rate but cuts the range. This is the main **speed ↔ range** trade-off of laser profilers.

### The Scheimpflug condition

The object being imaged is the **laser plane**, which is tilted relative to the camera. With an ordinary camera, where the sensor is parallel to the lens, only one depth would be sharp. The Scheimpflug principle says that if the sensor plane, the lens plane and the object plane (the laser sheet) meet in one common line, every point on the object plane is imaged in focus. For a thin lens, the tilt angles (measured from planes parallel to the lens plane) follow

$$
\tan\alpha' = M \tan\alpha
$$

where $\alpha$ is the object-plane tilt and $\alpha'$ the sensor tilt.

> [!PRINCIPLE] Why profilers use Scheimpflug
> It lets the lens run at a large aperture (more light, so shorter exposure and higher profile rate) while the whole measurement range stays sharp. Without it, you would have to stop down heavily for depth of field and lose light. The cost is a non-uniform magnification (keystone), which the factory calibration corrects.

### Occlusion and shadowing

There are two kinds of missing data:

* **Laser occlusion**: part of the surface is hidden from the laser (for a perpendicular laser, this happens in undercuts).
* **Camera occlusion (shadowing)**: the laser hits the surface but the camera cannot see that point because a step is in the way. With the camera at angle θ, a vertical step of height h hides a strip of width about h·tan θ behind it.

Ways to reduce it: a smaller θ, **dual-camera heads** (cameras on both sides of the laser sheet, merged in firmware), scanning in two directions, or mounting the sensor so the step faces the camera.

## Profile generation and peak detection

### Engineering dossier: X–Z profile generation

| Aspect | Detail |
|---|---|
| What is it? | Turning one camera frame of the laser line into one profile: for each sensor column, find the line's centre with sub-pixel precision, then map (column, row) to (x, z). |
| Why is it needed? | The raw image is about 10⁶ pixels, while a profile is about 10³ points. Doing the reduction in the head lets the profile rate reach kHz without streaming full frames. |
| Physical / mathematical principle | The line's intensity cross-section is roughly Gaussian. Its centre is the expected position of the distribution. |
| Internal operation | ROI readout → background/threshold → per-column peak search → sub-pixel refinement → validity checks (width, intensity) → calibration LUT → output. |
| Hardware involved | CMOS sensor with ROI/multi-slope modes, FPGA (parallel per-column processing), sometimes a DSP/ARM for filtering. |
| Algorithms / protocols | Centre of gravity (COG), Gaussian 3-point fit, parabolic fit, derivative zero-crossing (e.g. Blais–Rioux filter), peak selection (strongest / first / last / widest). |
| Input representation | Intensity I(c, r) in an ROI. |
| Output representation | Profile arrays x[i], z[i], intensity[i], valid[i]. |
| Interface to next component | Transport to the host, plus a timestamp or encoder value per profile. |
| Key engineering parameters | Exposure, threshold, peak-width limits, peak selection mode, ROI height, binning. |
| Selection & configuration | Set the exposure so the peak sits at about 50–80 % of full scale with no saturation. Saturated, flat-topped peaks wreck sub-pixel accuracy. |
| Common misconceptions | "More points per profile = more accurate." The X point count is set by sensor columns. Accuracy along x is still limited by optics, speckle and calibration. |
| Limitations | Speckle noise (coherent light), saturation, reflections creating false peaks, intensity-dependent bias at edges (colour/reflectance changes). |
| Troubleshooting | Stair-stepped z values → pixel locking: the line is too thin or saturated. Spikes at material boundaries → reflectance edges shift the COG, so filter or use a Gaussian fit. |
| Industrial use | All profilers. Some cameras ("3D cameras", "smart cameras with laser mode") expose these settings as GenICam features. |

### Sub-pixel peak estimators

For one column, let $I_r$ be the intensity at row $r$, $r_0$ the row with the maximum, and $T$ a background threshold.

**Centre of gravity (COG)** over a window $W$ around the peak:

$$
r_c = \frac{\sum_{r\in W} r\,(I_r - T)}{\sum_{r\in W} (I_r - T)}, \qquad I_r > T
$$

**Gaussian 3-point fit**. It is exact if the profile really is Gaussian, because the log of a Gaussian is a parabola:

$$
r_c = r_0 + \frac{\ln I_{r_0-1} - \ln I_{r_0+1}}{2\left(\ln I_{r_0-1} - 2\ln I_{r_0} + \ln I_{r_0+1}\right)}
$$

**Parabolic 3-point fit** is the same formula on $I$ instead of $\ln I$.

> [!EXAMPLE] Gaussian 3-point fit
> Intensities at rows 99, 100, 101: 60, 100, 80. The logarithms are ln 60 = 4.0943, ln 100 = 4.6052, ln 80 = 4.3820.
> Numerator: 4.0943 − 4.3820 = −0.2877. Denominator: 2 × (4.0943 − 9.2104 + 4.3820) = 2 × (−0.7341) = −1.4682.
> Offset = −0.2877 / −1.4682 = **+0.196 px** → r_c = 100.196.
> The parabolic fit gives (60 − 80) / (2 × (60 − 200 + 80)) = −20 / −120 = +0.167 px. The two estimators differ by 0.03 px here. That difference is a systematic bias, and it only shows up if you validate against a reference.

> [!MISCONCEPTION] "1/64 pixel sub-pixel resolution means 1/64 pixel accuracy"
> Datasheets sometimes quote the arithmetic resolution of the fixed-point peak output (e.g. 1/16 or 1/64 px). The **repeatable** precision is limited by speckle, photon noise and surface texture. In practice it is often a few tenths to a few hundredths of a pixel, and the **accuracy** is further limited by calibration.

### Peak selection

When more than one peak appears in a column (reflections, transparent layers), the firmware must choose one: *strongest*, *first/last along the row axis* (nearest/farthest), or *widest*. On glossy concave parts the reflected line is often brighter than the true line, so "strongest" fails. In that case "first" (closest to the sensor) is usually right, though not always. Check it against a reference part.

```widget
sim:laser-profile
```

## Profile sampling frequency and profile pitch

### Engineering dossier: profile rate and pitch

| Aspect | Detail |
|---|---|
| What is it? | Profile rate $f$ (profiles per second, Hz) is how often a profile is acquired. Profile pitch $\Delta y$ is the distance the part moves between profiles. |
| Why is it needed? | It sets the spatial sampling in the motion direction: how small a feature you can detect and how many points describe a surface. |
| Physical / mathematical principle | $\Delta y = v / f$ for constant speed. |
| Internal operation | Each trigger (internal timer or encoder pulse) starts an exposure. Readout + processing must finish before the next trigger. |
| Hardware involved | Sensor readout speed (ROI rows), FPGA throughput, Ethernet bandwidth, encoder input. |
| Algorithms / protocols | Trigger divider, overrun detection, timestamping. |
| Input representation | Speed v (mm/s) or encoder counts. |
| Output representation | Number of profiles per mm, data rate in MB/s. |
| Interface to next component | Determines the point-cloud grid in y. |
| Key engineering parameters | Max profile rate (which depends on ROI height and exposure), exposure time, ROI, transmission format. |
| Selection & configuration | Choose the pitch from the smallest feature (at least 2–3 samples across it, more for metrology), then compute $f = v/\Delta y$ and check it is achievable at the needed ROI. |
| Common misconceptions | "Max profile rate in the datasheet is always reachable." It usually assumes a reduced ROI/range and short exposure. |
| Limitations | Exposure must fit inside the period: $t_{exp} < 1/f$ (minus readout overhead). |
| Troubleshooting | Missing profiles / "trigger overrun" errors → profile rate exceeds what the ROI/exposure allows. |
| Industrial use | Every scan application. Pitch is part of the specification ("0.1 mm in travel direction"). |

$$
\Delta y = \frac{v}{f}
\qquad\qquad
f_{\text{required}} = \frac{v}{\Delta y_{\text{target}}}
$$

```widget
calc:laser-profile-pitch
```

```widget
calc:profile-sampling-frequency
```

### Data rate

> [!ESTIMATE] Profile data rate (format-dependent)
> A 3200-point profile with 16-bit Z only (X implied by column index) is 3200 × 2 B = 6.4 kB. At 10 kHz that is 64 MB/s ≈ 512 Mbit/s, which fits Gigabit Ethernet. Adding a 16-bit intensity per point doubles it to 128 MB/s ≈ 1.02 Gbit/s, which **exceeds** the roughly 940 Mbit/s usable payload of GigE. Actual on-wire formats are vendor-specific, so check the manual.

### 3D display pitch versus measurement pitch

Point-cloud viewers and some sensor tools show a "display pitch" or a resampled grid (e.g. a height image of 0.1 mm × 0.1 mm cells). This is a **presentation / resampling** choice:

* **Measurement pitch** = how far apart the physical samples really are (x spacing from the sensor, y spacing from $v/f$).
* **Display pitch / grid pitch** = the spacing of the points drawn or the cells of the resampled height map. A finer display grid than the measurement pitch only **interpolates**. It adds no information.
* A coarser display grid **decimates** or averages, which is useful for rendering millions of points smoothly.

> [!MISCONCEPTION] "The viewer shows 0.05 mm point spacing, so we resolve 0.05 mm features"
> If the sensor sampled at 0.25 mm in y, a 0.05 mm display grid is interpolated. Check the acquisition settings (profile rate, speed, X spacing), not the viewer.

## Encoder versus time triggering

### Engineering dossier: triggering

| Aspect | Detail |
|---|---|
| What is it? | **Time triggering**: profiles at a fixed internal frequency. **Encoder triggering**: one profile every *N* encoder counts, i.e. every fixed distance. |
| Why is it needed? | Real conveyors and robots never move at exactly constant speed (start/stop, load changes, belt slip). |
| Physical / mathematical principle | Time: $\Delta y(t) = v(t)/f$, so the pitch varies with speed. Encoder: $\Delta y = N \cdot d_{\text{count}}$, which is constant whatever the speed. |
| Internal operation | Quadrature A/B signals → counter in the sensor/controller (×1, ×2 or ×4 decoding) → divider → trigger. Direction handling ignores or subtracts reverse motion. |
| Hardware involved | Rotary encoder on a conveyor roller or measuring wheel (TTL/RS-422/HTL), cabling, sensor encoder input, sometimes an encoder splitter for multiple sensors. |
| Algorithms / protocols | Quadrature decoding, divider, backlash/jitter filtering, "travel-only-forward" logic. |
| Input representation | Encoder counts. |
| Output representation | Equally spaced profiles in y. Each profile carries an encoder stamp. |
| Interface to next component | y coordinate = encoder value × mm/count, used directly to stack profiles. |
| Key engineering parameters | Pulses per revolution (PPR), decoding factor, roller circumference, divider, maximum input frequency of the encoder input. |
| Selection & configuration | mm/count = circumference / (PPR × decode factor). Divider = round(target pitch / mm per count). Check: max encoder frequency = v / (mm/count) < input limit. |
| Common misconceptions | "The encoder makes the result accurate." It makes the *pitch* constant. It does not fix belt slip between roller and part, roller-diameter error or vibration. |
| Limitations | Pitch quantised to multiples of encoder counts. If the speed rises too far, the resulting profile rate can exceed the sensor's maximum, giving dropped profiles. |
| Troubleshooting | Stretched/compressed images → time triggering with a varying speed, or wrong mm/count. Gaps → encoder frequency above sensor limit, or direction signal inverted. |
| Industrial use | Conveyors, web inspection, log scanning, linear axes. For robots, position-based triggering from the robot controller is the analogue. |

> [!EXAMPLE] Choosing the encoder divider
> Encoder: 2048 PPR, ×4 quadrature decoding → 8192 counts/rev. Roller circumference 200 mm.
> mm/count = 200 / 8192 = **0.024414 mm**.
> Target pitch 0.5 mm → divider = 0.5 / 0.024414 = 20.48 → choose **20** → actual pitch = 20 × 0.024414 = **0.4883 mm**.
> At 2500 mm/s the profile rate becomes 2500 / 0.4883 = **5120 Hz**. The encoder count frequency is 2500 / 0.024414 = **102,400 counts/s** (≈ 25.6 kHz on each A/B channel), well inside typical encoder input limits (check the sensor manual).

> [!TIP] Speed headroom
> With encoder triggering, the profile rate follows the speed. Size the system for the **maximum** speed (including overshoot). At 3000 mm/s the example above would need 6144 Hz.

## Conveyor speed, robot speed and successive profile integration

Stacking successive profiles builds a **height map** $z(x, y)$ (a regular grid when the pitch is constant) or an unordered **point cloud** $\{(x, y, z)\}$:

* **Linear motion (conveyor, linear axis)**: $y_k = y_0 + k\,\Delta y$ (encoder) or $y_k = \int v\,dt$ (time). The sensor x and z are used directly.
* **Robot motion**: each profile has its own 6-DoF sensor pose, so every profile is transformed separately (next section).

Conveyor speeds are usually quoted in m/min, robot speeds in mm/s:

| Value | mm/s | m/s | m/min |
|---|---|---|---|
| Slow conveyor | 333 | 0.333 | 20 |
| Typical conveyor | 1000 | 1.0 | 60 |
| Fast robot TCP | 2500 | 2.5 | 150 |

Conversion: m/min = mm/s × 60 / 1000. So 2500 mm/s × 60 / 1000 = 150 m/min.

> [!WARNING] Skew from sensor mounting
> If the laser line is not exactly perpendicular to the motion, each profile is a slanted cut. Stacking it as if it were perpendicular introduces shear. Calibrate the sensor-to-motion yaw with a reference edge, or measure it once and correct it in software.

## Robot-mounted scanners

```widget
diagram:m21-robot-scan-frames
```

### Engineering dossier: robot-mounted scanning

| Aspect | Detail |
|---|---|
| What is it? | A profiler mounted on the robot flange, swept over a stationary part (or a part held by the robot passed under a fixed sensor). |
| Why is it needed? | It covers large or complex parts (car bodies, castings, weld seams) from many angles, with no dedicated linear axes. |
| Physical / mathematical principle | $p_B = T_{BT}(t_k)\, T_{TS}\, p_S$: every point is mapped via the robot pose at the profile time and the fixed hand-eye transform. |
| Internal operation | Robot moves along a path. The sensor profiles at a fixed rate or on robot-generated position triggers. The robot pose stream and the profile stream are time-aligned and fused. |
| Hardware involved | Robot controller (pose output, digital trigger out), sensor (trigger in, timestamp), shared time base (PTP/IEEE 1588, hardware sync line) or latched encoder of the robot axes. |
| Algorithms / protocols | Pose interpolation (linear for position, SLERP for orientation), hand-eye calibration (AX = XB), latency calibration. |
| Input representation | Profiles with timestamps; robot poses with timestamps. |
| Output representation | Point cloud in the robot base or workpiece frame. |
| Interface to next component | Point cloud → measurement / path correction (e.g. weld seam offsets back to the robot). |
| Key engineering parameters | TCP speed, profile rate, pose update rate, latency and jitter, hand-eye accuracy, robot absolute accuracy. |
| Selection & configuration | Prefer hardware-latched poses or position-based triggers over software timestamps. Calibrate the constant latency. Scan at moderate speed where the robot path accuracy is good. |
| Common misconceptions | "The robot repeatability (±0.02 mm class) is the accuracy of the scan." Absolute accuracy and dynamic path deviation are usually far larger. |
| Limitations | Timing error × speed becomes position error. Robot arm deflection at high speed/acceleration. Cable management. |
| Troubleshooting | Doubled edges when scanning forwards vs backwards → uncompensated latency (the error changes sign with direction). Wavy flat surfaces → robot path ripple or pose interpolation errors. |
| Industrial use | Weld seam finding and inspection, gap & flush on car bodies, large casting inspection, bin picking with 3D. |

### Pose stamping and latency

Each profile has an exposure **mid-point** time $t_k$. The robot controller reports flange poses at its own interpolation cycle (often a few milliseconds; check the controller manual). The fusion stage must:

1. Express both streams on **one clock**: a hardware trigger from robot to sensor, PTP, or an offset estimated during calibration.
2. **Interpolate** the robot pose at $t_k$: linear for translation, SLERP (spherical linear interpolation) for rotation quaternions.
3. Compensate the **constant latency** (communication + processing delays). The **jitter** (variation) cannot be compensated and adds directly to error.

$$
e_{\text{position}} = v \cdot \Delta t_{\text{sync}}
$$

> [!CALCULATED] Timing error at 2500 mm/s
> 1 ms unknown offset → 2.5 mm error. 100 µs → 0.25 mm. 10 µs → 0.025 mm. To keep timing-induced error below 0.05 mm at 2500 mm/s, the effective synchronisation error must be below 0.05 / 2500 = **20 µs**.

> [!TIP] Bidirectional latency test
> Scan a sharp edge in both directions at the same speed. A constant latency shifts the edge by +v·Δt in one direction and −v·Δt in the other. Half the measured difference divided by v gives Δt.

## Coordinate transformations

### Homogeneous transforms

A rigid transform from frame A to frame B is a 4 × 4 matrix:

$$
T_{BA} = \begin{bmatrix} R_{BA} & t_{BA} \\ 0\;0\;0 & 1 \end{bmatrix},
\qquad
p_B = T_{BA}\, p_A,\quad p = \begin{bmatrix} x & y & z & 1 \end{bmatrix}^\top
$$

$R$ is a 3 × 3 rotation (orthonormal, det = +1) and $t$ a translation. Transforms **chain by multiplication**, $T_{CA} = T_{CB} T_{BA}$, and invert cheaply: $T^{-1} = \begin{bmatrix} R^\top & -R^\top t \\ 0 & 1\end{bmatrix}$.

For a robot-mounted profiler:

$$
p_{\text{base}} = T_{\text{base}\leftarrow\text{tool}}(t_k)\; T_{\text{tool}\leftarrow\text{sensor}}\; \begin{bmatrix} x_k & 0 & z_k & 1 \end{bmatrix}^\top
$$

The profile lies in the sensor's laser plane, chosen as $y_S = 0$.

> [!EXAMPLE] Transforming one point
> Sensor point $p_S = (12.0,\,0,\,150.0)$ mm. Hand-eye: sensor frame = tool frame shifted by $(0, 0, 100)$ mm with no rotation. Robot pose: tool at $(800, 200, 600)$ mm, rotated 180° about x (so the tool z axis points down): $R = \mathrm{diag}(1, -1, -1)$.
> Step 1, tool frame: $(12, 0, 150 + 100) = (12, 0, 250)$.
> Step 2, base frame: $R\,(12, 0, 250) + t = (12, 0, -250) + (800, 200, 600) = $ **(812, 200, 350) mm**. The point is 250 mm below the flange, as expected for a downward-looking sensor.

### Hand-eye calibration

The fixed transform $X = T_{\text{tool}\leftarrow\text{sensor}}$ is unknown after mounting. Move the robot between poses $i, j$ and observe a fixed calibration artefact (sphere, plane set, special target). Then

$$
A\,X = X\,B, \qquad A = T_{BT,i}^{-1} T_{BT,j},\quad B = T_{SO,i}\, T_{SO,j}^{-1}
$$

Classic closed-form solutions: Tsai & Lenz (1989), Park & Martin (1994). For line scanners the artefact is often a **sphere**: each scan gives the sphere centre in sensor coordinates, and X is optimised so that all centres coincide in the base frame. Use many poses with large rotation differences about different axes. Rotation-poor datasets make the translation part of X ill-conditioned.

## Point cloud construction

Steps from raw profiles to a usable cloud:

1. **Validity filtering**: discard points flagged invalid (no peak, saturation, out of range).
2. **Transform** each profile with its own pose (robot) or y offset (conveyor).
3. **Merge** multiple scans (multiple sensors or passes) in a common frame. Overlaps reveal calibration errors.
4. **Resample** to a height map (regular grid) if 2.5D processing is wanted, or keep the cloud for full 3D.
5. **Filter**: outlier removal (statistical / radius), smoothing along x and y separately (different pitches!).
6. **Measure**: fit planes, edges, cylinders. Compute gap/flush, volume, bead width/height.

> [!CALCULATED] Point counts
> 3200 points/profile × 10,000 profiles/s = **32 million points/s**. A 1 m scan at 2500 mm/s takes 0.4 s → 4000 profiles → 12.8 million points. At 3 × 4 B (float xyz) that is about 154 MB per scan before filtering. Plan memory and processing accordingly.

## Case study: SinceVision 3D line laser profilers

SinceVision (Shenzhen) makes 3D laser profilers, including the **SR7000** series (sensor head with separate controller) and the **SRI7000** "highly integrated" series. The figures below come from the manufacturer's product pages (retrieved 2026-12). Always confirm against the current datasheet before design work.

> [!VERIFIED] SinceVision SR7050 (manufacturer product page)
> Reference distance 50 mm; Z measurement range (FS) 8.8 mm; X width 27.5 / 28.5 / 29 mm (near / reference / far); **Z repeatability 0.2 µm**; X repeatability 2.5 µm; X point spacing 10 µm; Z linearity ±0.025 % F.S.; **3200 points per profile**; **scanning speed 1250–10000 Hz**; 405 nm laser, Class 2M; 100BASE-TX/1000BASE-T Ethernet; 750 g.
> Source: https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sr-series/sr7000/sr7050

> [!VERIFIED] SinceVision SR7060 (manufacturer product page)
> Reference distance 60 mm; Z range 18 mm; X width 40 / 44 / 47.5 mm; Z repeatability 0.3 µm; X repeatability 4 µm; X point spacing 15 µm; Z linearity ±0.025 % F.S.; 3200 points per profile; 1250–10000 Hz; 405 nm, Class 2M.
> Source: https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sr-series/sr7000/sr7060

> [!VERIFIED] SinceVision SR71600 (manufacturer product page)
> Reference distance 1600 mm; Z range 1500 mm; X width 1000 / 1600 / 1600 mm; Z repeatability 100 µm; X point spacing 500 µm; 3200 points per profile; 100–2200 Hz; 450 nm, Class 3R. The page gives Z linearity both as ±0.05 % F.S. (header) and ±0.005 % F.S. (table), so confirm with the vendor.
> Source: https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sr-series/sr7000/sr71600

The SRI7000 series overview page lists most models with scanning speeds up to 20,000 Hz (e.g. "1,500Hz to 20,000Hz" for SRI7400) and Z repeatability from 0.3 µm (SRI7060) to 100 µm (SRI71600). Source: https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sri-series/sri7000

### What the numbers tell an engineer

* **Range vs repeatability scale together.** SR7050: 0.2 µm over 8.8 mm FS (ratio about 1 : 44,000). SR71600: 100 µm over 1500 mm (about 1 : 15,000). Triangulation is a *relative* precision technology. Picking a head with a much larger range than needed costs resolution.
* **X point spacing ≈ X width / points.** SR7050: 28.5 mm / 3200 = 8.9 µm, consistent with the quoted 10 µm (the width varies across the range). SR71600: 1600 mm / 3200 = 0.5 mm, exactly the quoted 500 µm.
* **"Repeatability" is a best-case figure.** Vendors typically measure it on a stable, cooperative target, averaging many profiles. It is *not* the accuracy of a measurement on your moving, shiny, robot-held part.
* **Profile-rate ranges** (e.g. 1250–10000 Hz) mean the top rate requires a reduced ROI / range. Read the conditions in the manual.

> [!ESTIMATE] Not verified here
> Exact ROI-vs-rate tables, on-wire data formats, trigger/encoder input electrical limits and SDK details were not verified for this module. Obtain them from SinceVision's manuals before committing to a design.

## Required calculation: robot at 2500 mm/s

A profiler on a robot sweeps a part at a TCP speed of **2500 mm/s**.

> [!ASSUMPTION] Inputs
> v = 2500 mm/s along the scan direction, constant during the measurement section (acceleration ramps excluded). Laser line perpendicular to motion. Sensor with 3200 points per profile.

### Unit check

$$
2500\ \tfrac{\text{mm}}{\text{s}} = 2.5\ \tfrac{\text{m}}{\text{s}} = 2.5 \times 60 = 150\ \tfrac{\text{m}}{\text{min}}
$$

### Profile pitch for given profile rates

$\Delta y = v/f$:

| Profile rate f | Calculation | Pitch Δy |
|---|---|---|
| 1 kHz | 2500 / 1000 | **2.5 mm** |
| 2 kHz | 2500 / 2000 | 1.25 mm |
| 5 kHz | 2500 / 5000 | **0.5 mm** |
| 10 kHz | 2500 / 10,000 | **0.25 mm** |
| 20 kHz | 2500 / 20,000 | 0.125 mm |
| 25 kHz | 2500 / 25,000 | **0.1 mm** |

### Required profile rate for target pitches

$f = v/\Delta y$:

| Target pitch | Calculation | Required rate |
|---|---|---|
| 1.0 mm | 2500 / 1.0 | **2.5 kHz** |
| 0.5 mm | 2500 / 0.5 | **5 kHz** |
| 0.25 mm | 2500 / 0.25 | 10 kHz |
| 0.1 mm | 2500 / 0.1 | **25 kHz** |

> [!CALCULATED] Feasibility against the verified SinceVision figures
> SR7050/SR7060 top out at 10 kHz → best pitch at 2500 mm/s = **0.25 mm**. The SRI7000 overview lists up to 20 kHz → 0.125 mm. A 0.1 mm pitch at 2500 mm/s (25 kHz) is **beyond** these listed maxima. Options: slow the robot to 2500 × (10/25) = 1000 mm/s for 0.1 mm at 10 kHz, or accept 0.25 mm, or use two passes interleaved (hard to synchronise).

### Exposure-time motion smear

During the exposure the laser line sweeps a strip of width $s = v \cdot t_{exp}$:

| Exposure | Smear $v\,t_{exp}$ |
|---|---|
| 200 µs | 2500 × 200 × 10⁻⁶ = 0.50 mm |
| 100 µs | 0.25 mm |
| 50 µs | 0.125 mm |
| 20 µs | 0.05 mm |
| 10 µs | 0.025 mm |

Each profile therefore **averages** the surface over the smear plus the laser line width. At 10 kHz the period is 100 µs, so an exposure of 100 µs would smear across the entire pitch (0.25 mm) and the profiles would touch. For sharp edges along y, use the shortest exposure that still gives enough signal. That is where blue lasers and Scheimpflug optics (full aperture) help.

```widget
calc:motion-blur
```

### Sampling pitch is not measurement accuracy

> [!MISCONCEPTION] "0.25 mm pitch means ±0.25 mm accuracy" (or "0.2 µm repeatability means 0.2 µm accuracy")
> **Pitch** is *where* samples are taken. **Accuracy** is *how close* each measured point is to the truth. They are different quantities.

For the robot scan, a realistic error budget (illustrative magnitudes) is dominated by everything *other* than the sensor's repeatability:

| Contributor | Typical magnitude | Comment |
|---|---|---|
| Sensor Z repeatability | 0.2–100 µm (verified, model-dependent) | Best-case, static target |
| Sensor linearity | ±0.025 % F.S. → ±2.2 µm on SR7050 (8.8 mm × 0.00025) | Systematic, calibratable |
| Surface effects (gloss, colour, scatter) | 10s of µm (ESTIMATE) | Often the largest sensor-side term |
| Timing sync | v·Δt: 0.25 mm per 100 µs (CALCULATED) | Dominant at high speed |
| Robot path accuracy at speed | 0.1 – > 1 mm (ESTIMATE) | Absolute accuracy ≫ repeatability |
| Hand-eye calibration | 0.05–0.5 mm (ESTIMATE) | Depends on procedure |
| Thermal drift of robot/sensor | 10s of µm – 0.1 mm (ESTIMATE) | Warm-up matters |

> [!ESTIMATE] Robot accuracy figures
> The robot-related numbers above are representative ranges for medium industrial robots, not specifications. Obtain path-accuracy data for your robot and speed, or measure it with a laser tracker.

The lesson: at 2500 mm/s on a robot, a 0.2 µm-repeatability head will typically deliver results limited to **tenths of a millimetre** by timing and robot motion. For metrology-grade results, slow down, measure on a precise linear axis, use features *relative to each other within one profile* (which cancels robot errors), or reference the part with fiducials in the same scan.

## Troubleshooting

| Symptom | Likely cause | Check / fix |
|---|---|---|
| Height map stretched/compressed in y | Time triggering with varying speed, or wrong mm/count | Switch to encoder triggering; re-measure roller circumference |
| Periodic gaps in y | Trigger overrun (encoder faster than max rate) | Reduce ROI, exposure or speed; increase divider |
| Staircase artefacts in z | Pixel locking (line too thin/saturated) | Lower exposure, defocus slightly, use Gaussian fit |
| Spikes on shiny parts | Secondary reflections | Peak selection mode, blue laser, change angle |
| Missing data behind steps | Camera occlusion | Dual-head sensor, reorient scan, smaller θ |
| Edges doubled between forward/backward scans | Latency between pose and profile | Calibrate and compensate latency |
| Flat plate appears tilted/curved | Sensor mounting yaw/roll, robot path error | Calibrate mounting; scan on linear axis to separate causes |
| Results drift over first hour | Thermal warm-up | Warm-up period, temperature compensation, reference artefact |

## Industrial use

* **Weld seam tracking / inspection**: robot-mounted profilers find the joint ahead of the torch and measure bead geometry afterwards.
* **Battery manufacturing**: tab height, electrode coating thickness, cell flatness with µm-class heads.
* **Electronics**: solder paste height, connector pin coplanarity (often with micro heads like the SR7050 class).
* **Automotive**: gap & flush on bodies-in-white, sealant bead volume.
* **Tyres and rubber**: tread depth, sidewall lettering, runout.
* **Logistics and wood**: large-range heads (metre class) for log scanning and parcel dimensioning (see the baggage case in [Module 25](/learn/case-studies)).

## Summary

* A laser sheet plus an angled camera turns height into an image displacement of about Δz·sin θ. A larger θ improves z resolution but increases occlusion. The Scheimpflug tilt keeps the whole laser plane in focus.
* Each frame becomes one profile via per-column sub-pixel peak detection (COG, Gaussian or parabolic fit). Sub-pixel *repeatability* is limited by speckle, saturation and surface effects.
* Profile pitch Δy = v / f. At 2500 mm/s (150 m/min): 1 kHz → 2.5 mm, 5 kHz → 0.5 mm, 10 kHz → 0.25 mm, 25 kHz → 0.1 mm.
* Encoder triggering gives constant pitch under speed variation. Time triggering gives constant rate.
* Motion smear = v·t_exp. Exposure must also fit inside the profile period.
* Robot scanning uses p_base = T_base←tool(t_k)·T_tool←sensor·p_sensor. Timing error times speed is position error (20 µs → 0.05 mm at 2500 mm/s).
* The SinceVision SR7050 (verified): 3200 points/profile, 0.2 µm Z repeatability, 8.8 mm range, up to 10 kHz. These are best-case sensor figures, not system accuracy.
* Sampling pitch ≠ accuracy. At high robot speed, synchronisation, robot path accuracy and calibration dominate.

## Revision questions

1. Derive the first-order relation between height change and image displacement in a laser triangulation sensor. How does z resolution change from θ = 15° to θ = 45°?
2. What is the Scheimpflug condition, and why do laser profilers use it instead of stopping down the lens?
3. Compare centre-of-gravity and Gaussian 3-point fit for laser peak detection. What is pixel locking?
4. A robot scans at 2500 mm/s. Compute the profile pitch at 1, 5, 10 and 25 kHz, and the rate needed for 0.1 mm, 0.5 mm and 1 mm pitch.
5. Why does encoder triggering keep the pitch constant when the conveyor speed varies? What does it *not* correct?
6. Calculate the encoder divider for a 0.5 mm pitch with a 2048 PPR encoder (×4 decoding) on a 200 mm circumference roller.
7. Explain the difference between measurement pitch and 3D display pitch.
8. Write the transform chain that maps a profile point to the robot base frame. What does hand-eye calibration determine?
9. How large is the position error caused by a 100 µs synchronisation error at 2500 mm/s? How can a constant latency be measured?
10. Why is a sensor's 0.2 µm Z repeatability not the accuracy of a robot-based scan?
