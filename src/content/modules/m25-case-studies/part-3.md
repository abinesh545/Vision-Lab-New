## Case 4: Multi-camera acquisition system

### Requirements

* Eight GigE cameras (5 MP Mono8) around an assembly station, each at **10 fps**, all triggered together, images stored for 8-hour shifts for traceability.
* Images from all cameras of one event must be associated reliably, with sub-millisecond timestamp agreement.

### Design reasoning: topology

| Topology | Description | Pros | Cons |
|---|---|---|---|
| A: direct NIC ports | 2 × quad-port GigE NICs, one camera per port | No switch congestion; deterministic | Needs PCIe slots; cabling to the PC |
| B: switch + 10G uplink | 8 × 1G camera ports on a managed switch, 10GbE uplink to a 10G NIC | One cable to the PC; PoE switch can power cameras | Switch buffer bursts; needs a quality switch (and PTP support if used) |
| C: switch + 1G uplink | Same, 1G uplink | Cheap | **Fails**: 3.2 Gbit/s of payload into 1 Gbit/s |

### Calculations

> [!CALCULATED] Network load
> Per camera: 5,013,504 B × 10 fps = 50.1 MB/s = **401 Mbit/s** (40 % of a GigE link).
> Total: 8 × 50.135 MB/s = 401.1 MB/s = **3.21 Gbit/s** → needs topology A or B.
> **Burst**: with a simultaneous trigger, all eight cameras start sending at once at line rate. That is 8 Gbit/s arriving at the switch for about 5,013,504 × 8 / 1e9 ≈ **40 ms** per camera frame. A 10G uplink absorbs it. A 1G uplink would need ≈ 320 ms worth of buffering, far beyond switch buffers. Alternatives: stagger transmission (frame transmission delay / packet delay per camera).

> [!CALCULATED] Storage per shift
> 401,080,320 B/s × 3600 s × 8 h = 401,080,320 × 28,800 = **1.155 × 10¹³ B ≈ 11.55 TB** (≈ 10.5 TiB) per shift, uncompressed.
> Sustained write ≥ 401 MB/s plus headroom → NVMe SSDs or a RAID; a single HDD (~150–250 MB/s sequential; ESTIMATE) is not enough.
> Lossless compression (PNG/TIFF-LZW/JPEG-XL lossless) often gives about 1.5–3× on industrial images (ESTIMATE, content-dependent) → about 4–8 TB per shift.

```widget
calc:storage-capacity
```

### Synchronisation

* **Hardware trigger** to all cameras (one line, opto-isolated inputs) gives exposure synchronisation down to µs-class jitter (ESTIMATE; depends on trigger delay specifications).
* **PTP (IEEE 1588)**, supported by GigE Vision 2.0 and later cameras, synchronises the camera clocks. Timestamps are then comparable across cameras, and **scheduled action commands** can trigger all cameras at a defined future time over the network. The switch should support PTP (transparent/boundary clock) for best accuracy.
* Associate images by **trigger/event ID** (e.g. frame counter reset at start) *and* timestamp. Alarm on mismatches.

### Risks

* One camera losing frames breaks the "set" → design for incomplete sets (store with a flag).
* Disk fills up → ring-buffer storage with retention policy; alarm at 80 %.
* Writer stalls back up into acquisition → a separate bounded writer queue (see [Module 23](/learn/software-integration)).

### Validation

* Verify the timestamp spread per event (max − min) over 24 h.
* Pull a camera cable during operation: the system must flag incomplete sets and recover automatically.

## Case 5: Robot-mounted 3D scanner

### Requirements

* Laser profiler on a 6-axis robot scanning a 1.5 m weld seam at **2500 mm/s** (150 m/min); profile pitch along the seam ≤ 0.5 mm; seam position accuracy goal ±0.2 mm in the robot base frame.

### Design reasoning and calculations

All the physics is in [Module 21](/learn/laser-triangulation?s=required-calculation-robot-at-2500-mms). Summary of the numbers:

| Quantity | Calculation | Result |
|---|---|---|
| Required profile rate for 0.5 mm | 2500 / 0.5 | 5 kHz minimum |
| Chosen rate | 10 kHz (within SR7050/SR7060 verified 1250–10000 Hz) | pitch 0.25 mm |
| Scan time | 1500 mm / 2500 mm/s | 0.6 s |
| Profiles | 0.6 s × 10,000 | 6000 |
| Points | 6000 × 3200 | 19.2 M |
| Data rate (16-bit Z only; ESTIMATE format) | 3200 × 2 B × 10,000 | 64 MB/s |
| Smear at 20 µs exposure | 2500 × 20e-6 | 0.05 mm |
| Sync error budget for 0.05 mm | 0.05 / 2500 | 20 µs |

> [!WARNING] Head selection
> A 0.2 µm-repeatability micro head (SR7050, 8.8 mm range, ~28 mm wide) is the wrong tool for a weld seam with ±5 mm positional variation. Pick a head whose Z range and X width cover the seam variation plus robot path error. Repeatability will be coarser, which is fine against a ±0.2 mm goal.

### Risks

* Robot path deviation at 2500 mm/s (corners, acceleration) → scan straight sections at constant speed and ramp outside the measurement zone.
* Pose/profile latency → calibrate with bidirectional scans; use hardware trigger or timestamp latching.
* Hand-eye calibration error → sphere-artefact procedure with many orientations.
* Cable flex and connector wear on the robot dress pack.

### Validation

* Scan a calibrated artefact (spheres on a bar, known distances) at the production speed in both directions. Compare to a laser-tracker or CMM reference.
* Repeat at 50 % speed: if the errors shrink markedly, timing/dynamics dominate.
