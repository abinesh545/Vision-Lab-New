## Cross-case lessons

| Lesson | Where it appeared |
|---|---|
| Sampling resolution (px, pitch) is not accuracy; budget all error sources | Cases 1, 5, 7 |
| Distance-based (encoder) triggering beats time-based when speed varies | Cases 2, 5, 7 |
| Compute bandwidth and burst load before choosing interfaces and topology | Cases 3, 4 |
| Counters (frame-ID gaps, incomplete frames, resends) turn "random" faults into diagnosable ones | Cases 4, 6 |
| Robust statistics (RANSAC, percentiles) beat max/min on real data | Cases 1, 7 |
| Prototype sensors validate algorithms, not production feasibility | Case 7 (D405) |
| Validation with reference artefacts under production conditions is part of the design | All |

## Summary

* **Precision inspection**: telecentric optics + backlight + sub-pixel line fits; an uncertainty budget (RSS of standard uncertainties, k = 2) compared with the tolerance (here U = 5.1 µm, 12.7 % of T); validated by type-1 study, GR&R and CMM correlation.
* **Conveyor measurement**: blur ≤ 0.5 px → t_exp ≤ 0.5·s/v (≈ 41 µs at 1 m/s and 0.082 mm/px); encoder-based trigger delays remove the ±30 mm position error that time delays would cause at ±10 % speed variation.
* **Bandwidth planning**: 5 MP Mono8 at 30 fps = 150.4 MB/s per camera, too much for GigE; four cameras = 4.81 Gbit/s.
* **Multi-camera**: 8 × 401 Mbit/s = 3.21 Gbit/s needs direct NIC ports or a 10G uplink; PTP + hardware triggers for synchronisation; 11.55 TB per 8 h shift uncompressed.
* **Robot scanner**: 2500 mm/s with ≥ 5 kHz for 0.5 mm pitch; 20 µs sync for 0.05 mm; choose head range for the application, not the best repeatability.
* **Troubleshooting**: work bottom-up through physical, link, transport, host and application layers, using counters, one change at a time.
* **Baggage dimensioning**: light curtains (robust silhouettes) vs overhead 3D (ToF/active stereo/laser profiler); RANSAC belt plane, voxel + statistical outlier filtering, height-above-plane clustering, minimum-area rectangle (rotating calipers) instead of AABB, P99 height instead of max, box vs integrated volume, encoder-keyed results. The RealSense D405 (7–50 cm ideal range, 18 mm baseline, no projector) is a research tool here, not the production sensor.

## Revision questions

1. Build the uncertainty budget for Case 1 and compute U/T. Which contributor would you attack first to reduce it?
2. Why does a 300 ms time-based trigger delay fail when belt speed varies ±10 %, and how many encoder counts replace it?
3. Calculate the data rate of four 5 MP Mono8 cameras at 30 fps and select an interface per camera.
4. Why does a simultaneous trigger of eight GigE cameras overload a 1 Gbit/s switch uplink even though each camera only uses 40 % of its link?
5. How much storage does an 8-hour shift of eight 5 MP cameras at 10 fps need, and what sustained write rate?
6. List the timing and calibration contributors that dominate a robot-mounted scan at 2500 mm/s.
7. Describe a systematic procedure to locate the cause of intermittent GigE frame loss.
8. Compare light curtains and an overhead 3D camera for baggage dimensioning.
9. Why is the RealSense D405 likely unsuitable for full-size luggage at typical mounting heights? What is it good for in this project?
10. Explain RANSAC plane fitting for the belt and why a 1° tilt matters.
11. Compute AABB vs minimum-area rectangle for an 800 × 500 mm bag rotated 30°.
12. Why use P95/P99 height instead of the maximum, and what bias does a percentile introduce?
