## Passive vs active stereo

| | Passive stereo | Active stereo |
|---|---|---|
| Illumination | Ambient or ordinary lighting | Adds a **projector**, typically a near-IR laser + diffractive optical element or a random-dot pattern |
| Texture source | The scene itself | The projected pattern (plus the scene) |
| Works on blank walls / white parts? | No; matching fails in uniform regions | Yes, the pattern supplies texture |
| Works outdoors? | Yes, often better (sunlight gives texture and SNR) | The projector is washed out by sunlight; reverts to passive behaviour |
| Calibration needed for the projector? | n/a | **No**: unlike structured light, the pattern need not be known or calibrated; it only adds texture |
| Multi-camera interference | None | Overlapping patterns generally *add* texture rather than conflict (in contrast to ToF) |

> [!NOTE] Active stereo vs structured light
> In **active stereo**, the projector is just a texture source; depth still comes from two-camera triangulation. In **structured light**, the projector is effectively the second "camera": a calibrated, coded pattern is decoded by one camera. The Keselman paper notes this unstructured-light idea dates back to 1984 stereo systems.

> [!VERIFIED] RealSense active vs passive
> Intel's D400 datasheet describes "an optional infrared projector" that "projects a non-visible static IR pattern to improve depth accuracy in scenes with low texture". Its depth-quality footnote states that the D405 is "a passive camera", with KPIs measured on a textured target under ~250 lux, while the other models are active and are measured on a texture-less white target with the laser on. Source: [D400 Series Datasheet 337029-017](https://www.realsenseai.com/wp-content/uploads/2023/10/Intel-RealSense-D400-Series-Datasheet-September-2023.pdf), §2.3 and Table 4-14 notes.

## Failure modes

| Failure | Why it happens | Symptom | Mitigation |
|---|---|---|---|
| **Textureless surfaces** | All candidate disparities have similar cost | Holes or noisy depth on white parts, walls, sheet metal | Active projector, matte spray (lab), larger windows/SGM, better lighting |
| **Repetitive patterns** | Several disparities give equally good matches (aliasing) | Wrong depth "layers" on grids, fences, textiles, keyboards | Uniqueness check, shorter search range, rotate the baseline relative to the pattern, add a projector |
| **Specular / shiny surfaces** | Reflections move with viewpoint; the two cameras see different highlights | Spikes, holes, phantom depths behind the surface | Polarisers, diffuse lighting, angle changes, cross-polarised projector |
| **Transparent objects** | Cameras see through or reflect | Depth of the background, or nothing | Fundamental stereo limitation; use other modalities |
| **Occlusion** | A region is visible in one camera only, near depth edges | Invalid band beside foreground objects (on the left of objects when the left camera is reference) | LR consistency check marks it invalid; this is inherent |
| **Too close (Z < Z_min)** | Disparity exceeds the search range | Missing or wrong depth at close range | Disparity shift, lower resolution, shorter baseline |
| **Too far** | Disparity becomes subpixel; ΔZ ∝ Z² explodes | Extremely noisy far depth | Longer baseline, longer focal length, higher resolution |
| **Calibration drift** | Thermal/mechanical change of baseline or relative rotation | Warped planes, scale errors, more holes | Rigid mount, warm-up, on-site recalibration (RealSense offers on-chip calibration) |
| **Motion / unsynchronised exposure** | The two images show the object at different times | Depth errors on moving parts | Hardware-synchronised global-shutter imagers |
| **Low light / short exposure** | Noise dominates texture | Subpixel RMS rises, fill rate falls | More light, longer exposure (if motion allows), the projector |

> [!MISCONCEPTION] "More filtering gives more accurate depth"
> Hole filling and spatial smoothing make depth maps *look* better but invent data. For measurement, prefer **invalid** over **interpolated** values, and quantify accuracy on the raw output. Intel's authors explicitly note that the R200 hardware "never imagined or interpolated" depth values; it only masks bad matches.
