## Case study: Intel RealSense D405

The D405 is a short-range stereo camera aimed at close-up robotics, inspection and pick-and-place tasks.

> [!VERIFIED] D405 specifications (Intel D400 datasheet 337029-017 and RealSense product page)
> | Parameter | Value | Source |
> |---|---|---|
> | Depth module / processor | D401 module + Vision Processor D4 Board V4 | Datasheet Table 2-1, 3-49 |
> | Baseline | **18 mm** | Datasheet Table 3-49 |
> | Stereo imagers | OmniVision OV9782, 1280 × 800, **global shutter**, f/2.0, focal length 1.93 mm, IR-cut filter, distortion ≤ 1.5 % | Datasheet Table 3-15 |
> | Depth FOV (HD 16:9) | H 84° / V 58° / D 92° (specified at 20 cm, ±3° tolerance) | Datasheet Table 3-49 |
> | Depth resolution / frame rate | Up to 1280 × 720; up to 90 fps | Datasheet D405 feature list, Table 4-4 |
> | IR projector | **None**; "a passive camera" | Datasheet Table 3-49, Table 4-14 note 4 |
> | Colour | No dedicated RGB sensor; colour comes from the **left imager** via a colour ISP, up to 1280 × 720 | Datasheet Table 3-20, feature list |
> | Range | "7 cm to 1 m (varies with lighting conditions)"; product page: ideal range 7 cm to 50 cm | Datasheet feature list; product page |
> | Min-Z | 100 mm at 1280 × 720; 70 mm at 848 × 480; down to 40 mm at 424 × 240 | Datasheet Table 4-11 |
> | Depth quality (≤ 0.5 m, 80 % ROI, HD) | Z-accuracy ±2 %; fill rate 99.5 %; RMS (spatial noise) and temporal-noise limits given as % of distance (as extracted: ≤ 1 % and ≤ 0.5 %) | Datasheet Table 4-14 |
> | Host interface | USB 3.1 Gen 1 (UVC); datasheet lists a USB 3 Micro-B receptacle | Datasheet §3.7.6, Table 4-4 |
>
> Sources: [D400 Series Datasheet (PDF)](https://www.realsenseai.com/wp-content/uploads/2023/10/Intel-RealSense-D400-Series-Datasheet-September-2023.pdf), [RealSense D405 product page](https://www.realsenseai.com/products/stereo-depth-camera-d405/). The RMS and temporal noise values were extracted from the PDF table text, where some comparison symbols were lost. Confirm them in the current datasheet revision.

> [!WARNING] Product page vs datasheet
> Secondary listings quote a depth FOV of 87° × 58°, a USB-C connector and "±2 % at 50 cm". The datasheet gives 84° × 58° for the depth FOV (the imager FOV is 90° × 64°) and documents a Micro-B receptacle. When numbers conflict, design against the **current datasheet revision** and verify on the actual unit.

### Focal length in pixels

> [!ASSUMPTION] Pinhole focal length at each resolution
> Use the imager's horizontal FOV of 90° (Table 3-15) and treat 1280 × 720 as a crop of the 1280 × 800 array with the same horizontal scale: $f_{px} = 640 / \tan 45° = 640$ px. Cross-check: 1.93 mm / 3 µm pixel pitch ≈ 643 px; the 3 µm pitch is an assumption, as the OV9782 pitch is not given in the Intel datasheet. At 848 × 480 (a scaled mode), $f_{px} \approx 640 \times 848/1280 = 424$ px. Real calibrated intrinsics are stored in each camera and can be read through the SDK; use those for real work.

### Consistency check: Min-Z from the disparity range

> [!CALCULATED] Min-Z
> With Intel's 126-disparity search range: $Z_{min} = f B / 126$.
> 1280 wide: $640 \times 18 / 126 = 91.4$ mm (datasheet: 100 mm).
> 848 wide: $424 \times 18 / 126 = 60.6$ mm (datasheet: 70 mm).
> The simple model reproduces the datasheet within ~10–15 %, and the datasheet values carry engineering margin.

### Worked example: expected depth RMS error at 7, 20 and 50 cm

> [!ASSUMPTION] Inputs
> Subpixel RMS $\Delta d = 0.08$ px (Intel's tuning-guide reference value for good texture; **not** a D405 specification). $B = 18$ mm. $f_{px}$ as above. At 7 cm the 1280-wide mode is below Min-Z, so use 848 × 480 ($f = 424$ px). At 20 cm and 50 cm, use 1280 × 720 ($f = 640$ px).

> [!CALCULATED] ΔZ = Z² · Δd / (f · B)
> **Z = 70 mm (848 × 480):** $fB = 424 \times 18 = 7632$. $\Delta Z = 70^2 \times 0.08/7632 = 392/7632 = 0.051$ mm (0.073 % of Z). Disparity $d = 7632/70 = 109$ px, inside the 126 px range.
>
> **Z = 200 mm (1280 × 720):** $fB = 640 \times 18 = 11{,}520$. $\Delta Z = 200^2 \times 0.08/11{,}520 = 3200/11{,}520 = 0.28$ mm (0.14 %). $d = 57.6$ px.
>
> **Z = 500 mm (1280 × 720):** $\Delta Z = 500^2 \times 0.08/11{,}520 = 20{,}000/11{,}520 = 1.74$ mm (0.35 %). $d = 23.0$ px.

> [!ESTIMATE] Interpreting these numbers
> These are **ideal-model noise floors** for a well-textured, well-lit, perfectly calibrated scene. Real D405 results depend on texture (it has no projector), lighting, exposure, calibration health and the preset. Intel's guaranteed specification is the Table 4-14 envelope (±2 % absolute Z-accuracy at ≤ 0.5 m), which allows up to ±10 mm absolute error at 50 cm. Do **not** claim sub-millimetre accuracy from the noise-floor calculation; accuracy (bias) and precision (RMS noise) are different quantities.

### Why such a short baseline?

An 18 mm baseline gives small disparities and therefore a short **minimum** distance (7 cm). The quadratic error law then limits the useful **maximum** range to under a metre. Compare the D435's 50 mm baseline. Its datasheet Min-Z is 280 mm at 1280 × 720 and 195 mm at 848 × 480 (Table 4-11), and it has better accuracy at 1–3 m. Baseline selection is the first design decision in any stereo system.
