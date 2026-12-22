## Big comparison table

> [!ESTIMATE] Typical ranges, not specifications
> Values span product classes from compact to high-end. A specific product can fall outside these ranges. Cost bands are rough sensor-only list prices (USD) for orientation: **low** under about 1k, **medium** about 1–5k, **high** about 5–20k, **very high** above 20k.

### Table A: performance

| Technology | Working principle | Typical accuracy | Lateral resolution | Working distance | Measurement range (depth) | Speed |
|---|---|---|---|---|---|---|
| Laser line triangulation | Laser sheet + angled camera, per-column peak | 1 µm – 0.5 mm (scales with range) | 3,000–4,000 points/profile class | 20 mm – 2 m | 5 mm – 1.5 m | 1–20+ kHz profiles (needs motion) |
| Passive stereo | Disparity between two cameras | 0.1–2 % of Z | Up to camera resolution (texture-limited) | 0.1 m – 20 m+ | Large (Z²-limited) | 10–90 fps (single shot) |
| Active stereo | Stereo + IR dot projector | 0.1–2 % of Z | VGA–HD depth | 0.2 – 5 m | Large (Z²-limited) | 30–90 fps (single shot) |
| Structured light (fringe) | Calibrated projector + camera, Gray code + phase | 10 µm – 0.5 mm | Camera-resolution, dense | 0.1 – 2 m | Tens of mm – ~1 m | 2–20 point clouds/s (multi-shot) |
| Direct ToF (SPAD) | Pulse round-trip time | ±5 mm – few cm | Low (often < VGA) | 0.1 m – tens of m | Large | 10–60 fps |
| Indirect ToF (CW) | Phase of modulated light | ±5–20 mm (+ multipath) | QVGA–VGA (some 1 MP) | 0.2 – 10 m | Up to c/2f per frequency (unwrapped) | 15–60 fps |
| LiDAR (scanning/flash) | ToF with scanned or flash beam | ±1–3 cm | Angular, 0.1–0.4° | 0.5 – 200 m | Large | 10–20 Hz frames / 2D scanners 25–100 Hz |
| Point laser triangulation | Spot + line sensor | 0.5 µm – 50 µm | One point | 10 mm – 1 m | 1 mm – 500 mm | 1–100 kHz |
| Confocal chromatic | Wavelength-coded focus | nm – few µm | One point (or line versions) | 5 – 100 mm | 0.1 – 30 mm | 1–70 kHz |
| Measurement light curtain | Beam interruption | ± one beam pitch (2.5–50 mm) | Beam pitch | Bar separation 0.5 – 10 m | Curtain length (0.1 – 3 m) | ms-class scan per curtain |

### Table B: practicalities

| Technology | Cost | Dark surfaces | Shiny / specular | Transparent | Sunlight | Vibration / dust | Point cloud | Industrial use cases |
|---|---|---|---|---|---|---|---|---|
| Laser line triangulation | Medium–very high | OK with exposure/laser power | Difficult (reflections) | Poor (subsurface, refraction) | Good (narrow filter) for short ranges | Sensitive to scan-path vibration; window contamination | Yes, via motion | Weld, tyres, battery, electronics, sealant |
| Passive stereo | Low–medium | Poor (no texture/signal) | Poor (view-dependent highlights) | Poor | Good (needs light) | Calibration drift with shocks | Yes (holes on plain areas) | Outdoor robots, agriculture, large scenes |
| Active stereo | Low | Moderate | Moderate–poor | Poor | Projector washed out; still works on textured surfaces | Robust | Yes | Bin picking, depalletising, logistics |
| Structured light | Medium–very high | Moderate (long exposure) | Difficult (blue light, HDR, multi-view help) | Poor (needs spray) | Poor (fringe contrast lost) | Needs stillness during sequence | Yes, dense and accurate | Inspection, high-end bin picking, metrology |
| Direct ToF | Low–medium | Moderate (low return) | Dropouts / multipath | Poor | Moderate (SPAD saturation, filtering) | Robust (no baseline) | Yes, low resolution | Volume, people counting, robots |
| Indirect ToF | Low–medium | Noisy | Multipath, dropouts | Poor | Moderate–poor | Robust | Yes | Pallet/parcel volume, AGVs, level |
| LiDAR | Medium–high | Range reduced | Specular dropouts | Poor | Good (designed for outdoors) | Mechanical units vibration-sensitive | Yes, sparse | Navigation, large volume, safety (2D) |
| Point laser triangulation | Low–medium | OK | Needs mounting care | Poor | Moderate | Robust | No (one point) | Thickness, runout, height |
| Confocal chromatic | Medium–high | OK | **Excellent** | **Excellent** (layer thickness) | Good | Small range: vibration matters | No (point/line) | Glass, wafers, films, precision steps |
| Measurement light curtain | Low–medium | **Insensitive** | **Insensitive** | Clear film may not block | Good (modulated IR) | Robust; dirt causes ghost beams | No (silhouette) | Parcel/baggage size, overheight, logs |

> [!PRINCIPLE] No technology wins everywhere
> Each row is a different compromise between **light budget** (projected vs ambient), **geometry** (baseline or none) and **time** (single shot vs sequence vs motion). The application's surface, distance, speed and accuracy narrow the field to one or two candidates.
