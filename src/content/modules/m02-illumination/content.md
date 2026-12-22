In [Fundamentals of light](/learn/light-fundamentals) we established that the camera only counts photons and that contrast is produced by how light interacts with the surface. This chapter turns that physics into engineering practice: the standard industrial lighting geometries, how polarisers and filters shape light, how to choose a wavelength, how to strobe and synchronise lights with the camera, and finally a systematic selection matrix.

> [!PRINCIPLE] The lighting design question
> For every inspection, ask: **"From which directions must light arrive, at which wavelength and polarisation, so that the feature sends light into the lens and the background does not (or vice-versa)?"** Lighting is designed by tracing rays from the source, off the surface, into the lens aperture.

## The geometry of lighting

Three angles define every front-lighting setup:

* the **illumination angle** — the direction(s) from which light arrives, relative to the surface normal;
* the **viewing angle** — the camera's optical axis relative to the surface normal;
* the **solid angle** of the source — a point-like spot, a ring, or a full hemisphere (dome).

For a **specular** surface, the camera sees light only from source directions that are mirror images of the lens aperture about the local surface normal. For a **diffuse** surface, every lit point sends some light into the lens, with brightness proportional to $\cos\theta_i$ (incidence angle). The lighting families below are simply different choices of those angles.

| Family | Light direction relative to camera | Specular flat surface looks | Diffuse surface looks | Highlights |
|---|---|---|---|---|
| Bright field (direct, near axis) | Within the mirror cone of the lens | Bright | Bright | Absorbing/scattering features (dark) |
| Dark field (low angle) | Far outside the mirror cone | Dark | Moderately lit, grazing | Edges, scratches, embossing, dust (bright) |
| Backlight | From behind the part, into the lens | — | — | Silhouette, holes, transparent defects |
| Coaxial | Exactly along the optical axis | Very bright | Dim | Flatness defects on mirror-like parts |
| Dome (cloudy-day) | From nearly all directions | Uniform, no glints | Uniform | Colour/print on curved shiny parts |

## Bright-field and dark-field illumination

```widget
diagram:m02-brightfield-darkfield
```

### Engineering dossier: bright field and dark field

| Aspect | Detail |
|---|---|
| What is it? | Bright field: illumination placed so the specular reflection of a flat surface enters the lens. Dark field: illumination placed so the specular reflection misses the lens, and only scattered light is imaged. |
| Why is it needed? | They produce opposite contrast for surface irregularities and let you choose whether the background or the defect is bright. |
| Physical / mathematical principle | Law of reflection; a defect changes the local surface normal or adds scattering, redirecting light into or out of the lens aperture. |
| Internal operation | Ring/spot light near the lens axis (bright field) vs. low-angle ring or bar lights at 5–30° elevation from the surface (dark field). |
| Hardware involved | Ring lights (direct or low-angle), bar lights, spot lights, mounting brackets for angle adjustment. |
| Algorithms / protocols | Thresholding, blob analysis, edge detection; dark field images often need only a simple threshold. |
| Input representation | Illumination elevation angle, working distance of light, ring diameter. |
| Output representation | Grey-level image where either background (BF) or defects (DF) dominate. |
| Interface to next component | Lens aperture defines the acceptance cone that decides which reflections count as "bright". |
| Key engineering parameters | Elevation angle, light-to-part distance, ring diameter vs. FOV, uniformity over the FOV. |
| Selection & configuration | BF for print, labels, absorbing defects, diffuse parts. DF for scratches, embossed/engraved characters, surface contamination on polished or flat parts. |
| Common misconceptions | "Dark field means a dark image is bad" — in DF the dark background is the goal; only defects should light up. |
| Limitations | DF is weak on rough/diffuse surfaces (everything scatters) and only highlights features with slopes; BF shows glare on curved shiny parts. |
| Troubleshooting | DF background not dark → angle too steep or surface too rough; BF hot spots → use diffuser or move light off axis. |
| Industrial use | DF: glass/wafer scratches, DPM (dot-peen) codes, coin/embossing inspection. BF: label OCR, presence/absence, colour. |

