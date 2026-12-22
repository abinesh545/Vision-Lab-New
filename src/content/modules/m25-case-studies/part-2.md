## Case 2: Conveyor-based object measurement

### Requirements

* Flat plastic parts, up to 150 mm long, on a belt at **1.0 m/s** (60 m/min), with a minimum gap of 100 mm between parts.
* Measure length and width to ±0.2 mm; random part position across the belt within ±20 mm.
* Belt speed varies ±10 % with load.

### Design reasoning

* **Snapshot per part** with a global-shutter area camera; FOV 200 mm (travel) × 160 mm (across).
* **Short exposure + strobed light** to freeze motion.
* **Triggering**: a photo-eye detects the leading edge 300 mm upstream; the camera fires after a fixed *distance*, counted by an encoder, not after a fixed time.

### Calculations

> [!CALCULATED] Resolution and motion blur
> 2448 px across 200 mm → s = 200 / 2448 = **0.0817 mm/px**. The tolerance ±0.2 mm is ±2.4 px, which is fine with sub-pixel edges.
> Blur limit 0.5 px → $t_{exp} \le 0.5 \times 0.0817\ \text{mm} / 1000\ \text{mm/s} = 40.8\ \mu\text{s}$.
> At 1.1 m/s (+10 %): 0.5 × 0.0817 / 1100 = 37.1 µs → choose **35 µs** with an overdriven strobe.

```widget
calc:motion-blur
```

> [!CALCULATED] Part rate and frame rate
> Part pitch ≥ 150 + 100 = 250 mm → at 1.1 m/s at most 1100 / 250 = **4.4 parts/s**. The camera needs ≥ 4.4 fps of triggered capture, which any industrial camera can do. Processing has about 227 ms per part.

> [!CALCULATED] Time delay vs encoder delay
> **Time delay**: 300 mm / 1000 mm/s = 300 ms. If the belt actually runs at 0.9 or 1.1 m/s, the part has travelled 270 or 330 mm when the camera fires. That is a **±30 mm** position error. The FOV margin along travel is (200 − 150)/2 = ±25 mm, so parts get cut off.
> **Encoder delay**: with 0.0244 mm/count, 300 / 0.024414 = **12,288 counts**. The part is always at the same position when the camera fires, whatever the speed, apart from belt slip and photo-eye jitter.
> Photo-eye response jitter of 100 µs (ESTIMATE) at 1.1 m/s adds 0.11 mm, which is negligible against the ±25 mm margin.

### Risks

* Parts slipping on the belt (acceleration, incline): the encoder measures the belt, not the part.
* Rolling-shutter cameras would skew the image (each row exposed at a different time). Use global shutter.
* Strobe overdrive limits (duty cycle and heating): check the illuminator datasheet.
* Parts touching (gap violated): the segmentation must detect and reject "merged" blobs.

### Validation

* Run reference parts at 0.9, 1.0 and 1.1 m/s and in several lateral positions. Verify that the length bias does not depend on speed (a dependency would indicate blur or timing errors).
* Gauge R&R with multiple passes of the same parts.

## Case 3: Industrial image bandwidth planning

### Requirements

* Four 5 MP cameras (2448 × 2048), 8-bit mono, **30 fps** each, continuous streaming to one PC.

### Calculations

> [!CALCULATED] Per-camera and total data rate
> Pixels/frame = 2448 × 2048 = **5,013,504**. Mono8 → 5,013,504 B/frame.
> Per camera: 5,013,504 × 30 = 150,405,120 B/s = **150.4 MB/s** = 1.203 Gbit/s.
> Four cameras: 601.6 MB/s = **4.81 Gbit/s** (payload only, before protocol overhead).

```widget
calc:camera-bandwidth
```

```widget
calc:multi-camera-bandwidth
```

| Interface (per camera) | Usable payload (ESTIMATE) | Max fps at 5 MP Mono8 | Verdict for 30 fps |
|---|---|---|---|
| GigE (1 Gbit/s) | ~115 MB/s | 115e6 / 5,013,504 ≈ 22.9 | **Not enough** |
| 2.5GigE | ~290 MB/s | ≈ 57 | OK |
| 5GigE | ~580 MB/s | ≈ 115 | OK |
| USB 3 (5 Gbit/s) | ~350–400 MB/s | ≈ 70–80 | OK, one camera per host controller recommended |
| 10GigE | ~1100 MB/s | ≈ 219 | OK, overkill |

> [!ESTIMATE] Usable payload figures
> Usable payloads depend on packet size (jumbo frames), protocol overhead, host controller and driver. They are planning numbers only. Measure the real throughput with the vendor's tools.

**Options for 30 fps:** (a) GigE + ROI or binning (e.g. 2448 × 1500 → 110 MB/s at 30 fps fits); (b) 2.5/5GigE or USB 3 per camera; (c) Mono12p would need 1.5 B/px → 225.6 MB/s per camera, so the bit depth matters too.

**Host side:** 601.6 MB/s into RAM, plus every copy in software (see [Module 23](/learn/software-integration)), plus processing. PCIe lanes: a quad-port 5GigE or USB 3 card needs a PCIe slot with enough lanes. Two independent controllers are better than one shared one.

### Risks

* Burst traffic: cameras triggered simultaneously all send at once, so switches need buffering or link capacity for the sum.
* CPU load per packet without a filter driver or jumbo frames.
* Thermal throttling of the PC under continuous load.

### Validation

* 24-hour soak test with frame-ID gap, incomplete-frame and resend counters logged per camera.
* Synthetic CPU load at the same time, to emulate peak processing.
