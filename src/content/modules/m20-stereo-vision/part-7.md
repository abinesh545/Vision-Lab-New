## Designing a stereo system

1. **Define requirements**: working range $[Z_{near}, Z_{far}]$, required ΔZ at $Z_{far}$, lateral resolution, field of view, cycle time.
2. **Choose $f_{px}$** from the sensor resolution and the FOV: $f_{px} = (W/2)/\tan(\text{HFOV}/2)$.
3. **Choose the baseline** from the accuracy at $Z_{far}$: $B \ge Z_{far}^2 \Delta d / (f \Delta Z_{req})$.
4. **Check Min-Z**: $Z_{min} = fB/d_{max} \le Z_{near}$. If not, use a disparity shift, a lower resolution or a smaller $B$, and iterate.
5. **Check overlap** and occlusion at $Z_{near}$, since a large $B$ loses overlap close in.
6. **Decide passive vs active** from the surface texture and ambient light.
7. **Plan calibration**: target, rig rigidity, thermal stabilisation, re-check intervals.

### Worked example: choose a baseline

> [!ASSUMPTION] Requirements
> Bin picking with $Z$ from 600 to 1200 mm; required $\Delta Z \le 1.0$ mm RMS at 1200 mm; sensor 1920 px wide with HFOV 60°; expected $\Delta d = 0.1$ px with a projector; $d_{max} = 256$ px.

> [!CALCULATED] Baseline and Min-Z
> $f = 960/\tan 30° = 960/0.5774 = 1662.8$ px.
> $B \ge 1200^2 \times 0.1 / (1662.8 \times 1.0) = 144{,}000/1662.8 = 86.6$ mm, so choose $B$ = 90 mm.
> $Z_{min} = 1662.8 \times 90 / 256 = 584.6$ mm, below the 600 mm requirement. The design closes.

## Troubleshooting stereo depth

| Symptom | Likely cause | Check / fix |
|---|---|---|
| Many holes everywhere | Low texture, under-exposure, projector off, calibration lost | View the IR/mono images; enable the projector; check exposure; run a calibration health check |
| Holes only close to the camera | Below Min-Z | Increase distance, disparity shift or lower resolution |
| Flat wall appears curved or tilted | Calibration (distortion, rectification) error | Recalibrate; check the horizontal-line test on rectified images |
| Correct shape, wrong scale | Baseline or focal error in the calibration | Measure a known-length artefact; recalibrate |
| Depth stripes at regular spacing | Repetitive texture aliasing | Uniqueness threshold; change viewing angle; projector |
| Depth "ripples" / bumps | Subpixel pixel-locking or matching noise | Temporal averaging; better interpolation; quantise in disparity space |
| Worse performance after warm-up | Thermal drift of the rig | Warm up before calibration; rigid metal mount; monitor temperature |
| Errors on moving parts | Unsynchronised or rolling-shutter exposure | Hardware sync, global shutter, shorter exposure |

## Summary

- A single camera measures rays; two calibrated cameras triangulate depth: $Z = f_{px} B / d$.
- Calibration provides $K$ (fx, fy, cx, cy), distortion (k1, k2, p1, p2, k3) and extrinsics (R, t). Rectification makes epipolar lines horizontal rows.
- Epipolar geometry (E, F) reduces matching to a 1D search.
- Matching costs: SAD/SSD (cheap), NCC (gain-invariant), Census (robust, hardware-friendly). SGM adds smoothness along multiple paths. Subpixel refinement and left-right checks are essential.
- Back-projection: $X = (u - c_x) Z / f_x$, $Y = (v - c_y) Z / f_y$; depth Z is perpendicular distance, not range.
- Depth uncertainty: $\Delta Z \approx Z^2 \Delta d / (f B)$. It is quadratic in distance, inverse in f·B and linear in subpixel error.
- $Z_{min} = fB/d_{max}$; the disparity range bounds the near limit.
- Active stereo adds a texture projector (no calibration needed); passive stereo relies on scene texture.
- Failure modes: textureless, repetitive, specular, transparent, occlusion, too near or too far, calibration drift, motion.
- The RealSense D405 (18 mm baseline, passive, global shutter, 1280 × 720 at up to 90 fps, Min-Z 70–100 mm depending on resolution) shows the short-baseline trade-off. The ideal-model noise is about 0.05 mm at 7 cm, 0.28 mm at 20 cm and 1.7 mm at 50 cm for an assumed 0.08 px subpixel RMS, inside Intel's ±2 % accuracy envelope.

## Revision questions

1. Why can a single calibrated camera not measure depth in general?
2. Derive $Z = fB/d$ for a rectified stereo pair.
3. Convert a 6 mm lens on 3.45 µm pixels into $f_{px}$, and explain why the formula needs pixels.
4. What do $k_1, k_2, k_3, p_1, p_2$ model?
5. Define the essential and fundamental matrices and the epipolar constraint.
6. What does rectification do, and how can you check its quality?
7. Compare SAD, NCC and Census matching costs.
8. What problem does semi-global matching solve compared with block matching?
9. Derive $\Delta Z \approx Z^2 \Delta d / (fB)$ and explain its three levers.
10. Compute X, Y, Z for a pixel given $f$, $c_x$, $c_y$, $B$ and $d$.
11. Why does the D405 have a much shorter minimum distance than the D435?
12. List five failure modes of stereo matching and one mitigation each.
13. Explain the difference between active stereo and structured light.