### Why low angle produces dark field

Suppose the camera looks straight down with a lens whose entrance pupil subtends a half-angle $\alpha$ at the part. A flat specular surface reflects a ray arriving at incidence angle $\theta_i$ to $\theta_r = \theta_i$ on the other side of the normal. That reflection enters the lens only if $\theta_r \le \alpha$. A low-angle ring at 15° elevation gives $\theta_i = 75°$, far outside any practical $\alpha$ (a few degrees), so the flat surface reflects everything away — the background is dark. A scratch has walls tilted by tens of degrees; for light hitting a wall tilted by $\beta$, the reflected direction rotates by $2\beta$, and some scattered light from the rough scratch bottom travels upward into the lens. The scratch lights up.

> [!EXAMPLE] Elevation needed for dark field
> Camera looking down, lens entrance pupil 10 mm diameter at 100 mm from the part: $\alpha = \arctan(5/100) = 2.9°$. Any light with incidence angle above ~3° (+ the surface's own slope tolerance) produces dark field on a perfectly flat mirror. In practice choose 10–30° elevation (60–80° incidence) to tolerate part tilt of several degrees. Note: tilt of the part by $\gamma$ rotates the reflection by $2\gamma$.

## Backlighting

A backlight places a diffuse, uniform emitting surface **behind** the object, facing the camera. Opaque parts appear as black silhouettes on a bright background, giving the highest achievable contrast for outline measurement.

| Aspect | Detail |
|---|---|
| Best for | Outline gauging, hole presence and diameter, transparent part defects (bubbles, inclusions), liquid level in bottles |
| Diffuse backlight | Wide angular emission; tolerant, but light from large angles grazes edges of thick parts and creates a soft bright "halo", biasing edge position |
| Collimated / telecentric backlight | Parallel rays, ideally paired with a telecentric lens: sharp edges, no grazing reflections from cylinder walls; the reference setup for precision shaft and pin gauging |
| Wavelength | Shorter wavelength (blue/green) reduces diffraction blur at edges and often gives slightly better edge definition |
| Pitfalls | Dust on the backlight, non-uniformity (vignetting combined with light falloff), stray ambient light from the camera side |

> [!TIP] Edge bias with diffuse backlights
> For a cylindrical pin, light from a diffuse backlight reflects off the curved walls at grazing angles into the lens and makes the pin look **narrower** than it is. A collimated backlight with a telecentric lens removes most of this bias. Whatever you use, calibrate with a reference gauge of the same geometry and surface finish.

## Coaxial illumination

```widget
diagram:m02-coaxial
```

Coaxial (on-axis, "through-the-lens"-type) illumination uses a beam splitter to send light down the optical axis. A flat specular surface reflects it straight back through the splitter into the lens: bright. Anything that tilts the local surface normal — dents, scratches, etched marks, the edge of a pad — reflects light outside the lens aperture: dark.

### Engineering dossier: coaxial illumination

| Aspect | Detail |
|---|---|
| What is it? | Illumination introduced along the camera's optical axis by a partially reflecting beam splitter. |
| Why is it needed? | It is the only practical way to illuminate a flat mirror-like part from the camera's own direction, giving uniform bright field without a dark reflection of the lens. |
| Physical / mathematical principle | Specular reflection at normal incidence returns light along the incoming path. |
| Internal operation | Diffuse LED panel → 45° beam splitter (often 50 % R / 50 % T) → down to part → back up through splitter → lens. |
| Hardware involved | Coaxial light housing with integrated splitter; for telecentric lenses, in-lens coaxial illumination ports. |
| Algorithms / protocols | Threshold or edge-based measurement of dark features on bright background. |
| Input representation | LED panel radiance, splitter ratio. |
| Output representation | Bright flat areas, dark tilted features. |
| Interface to next component | The splitter sits in the imaging path, so it adds a glass plate (focus shift, possible astigmatism for thick plates at large aperture). |
| Key engineering parameters | Splitter ratio and quality, diffuser uniformity, clear aperture vs. FOV. |
| Selection & configuration | Flat reflective parts: wafers, polished metal, CDs, LCD glass, laser-etched codes on shiny metal. |
| Common misconceptions | "Coaxial is good for any shiny part" — on curved shiny parts only a small spot returns into the lens; use a dome. |
| Limitations | Light-inefficient (≤ 25 % with a 50/50 splitter), sensitive to part tilt, limited FOV (splitter size). |
| Troubleshooting | Ghost image or haze → back-reflection from splitter or dirty splitter; uneven brightness → part tilt or non-uniform diffuser. |
| Industrial use | Wafer and die inspection, flat-panel inspection, reading laser-marked DataMatrix on polished parts. |

> [!CALCULATED] Light throughput of a 50/50 coaxial light
> Down-path: 50 % of the source is reflected toward the part (the other 50 % is transmitted and lost). Return path: 50 % of the returning light is transmitted to the lens. Maximum throughput = 0.5 × 0.5 = **0.25** for a perfect mirror. A part with 60 % specular reflectance gives 0.15 of the source radiance at the lens.

## Dome, ring and bar lighting

### Dome (cloudy-day) illumination

A dome is a diffusely reflecting hemisphere lit from its rim, with a hole at the top for the camera. Every point of the part sees light arriving from almost every direction, so specular reflections of the source cover the whole surface uniformly — no glints regardless of local curvature. The one missing direction is the camera hole, which appears as a dark spot on mirror-like flat parts; **cloudy-day** illuminators fill it by adding a coaxial component.

* Best for: curved shiny parts (foil packs, cans, ball bearings, blister packs), reading print on crinkled or embossed reflective surfaces.
* Limitations: needs to be close to the part (dome diameter typically 2–3× the FOV), suppresses surface texture you may want to see.

### Ring lights

A ring of LEDs around the lens. Direct ring lights (LEDs pointing roughly forward) act as **bright field** for diffuse parts but produce a ring-shaped glint on shiny ones. **Low-angle** ring lights (LEDs aimed steeply inward) act as **dark field**. Ring lights are compact and give shadow-free illumination of diffuse parts, which makes them the default general-purpose light.

### Bar lights

Linear LED arrays. One bar at low angle gives directional dark field, creating shadows that reveal texture and height steps in one direction; two or four bars give more uniform illumination. Bars are also the standard illumination for **line-scan** cameras (often with a cylindrical lens to concentrate light on the scan line).

## Structured light and laser line projection

**Structured light** projects a known pattern (stripes, grid, dots, phase-shifted sine fringes) on the part. The deformation of the pattern seen from a different angle encodes surface height by triangulation. **Laser line projection** is the single-stripe special case used in laser profilers: a laser line is projected, a camera at a triangulation angle sees a curve whose lateral position encodes height.

| Technique | Source | Principle | Typical use |
|---|---|---|---|
| Laser line triangulation | Laser diode + line optics (Powell lens) | One profile per frame; part moves for 3D | Weld seams, tyres, wood, conveyor 3D ([details](/learn/laser-triangulation)) |
| Fringe projection (phase shift) | DLP/LCD projector or LED + mask | Several patterns per 3D frame; phase gives height | Static parts, robot bin picking |
| Random dot pattern | Laser + DOE, or LED projector | Adds texture for stereo matching | Active stereo ([stereo vision](/learn/stereo-vision)) |
| Shape-from-shading / photometric stereo | Several directional lights in sequence | Surface normal from brightness changes | Embossing, dents, texture inspection |

See [other 3D technologies](/learn/3d-technologies) for the full treatment.

## Polarisation

### Engineering dossier: polarisation filtering

| Aspect | Detail |
|---|---|
| What is it? | Control of the orientation of the electric field oscillation using linear polarisers on the light (polariser) and on the lens (analyser). |
| Why is it needed? | Specular reflection largely preserves polarisation; diffuse (multiple) scattering randomises it. Crossing polariser and analyser therefore suppresses glare while keeping the diffuse image. |
| Physical / mathematical principle | Malus's law $I = I_0\cos^2\theta$; Fresnel equations (s and p reflect differently); Brewster's angle $\theta_B = \arctan(n_2/n_1)$. |
| Internal operation | Polariser film/wire-grid transmits one field orientation and absorbs or reflects the other. |
| Hardware involved | Polariser film on illuminator, rotatable screw-in analyser on lens, polarisation cameras (on-chip 0°/45°/90°/135° micro-polarisers). |
| Algorithms / protocols | Stokes parameters, degree and angle of linear polarisation (with polarisation cameras). |
| Input representation | Polariser orientation angle. |
| Output representation | Glare-reduced image, or stress/birefringence maps. |
| Interface to next component | Analyser in front of the lens; reduces light reaching the sensor. |
| Key engineering parameters | Extinction ratio, transmission (≈ 40 % for unpolarised light through good film), wavelength range, heat tolerance. |
| Selection & configuration | Rotate the analyser while watching the live image until glare is minimum (≈ 90° to polariser). |
| Common misconceptions | "Polarisers remove reflections from metal" — metal reflections are not fully linear-polarised after reflection at oblique angles and stay partly visible; best on dielectrics (plastic, glass, paint, liquids). |
| Limitations | Costs ≥ 50 % light at the polariser and ~50 % of diffuse light at the analyser; film degrades with heat/UV. |
| Troubleshooting | Glare persists → check analyser rotation, metal surface, or multiple-bounce reflections. |
| Industrial use | Reading labels through shrink-wrap, inspecting glossy packaging, liquid surfaces, stress in transparent plastics. |

### Cross-polarisation in numbers

> [!CALCULATED] Light budget with crossed polarisers
> Unpolarised source → polariser: at most 50 % passes (real film ≈ 40 %).
> Specular reflection keeps the polarisation → analyser at 90°: $\cos^2 90° = 0$ (real extinction ratio e.g. 1000:1 → 0.1 % leaks).
> Diffuse reflection is depolarised → analyser passes about 50 % of it.
> Net diffuse signal ≈ 0.5 × 0.5 = **25 %** (ideal) of the unpolarised setup, i.e. you need about 4× (real-world 5–6×) more light or exposure. Glare is suppressed by orders of magnitude.

### Brewster's angle

At **Brewster's angle** the p-polarised component (field in the plane of incidence) is not reflected at all from a dielectric. For glass with n = 1.5: $\theta_B = \arctan(1.5) = 56.3°$; for water (n = 1.33): 53.1°. Light reflected at this angle is fully s-polarised, so a single analyser can remove it completely — this is why a polarising filter works best on reflections from glass, water or varnish viewed at 50–60° incidence.

## Optical filters

| Filter | Function | Typical use |
|---|---|---|
| Bandpass | Passes a band (e.g. CWL 630 nm, FWHM 20–50 nm) | Match LED wavelength; block ambient light and other lights in the cell |
| Longpass | Passes λ above cut-on | Block UV excitation in fluorescence imaging; pass NIR |
| Shortpass | Passes λ below cut-off | Block NIR; isolate visible |
| IR-cut (hot mirror) | Shortpass at ~650–700 nm | Colour cameras, to keep colour fidelity |
| Neutral density (ND) | Uniform attenuation, $T = 10^{-\text{OD}}$ | Bright scenes (lasers, welding), allow larger aperture or longer exposure |
| Polariser | See above | Glare suppression |
| Daylight-cut / NIR bandpass | Passes e.g. 850 ± 25 nm | Ambient immunity with NIR illumination |

> [!WARNING] Filter angle shift
> Interference (dielectric) filters shift their passband **toward shorter wavelengths** as the incidence angle grows. With a short focal length (wide angle) lens, rays at the field edge cross the filter obliquely, so a narrow bandpass may cut the LED light at the image corners, causing artificial vignetting or a colour shift. Use a bandpass that is wider than the LED FWHM by a margin, or place the filter where rays are near-normal.

> [!EXAMPLE] ND filter arithmetic
> OD 0.3 → T = 10⁻⁰·³ = 0.50 (one stop). OD 1.0 → 10 %. OD 2.0 → 1 %. Stacked filters add ODs: OD 1.0 + OD 0.3 = OD 1.3 → T = 5.0 %.

## Wavelength selection

Choosing the illumination wavelength is often the cheapest and most powerful contrast tool, especially with **monochrome** cameras (which have better resolution and sensitivity than Bayer colour cameras).

### Colour complement for contrast

A coloured object reflects its own colour and absorbs its complement. Under monochromatic light:

* **Same-colour light** makes that object appear **bright** (light reflected).
* **Complementary-colour light** makes it appear **dark** (light absorbed).

| Object colour | To make it bright | To make it dark |
|---|---|---|
| Red | Red (620–660 nm) | Green or blue (470–525 nm) |
| Green | Green (525 nm) | Red (630 nm) |
| Blue | Blue (470 nm) | Red / amber (590–630 nm) |
| Yellow | Red or green | Blue (450–470 nm) |
| Orange | Red | Blue |

> [!EXAMPLE] Red text on a green PCB
> Under red light: red ink bright, green solder mask dark → strong contrast. Under green light: ink dark, mask moderately bright → also contrast, but reversed. Under white light and a mono camera: both reflect similar total luminance → poor contrast. A colour-complement LED plus mono camera beats a colour camera here.

### Penetration and scattering versus wavelength

* **Longer wavelengths penetrate** further into many organic materials, plastics, paper and tissue (less scattering, less absorption by many dyes). NIR can see through some coloured plastics and reveal subsurface features — or wash out surface detail.
* **Shorter wavelengths stay at the surface**: blue and UV reveal fine scratches, texture and thin contamination, and blue lasers produce sharper lines on translucent materials (less volume scattering).
* **Diffraction blur** at the lens scales with λ (Airy diameter ≈ 2.44 λN), so blue light yields slightly sharper images for precision gauging, provided the lens is corrected for it.
* **UV fluorescence**: some materials (adhesives, greases, optical brighteners) absorb UV and emit visible light; a UV source plus a longpass filter that blocks the UV reveals only the fluorescent material.

## Strobe lighting and synchronisation

### Engineering dossier: strobed illumination

| Aspect | Detail |
|---|---|
| What is it? | Pulsing the light on only while the sensor is exposing, usually at higher-than-continuous current. |
| Why is it needed? | Freezes motion (short effective exposure), multiplies brightness via overdrive, reduces heat and extends LED life, rejects ambient light. |
| Physical / mathematical principle | Motion blur = speed × exposure; LED junction temperature depends on average power, so short pulses at low duty cycle allow high peak current. |
| Internal operation | Trigger → camera starts exposure and outputs a strobe signal (or a controller triggers both) → driver delivers a current pulse of set width and amplitude. |
| Hardware involved | Lighting controller (e.g. constant-current strobe driver), camera digital I/O (opto-isolated outputs), encoders, PLC. |
| Algorithms / protocols | Trigger delay, exposure-active output, line/frame start triggers, GenICam `LineSource`/`ExposureActive`-style features. |
| Input representation | Trigger edge, pulse width (µs), current (A), delay (µs). |
| Output representation | Light pulse aligned with exposure window. |
| Interface to next component | Camera exposure window and trigger chain ([acquisition timing](/learn/acquisition-timing)). |
| Key engineering parameters | Pulse width, peak current, duty cycle, rise time, trigger latency and jitter. |
| Selection & configuration | Pulse width ≤ exposure time; exposure ≥ pulse + jitter; respect the light's max duty cycle and pulse rating. |
| Common misconceptions | "Shorter exposure always freezes motion" — with continuous light and a rolling shutter, motion distortion remains; and the image gets darker unless the light compensates. |
| Limitations | Overdrive limited by LED pulse ratings; very short pulses limited by driver rise time; eye discomfort from visible flicker. |
| Troubleshooting | Image black → strobe outside exposure window (wrong delay/polarity); brightness varies frame to frame → jitter between strobe and exposure, or PWM dimming beating. |
| Industrial use | Bottling, print inspection, sorting, any conveyor > ~0.1 m/s. |

### Freezing motion

The image-space blur in pixels during the light pulse (or exposure, whichever is shorter) is

$$
b_{px} = \frac{v \cdot t}{p_{obj}}
$$

with $v$ the object speed, $t$ the effective exposure (pulse) time and $p_{obj}$ the object-space pixel size (mm/px).

> [!CALCULATED] Maximum pulse width for a conveyor
> Conveyor at 2 m/s = 2000 mm/s, object pixel 0.1 mm/px, allowed blur 0.5 px.
> $t_{max} = b \cdot p_{obj} / v = 0.5 \times 0.1\ \text{mm} / 2000\ \text{mm/s} = 25\ \mu s$.
> With continuous light designed for 1 ms exposure, 25 µs gives 40× fewer photons. A strobe overdriven to several times its continuous intensity recovers much of that.

```widget
calc:motion-blur
```

### Overdrive and duty cycle

Duty cycle = pulse width × repetition rate. For a 100 µs pulse at 100 triggers/s: $D = 100\times10^{-6} \times 100 = 0.01 = 1\ \%$. The LED's average power is small, so the junction stays cool even at a peak current several times the continuous rating.

> [!ESTIMATE] Typical overdrive capability
> Many machine vision LED illuminators allow roughly 2–10× the continuous current for pulses in the 10 µs–1 ms range at duty cycles up to a few percent. The actual limits are entirely manufacturer-specific (pulse width, duty cycle, peak current, sometimes a mandatory controller). **Always use the illuminator's datasheet**; exceeding the pulse rating destroys LEDs quickly.

### Trigger-to-strobe timing

A robust sequence is:

1. Part sensor or encoder generates a trigger.
2. Camera (or controller) applies a programmed **trigger delay** so the part is in the FOV centre.
3. Exposure starts; the camera outputs "exposure active" (or a strobe output with its own delay and width).
4. Strobe driver fires the light pulse, entirely **inside** the exposure window.
5. Exposure ends; readout and transfer follow.

> [!TIP] Exposure slightly longer than the pulse
> Set exposure = pulse width + a margin for trigger jitter and LED rise time (e.g. pulse 50 µs, exposure 70 µs). The light pulse then defines the effective exposure, independent of small timing variations, and ambient light is only integrated for 70 µs. With rolling-shutter sensors, use a "global reset" or flash window mode so all rows see the pulse.

## Illumination selection matrix

| Part / surface | Feature to detect | Recommended lighting | Why |
|---|---|---|---|
| Flat, mirror-like (wafer, polished metal, glass) | Scratches, digs, particles | Low-angle dark field | Flat surface reflects away; defects scatter into lens |
| Flat, mirror-like | Etched marks, dents, flatness | Coaxial | Tilted regions reflect out of the aperture |
| Curved shiny (cans, foil, bearings) | Print, dents, labels | Dome / cloudy-day | Uniform reflection of a uniform hemisphere |
| Diffuse, matte (paper, cardboard, plastics) | Print, colour, presence | Ring light or bar lights (bright field), colour-complement LED | Lambertian surfaces are uniform under almost any light |
| Opaque part, outline important | Dimensions, holes | Backlight (collimated + telecentric for precision) | Highest contrast silhouette |
| Transparent (glass, film, bottles) | Bubbles, cracks, inclusions, fill level | Backlight, dark-field backlight, or structured (striped) backlight | Defects refract or scatter backlight |
| Embossed / engraved / dot-peen DPM | Characters, codes | Low-angle directional or dark field ring | Slopes create shadows and highlights |
| Glossy dielectric (plastic, paint, wet surfaces) | Print under glare | Cross-polarised bright field | Removes specular glare |
| Textured / 3D surface | Height, shape | Laser line or structured light | Triangulation turns height into position |
| Fast-moving anything | Any | Strobed version of the above | Freezes motion, overdrive |
| Fluorescent materials (glue, grease) | Presence, bead path | UV-A source + longpass filter | Only the fluorescent emission reaches the camera |
| Under variable ambient light | Any | Narrow LED + matching bandpass, strobe, short exposure | Reject ambient spectrally and temporally |

### Troubleshooting lighting problems

| Symptom | Probable cause | Remedy |
|---|---|---|
| Hot spots that move with part position | Specular reflection of a small source | Larger/diffuse source, dome, cross-polarisers, change angle |
| Uneven brightness across FOV | Light too small for FOV, lens vignetting, cos⁴ falloff | Bigger light or further away, flat-field correction, stop down |
| Contrast varies batch to batch | Material colour/gloss variation | Wavelength choice that is insensitive to the variation (often NIR), polarisation |
| Shadows hiding features | Single directional light | Add opposing bar, ring, or dome |
| Results change when doors open | Ambient light | Enclosure, bandpass filter, strobe |
| Gradual darkening over months | LED ageing / dirt | Periodic intensity check against a reference target, closed-loop control |

## Summary

* Lighting is designed by tracing rays: which source directions reach the lens after reflection from feature and background.
* **Bright field**: specular reflection enters the lens; flat areas bright, defects dark. **Dark field**: low-angle light, flat areas dark, scratches/edges bright.
* **Backlight** gives silhouettes; collimated backlight + telecentric lens is the precision gauging standard.
* **Coaxial** light, via a beam splitter, makes flat mirror surfaces uniformly bright at ≤ 25 % efficiency; **domes** handle curved shiny parts.
* **Structured light** and **laser lines** encode height by triangulation.
* **Cross-polarisation** suppresses specular glare from dielectrics at the cost of ~75 % of the light; Brewster's angle for glass is 56.3°.
* **Filters**: bandpass for ambient rejection, IR-cut for colour, ND for attenuation (T = 10^−OD); interference filters shift blue with angle.
* **Wavelength**: same colour → bright, complementary colour → dark; long λ penetrates, short λ shows surface detail and reduces diffraction.
* **Strobing** freezes motion ($t \le b\,p_{obj}/v$), allows overdrive at low duty cycle and rejects ambient light; the pulse must lie inside the exposure window.

## Revision questions

1. Explain, using the law of reflection, why a scratch on a mirror-polished surface is dark under coaxial light and bright under low-angle dark-field light.
2. What is the maximum light throughput of a 50/50 coaxial illuminator, and why?
3. A cylindrical pin measured with a diffuse backlight appears smaller than its true diameter. Explain why and how to fix it.
4. Why does cross-polarisation remove glare from a plastic label but not completely from polished steel?
5. Calculate Brewster's angle for water (n = 1.33).
6. Which LED colour maximises contrast for blue text on white paper with a monochrome camera?
7. Why does a narrow bandpass filter on a wide-angle lens sometimes darken the image corners?
8. A part moves at 1.5 m/s and the object pixel is 0.05 mm. What pulse width keeps blur below 1 pixel?
9. A strobe pulse of 200 µs fires at 150 Hz. What is the duty cycle?
10. Describe the correct sequence of trigger, exposure and strobe signals, and how to choose exposure relative to pulse width.
11. Which lighting would you choose for reading a dot-peen DataMatrix on a cast aluminium part, and why?
12. Give two reasons to choose NIR illumination and two reasons to choose blue illumination.
