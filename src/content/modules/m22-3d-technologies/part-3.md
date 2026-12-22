## Time-of-Flight cameras

### Engineering dossier: Time-of-Flight

| Aspect | Detail |
|---|---|
| What is it? | An active illuminator (VCSEL/LED, usually 850 or 940 nm) plus a special sensor that measures, per pixel, how long the light took to return. |
| Why is it needed? | Single-shot depth at metres of range, with no baseline (so little occlusion), compact, and accuracy almost independent of distance. |
| Physical / mathematical principle | **Direct (dToF)**: measure the round-trip time, $d = c\,t/2$. **Indirect (iToF, continuous wave)**: modulate the light at $f_{mod}$ and measure the phase shift $\varphi$, so $d = \frac{c\,\varphi}{4\pi f_{mod}}$. |
| Internal operation | dToF: SPAD pixels + time-to-digital converters (TDC) build a photon-arrival histogram over many pulses; its peak gives $t$. iToF: demodulation pixels with 2–4 taps integrate charge in time windows locked to the modulation; ratios of tap charges give $\varphi$. |
| Hardware involved | VCSEL array + driver (ns pulses or tens–hundreds of MHz modulation), SPAD or lock-in (CAPD) sensor, band-pass filter, depth processing ASIC. |
| Algorithms / protocols | Histogram peak finding, 4-phase demodulation, multi-frequency phase unwrapping, multipath and flying-pixel filters, temperature compensation. |
| Input representation | Raw tap images (iToF) or histograms (dToF). |
| Output representation | Depth image + amplitude/confidence image; point cloud. |
| Interface to next component | GigE / USB 3 depth camera with an SDK, often GenICam (e.g. GenICam 3D data formats). |
| Key engineering parameters | Modulation frequency (precision vs unambiguous range), illumination power (eye safety), integration time, frame rate, resolution (often VGA-class or lower; ESTIMATE). |
| Selection & configuration | Higher $f_{mod}$ → better precision, shorter unambiguous range → use dual frequencies. Short integration for motion, long for dark surfaces. |
| Common misconceptions | "ToF is immune to surface effects." Dark surfaces return little light (noise ↑), shiny surfaces may return nothing or create **multipath**. |
| Limitations | Multipath (corners, bins), flying pixels at edges, sunlight saturation, interference between cameras, modest lateral resolution, temperature drift. |
| Troubleshooting | Rounded/bulged inner corners → multipath. Halo of points between foreground and background → flying pixels, so apply an edge/confidence filter. Depth "wraps" to near values for far objects → phase ambiguity. |
| Industrial use | Logistics (pallet and parcel volume, depalletising), people counting, mobile robots, coarse bin picking, level measurement. |

### Direct ToF

$$
d = \frac{c\,t}{2}, \qquad \delta d = \frac{c\,\delta t}{2}
$$

> [!CALCULATED] Timing resolution needed
> 1 ns of timing error → 3×10⁸ × 10⁻⁹ / 2 = **0.15 m**. 10 ps → **1.5 mm**. Direct ToF therefore needs picosecond-class timing statistics, achieved by histogramming thousands of photon arrivals per measurement.

### Indirect (continuous-wave) ToF

With 4 samples $Q_0, Q_{90}, Q_{180}, Q_{270}$ of the correlation between the returned light and the reference (one common convention):

$$
\varphi = \operatorname{atan2}\left(Q_{90} - Q_{270},\; Q_{0} - Q_{180}\right),\qquad
d = \frac{c}{4\pi f_{mod}}\,\varphi,\qquad
d_{\max} = \frac{c}{2 f_{mod}}
$$

| $f_{mod}$ | Unambiguous range $c/(2f)$ | Depth per degree of phase |
|---|---|---|
| 20 MHz | 7.5 m | 20.8 mm |
| 50 MHz | 3.0 m | 8.3 mm |
| 100 MHz | 1.5 m | 4.2 mm |

Example arithmetic for 100 MHz: $c/(4\pi f) = 3\times10^8/(4\pi\times10^8) = 0.2387$ m/rad, and 1° = 0.017453 rad → **4.17 mm per degree**.

### Phase unwrapping

An object at 2.0 m seen with 100 MHz modulation (1.5 m unambiguous range) is reported at 2.0 − 1.5 = **0.5 m**. Cameras therefore combine two frequencies. The combined unambiguous range is $c / (2\,\gcd(f_1, f_2))$. For 80 MHz and 100 MHz, gcd = 20 MHz, giving 7.5 m. The high frequency still sets the precision.

> [!WARNING] Multipath
> In a corner, light can reach a pixel's surface point by two routes: directly, and via a bounce off the neighbouring wall. The pixel measures a mixture of both delays. The result is a depth that is too long, which rounds inner corners and bends the floor near walls. Multipath depends on the scene, so it cannot be removed by calibration alone.

> [!MISCONCEPTION] Flying pixels are noise
> A pixel that straddles a foreground edge and the background receives light from both. Its phase is a mixture, so it is placed *between* the two surfaces. These points are systematic, not random. Remove them with edge-aware filters (depth discontinuity, low amplitude, normal angle) before measuring object dimensions, or boxes will appear larger than they are.

## LiDAR

LiDAR (light detection and ranging) is ToF applied to scanning or wide-area ranging, usually with longer range (metres to hundreds of metres) than ToF cameras.

| Variant | How it scans | Characteristics |
|---|---|---|
| Rotating mechanical | A stack of laser/detector channels spins 360° | Full surround view, many vertical channels; moving parts; classic automotive/robotics sensor |
| 2D safety/measurement scanner | One beam, rotating mirror, one plane | Proven industrial sensor (AGV safety, contour measurement); one profile per rotation |
| MEMS mirror | A small oscillating mirror steers the beam | Compact, solid-state-ish; limited FOV; resonance/temperature sensitive |
| Flash | Illuminates the whole FOV at once; SPAD array receives | No moving parts; range limited by eye-safe flash energy |
| Optical phased array / FMCW | Beam steering by phase; frequency-modulated ranging | FMCW also gives per-point velocity (Doppler); emerging in industry |

> [!ESTIMATE] LiDAR accuracy
> Industrial/automotive LiDAR range accuracy is typically in the **centimetre class** (often ±1–3 cm). Angular resolution of 0.1–0.4° sets the point spacing: at 10 m, 0.1° → 10 000 × tan 0.1° ≈ 17 mm between points. Fine for large-volume dimensioning and navigation, not for millimetre metrology.
