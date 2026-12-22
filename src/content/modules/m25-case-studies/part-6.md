### RealSense D405 as a research setup

The Intel RealSense D405 is attractive for a lab prototype: cheap, USB-powered, well-supported SDK (librealsense) with Python/C# wrappers. Its published specifications decide where it can and cannot be used.

> [!VERIFIED] RealSense D405 (manufacturer product page and D400 Series datasheet)
> Product page: ideal range **7 cm to 50 cm**; depth accuracy **±2 % at 50 cm**; depth FOV 87° × 58°; depth resolution up to 1280 × 720; up to 90 fps; global shutter; USB. Source: https://www.realsenseai.com/products/stereo-depth-camera-d405/
> D400 Series datasheet (July 2023), D401 module used in the D405: **baseline 18 mm**; depth FOV (HD) **H 84° / V 58° / D 92°**; **IR projector: none (N/A)**. Source: https://www.realsenseai.com/wp-content/uploads/2023/07/Intel-RealSense-D400-Series-Datasheet-July-2023.pdf
> The two sources quote different horizontal FOVs (87° vs 84°). The calculation below uses the more conservative datasheet value of 84°.

> [!CALCULATED] Mounting geometry for a 1000 mm belt
> To see the full belt width at the belt plane with an 84° horizontal FOV:
> $H = 0.5\ \text{m} / \tan(42°) = 0.5 / 0.9004 = $ **0.555 m**. The belt is then already beyond the 50 cm ideal range.
> Along travel at the belt: 2 × 0.555 × tan 29° = 2 × 0.555 × 0.5543 = **0.615 m**, shorter than a 0.9 m bag, so frames must be stitched via the encoder.
> But a **600 mm tall bag** would stick up past the camera. To see the *whole top* of a 700 mm-wide, 600 mm-tall bag, the top must be at least $d = 0.7 / (2 \times 0.9004) = 0.389$ m from the camera, so the camera height is ≥ 0.6 + 0.389 ≈ **0.99 m** above the belt.

> [!ESTIMATE] Accuracy at that height
> Stereo depth error grows roughly with Z². Extrapolating ±2 % at 0.5 m (= ±10 mm) to the belt at 0.99 m gives about 10 × (0.99 / 0.5)² ≈ **±39 mm**. This is an extrapolation outside the manufacturer's ideal range, for orientation only. Measure it if needed. Even inside the ideal range, ±10 mm at 0.5 m already consumes the whole ±10 mm budget.

**Why the D405 is likely unsuitable for full-size luggage at typical mounting heights:**

1. **Range**: the 7–50 cm ideal range is designed for close-range work (small objects, robot grippers). Luggage needs about 1 m or more of stand-off.
2. **Accuracy**: the short 18 mm baseline gives fine precision only up close. At 1 m the expected error far exceeds ±10 mm.
3. **No projector**: passive stereo needs texture. Uniform black or single-colour bags, which are very common, produce holes and wrong matches unless external pattern lighting is added.
4. **Coverage**: tall bags enter the near zone, where the FOV is small and the 7 cm minimum distance can be violated.

**Where the D405 *is* valuable (research / prototyping, not the final solution):**

* A **scaled bench setup**: small boxes and cabin-size bags on a short belt or turntable at 30–50 cm, to develop and test the *software pipeline* (plane calibration, filtering, segmentation, OBB, percentiles, volume) with real depth data.
* Studying failure modes (dark materials, straps, flying pixels) and building the validation procedure.
* Comparing algorithms quickly in Python before porting them to the production sensor's SDK.

> [!MISCONCEPTION] "It works on my desk, so it will work on the belt"
> A pipeline tuned on a D405 at 40 cm proves the algorithms, not the sensor choice. For production, re-select the sensor class (wide-range laser profiler, industrial ToF or active stereo designed for 1–2.5 m) and re-validate the accuracy at the real mounting height.
