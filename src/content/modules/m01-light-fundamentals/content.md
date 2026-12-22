Every image a machine vision system ever produces is a record of **photons** that left a light source, interacted with a part, passed through a lens and were converted to electrons in a sensor. If you understand what those photons are, how much energy they carry, and what happens to them at each surface, then lighting choices, filter choices, sensor choices and even many software "bugs" stop being mysterious. This chapter builds that foundation from the physics up.

> [!PRINCIPLE] The core idea of this module
> A camera does not see objects. It measures, pixel by pixel, how many photons arrived during the exposure. Everything the software later "detects" is a pattern in those photon counts, and that pattern is created mostly by the **illumination geometry and wavelength**, not by the camera.

## Light as wave and particle

### Engineering dossier: the nature of light

| Aspect | Detail |
|---|---|
| What is it? | Electromagnetic radiation: coupled oscillating electric and magnetic fields travelling at speed $c$, delivered in discrete energy packets called photons. |
| Why is it needed? | It is the information carrier between the part and the sensor. Its wavelength, intensity, direction and polarisation encode surface properties. |
| Physical / mathematical principle | Maxwell's equations (wave behaviour: interference, diffraction, polarisation); quantum theory (photon energy $E = h\nu$, photoelectric absorption). |
| Internal operation | Fields oscillate perpendicular to the direction of travel; energy is exchanged with matter only in whole photons. |
| Hardware involved | Sources (LED, laser, halogen, sunlight), optics (lenses, filters, polarisers), detectors (silicon photodiodes, InGaAs). |
| Algorithms / protocols | Radiometric models, photon-transfer (EMVA 1288) sensor characterisation. |
| Input representation | Spectral power distribution $P(\lambda)$ in W/nm, irradiance in W/m². |
| Output representation | Photon flux (photons/s), which a sensor turns into electrons via its quantum efficiency. |
| Interface to next component | Photons reaching the lens become an optical image on the sensor ([lens optics](/learn/lens-optics)). |
| Key engineering parameters | Wavelength λ, irradiance, coherence, polarisation, spectral bandwidth. |
| Selection & configuration | Choose λ for contrast and sensor sensitivity; choose power for SNR at the required exposure time. |
| Common misconceptions | "Brighter is always better" (saturation, glare); "light is just intensity" (wavelength and direction matter more). |
| Limitations | Diffraction limits resolution; photon shot noise limits SNR ($\sqrt{N}$). |
| Troubleshooting | Low contrast → change geometry or wavelength before touching software. Noise → more photons, not more gain. |
| Industrial use | Every inspection, measurement and identification task. |

Light behaves as a **wave** when it propagates and as a **particle** when it is emitted or absorbed. For machine vision, both pictures matter:

* The **wave picture** explains refraction in lenses, diffraction blur (the Airy disk), interference in laser speckle, and polarisation filtering.
* The **particle picture** explains how a pixel works: each absorbed photon (above the band-gap energy) can free at most one electron. The pixel counts electrons, so it counts photons. Photon arrival is random (Poisson-distributed), which gives the fundamental **shot noise** $\sigma = \sqrt{N}$ that no amount of electronics can remove.

### Wavelength, frequency, amplitude

A wave is described by:

| Quantity | Symbol | Unit | Meaning |
|---|---|---|---|
| Wavelength | λ | m (nm in practice) | Distance between successive field maxima |
| Frequency | ν (or f) | Hz | Oscillations per second, fixed by the source |
| Speed | c (vacuum), v (medium) | m/s | $v = \nu\lambda$ |
| Amplitude | E₀ | V/m | Peak electric field; intensity ∝ E₀² |
| Intensity / irradiance | E_e | W/m² | Power per area; for a camera, proportional to photons per pixel per second |

The relation $c = \nu \lambda$ links them. With $c = 299\,792\,458$ m/s (exact by definition of the metre):

$$
\nu_{550\,\text{nm}} = \frac{2.998\times10^{8}\ \text{m/s}}{550\times10^{-9}\ \text{m}} = 5.45\times10^{14}\ \text{Hz}
$$

No electronic circuit can follow a 545 THz oscillation. Sensors therefore respond to the **time-averaged power** (intensity), never to the field directly. That is why a camera measures intensity, and phase is lost (unless you use interferometry or holography).

> [!MISCONCEPTION] "Amplitude is the brightness the camera sees"
> The camera responds to **intensity**, which is proportional to the square of the field amplitude. Doubling the field amplitude quadruples the photon flux. In the photon picture: brightness = number of photons per second, colour = energy per photon.

## Photon energy and photon counts

Each photon carries energy

$$
E = h\nu = \frac{hc}{\lambda}
$$

with Planck's constant $h = 6.626\,070\,15\times10^{-34}$ J·s (exact). A convenient engineering form is

$$
E\,[\text{eV}] \approx \frac{1239.84}{\lambda\,[\text{nm}]}
$$

### Worked example: photons in one microjoule

> [!CALCULATED] Photon energy and photons per µJ at common machine-vision wavelengths
> $hc = 6.626\times10^{-34}\ \text{J·s} \times 2.998\times10^{8}\ \text{m/s} = 1.986\times10^{-25}\ \text{J·m}$
>
> At 550 nm: $E = 1.986\times10^{-25} / 550\times10^{-9} = 3.612\times10^{-19}\ \text{J} = 2.254\ \text{eV}$.
> Photons in 1 µJ: $N = 10^{-6}\ \text{J} / 3.612\times10^{-19}\ \text{J} = 2.77\times10^{12}$ photons.

| λ (nm) | Typical source | E (J) | E (eV) | Photons per µJ |
|---|---|---|---|---|
| 365 | UV LED (fluorescence) | 5.44 × 10⁻¹⁹ | 3.40 | 1.84 × 10¹² |
| 450 | Blue LED | 4.41 × 10⁻¹⁹ | 2.76 | 2.27 × 10¹² |
| 525 | Green LED | 3.78 × 10⁻¹⁹ | 2.36 | 2.64 × 10¹² |
| 630 | Red LED | 3.15 × 10⁻¹⁹ | 1.97 | 3.17 × 10¹² |
| 850 | NIR LED | 2.34 × 10⁻¹⁹ | 1.46 | 4.28 × 10¹² |
| 940 | NIR LED | 2.11 × 10⁻¹⁹ | 1.32 | 4.73 × 10¹² |
| 1550 | SWIR laser | 1.28 × 10⁻¹⁹ | 0.80 | 7.80 × 10¹² |

Two consequences engineers often miss:

1. **For the same optical power, red and NIR sources deliver more photons than blue.** 1 mW at 850 nm is 1.89× as many photons as 1 mW at 450 nm (4.28/2.27). Whether that becomes more signal depends on the sensor's quantum efficiency at each wavelength.
2. **Photon energy decides whether a detector responds at all.** Silicon has a band gap of about 1.12 eV at room temperature. A photon must carry at least that energy to create an electron–hole pair, which gives a cut-off at $\lambda_c = 1239.84/1.12 \approx 1107$ nm. Beyond about 1.1 µm silicon is essentially transparent.

### Worked example: photons per pixel

> [!EXAMPLE] How many photons reach one pixel?
> Suppose an irradiance of 1 µW/cm² at 525 nm falls on a sensor with 3.45 µm pixels, exposure 1 ms.
>
> Pixel area: $(3.45\times10^{-4}\ \text{cm})^2 = 1.190\times10^{-7}\ \text{cm}^2$.
> Energy per pixel: $10^{-6}\ \text{W/cm}^2 \times 1.190\times10^{-7}\ \text{cm}^2 \times 10^{-3}\ \text{s} = 1.190\times10^{-16}\ \text{J}$.
> Photons: $1.190\times10^{-16} / 3.784\times10^{-19} = 315$ photons.
> With an assumed QE of 65 %: about 205 electrons, shot noise $\sqrt{205} \approx 14.3\ e^-$, so SNR ≈ 14 (23 dB) even with a perfect, noiseless sensor.
>
> This is why short exposures for fast-moving parts demand *intense* lighting: the SNR is physically limited by the photon count.

## Speed of light and refractive index

In vacuum, light travels at $c = 299\,792\,458$ m/s. In a material it travels slower, at $v = c/n$, where $n$ is the **refractive index**. The frequency does not change when light enters a material (it is set by the source), so the wavelength shrinks: $\lambda_{medium} = \lambda_0 / n$.

| Medium | n (approx., visible) | v (m/s) |
|---|---|---|
| Vacuum | 1 (exact) | 2.998 × 10⁸ |
| Air (STP) | 1.0003 | 2.997 × 10⁸ |
| Water | 1.33 | 2.25 × 10⁸ |
| Crown glass (BK7 / N-BK7) | 1.517 at 587.6 nm | 1.98 × 10⁸ |
| Flint glass (SF-type) | 1.6–1.9 | 1.6–1.9 × 10⁸ |
| Polycarbonate | 1.585 | 1.89 × 10⁸ |
| Sapphire | 1.77 | 1.69 × 10⁸ |

> [!EXAMPLE] Green light in glass
> λ₀ = 550 nm entering glass with n = 1.5: $v = 2.998\times10^8/1.5 = 1.999\times10^8$ m/s and $\lambda = 550/1.5 = 366.7$ nm. Frequency stays 5.45 × 10¹⁴ Hz.

The refractive index depends on wavelength (**dispersion**): blue light usually sees a higher n than red. This is the physical origin of **chromatic aberration** in lenses ([see the lens optics module](/learn/lens-optics)) and the reason a lens focused under red light can be slightly out of focus under blue.

## The electromagnetic spectrum

```widget
diagram:m01-em-spectrum
```

Light is one small part of the electromagnetic spectrum, which spans from radio waves (metres to kilometres) through microwaves, infrared, visible, ultraviolet and X-rays to gamma rays (picometres). Machine vision uses roughly 200 nm to 2500 nm, with X-ray imaging as a separate specialised field.

| Band | Approx. range | Detector | Typical machine vision use |
|---|---|---|---|
| UV-C / UV-B | 200–315 nm | UV-enhanced or BSI silicon, special glass/quartz optics | Semiconductor wafer inspection, fine scratch detection |
| UV-A | 315–400 nm | Silicon (QE falling), UV-transmissive optics | Fluorescence (adhesives, lubricants, security inks), surface detail |
| Visible | ~380–750 nm | Silicon CMOS/CCD | Most inspection, colour sorting, OCR, metrology |
| NIR | ~750–1000 nm (up to ~1100 nm for silicon) | Silicon, NIR-enhanced (thick epi / deep trench) sensors | Contrast independent of printed colour, seeing through some plastics/dyes, ambient-light immunity |
| SWIR | ~1000–2500 nm (InGaAs typically 900–1700 nm) | InGaAs; extended InGaAs; newer quantum-dot sensors | Moisture detection (water absorbs near 1450 nm), seeing through silicon wafers, sorting plastics |
| MWIR / LWIR | 3–14 µm | InSb, HgCdTe, microbolometers | Thermal imaging (emitted, not reflected, radiation) |

> [!NOTE] Band boundaries are conventions
> Different standards (ISO 20473, CIE, vendors) draw the NIR/SWIR boundaries differently. Always read the actual spectral response curve rather than relying on a band name.

### Why silicon stops at about 1100 nm and why InGaAs exists

A silicon photodiode works by absorption: a photon lifts an electron from the valence band into the conduction band. That requires $E_{photon} \ge E_g \approx 1.12$ eV, i.e. $\lambda \le 1107$ nm. Even below the cut-off, silicon absorption becomes weak in the NIR: the absorption depth grows from well under a micrometre in the blue to tens of micrometres at 850–950 nm. Photons that pass straight through the thin photodiode are wasted, which is why ordinary sensors have low QE at 850–940 nm and why "NIR-enhanced" sensors use thicker epitaxial layers or light-trapping structures.

Indium gallium arsenide lattice-matched to InP (In₀.₅₃Ga₀.₄₇As) has a band gap of about 0.75 eV, giving a cut-off near $1239.84/0.75 \approx 1650$ nm. That is why standard InGaAs SWIR cameras respond from roughly 900 nm to 1700 nm.

## Interaction of light with matter

When light meets a surface or enters a material, four things can happen, in any combination. Energy is conserved:

$$
R + T + A = 1
$$

where R is reflected, T transmitted and A absorbed fraction (scattering redistributes R and T into other directions).

### Reflection

The **law of reflection**: angle of reflection equals angle of incidence, both measured from the surface normal, and the reflected ray lies in the plane of incidence. For a dielectric at normal incidence the reflected fraction is given by the Fresnel equation:

$$
R_0 = \left(\frac{n_1 - n_2}{n_1 + n_2}\right)^2
$$

> [!CALCULATED] Reflection from a glass surface
> Air (n = 1.0) to glass (n = 1.5): $R_0 = (0.5/2.5)^2 = 0.04$, i.e. **4 % per surface**. An uncoated lens with 10 air–glass surfaces would lose about $1 - 0.96^{10} = 33.5\ \%$ of the light and scatter it as flare. That is why every machine vision lens has anti-reflection coatings.

Metals reflect strongly (aluminium about 90 % in the visible) because free electrons re-radiate the incident field. Their reflectance depends on wavelength, which is why copper looks reddish and gold yellow.

### Refraction and Snell's law

When light crosses a boundary between media with different n, it changes direction:

$$
n_1 \sin\theta_1 = n_2 \sin\theta_2
$$

> [!EXAMPLE] Snell's law and total internal reflection
> Air → glass, n₂ = 1.5, θ₁ = 30°: $\sin\theta_2 = 1.0 \times 0.5 / 1.5 = 0.333$, so θ₂ = 19.47°. The ray bends **toward** the normal.
>
> Glass → air: the critical angle is $\theta_c = \arcsin(1/1.5) = 41.81°$. Beyond it all light is reflected (total internal reflection). Light guides, prisms and the edge-glow of transparent parts in backlight images use this effect.

Refraction is the working principle of every lens. It is also a source of measurement error: looking through a protective window, a liquid surface or a transparent part shifts and distorts the apparent position of features behind it.

### Absorption

Inside a material, light intensity decays exponentially (Beer–Lambert law):

$$
I(x) = I_0\, e^{-\alpha x}
$$

where α (1/m) is the wavelength-dependent absorption coefficient. Absorption is what gives coloured objects their colour: a red plastic absorbs blue and green and returns red. In machine vision, absorption is a contrast tool: illuminate a red label with green light and it appears almost black.

### Scattering

Scattering redirects light without (necessarily) absorbing it. Two regimes matter:

* **Rayleigh scattering** by particles much smaller than λ: intensity ∝ λ⁻⁴. Blue light at 450 nm scatters $(850/450)^4 = 12.7$ times more than 850 nm NIR. Hence NIR penetrates haze, dust films and some translucent materials better, and blue light is more sensitive to fine surface texture.
* **Mie scattering** by particles comparable to λ: weaker wavelength dependence, strongly forward-directed. Fog, powder and paper fibres.

Surface scattering (from roughness) is what makes a surface look matte. A surface whose roughness is small compared with λ looks mirror-like; the same surface can look rougher in blue than in NIR.

## Specular versus diffuse reflection

```widget
diagram:m01-reflection-types
```

### Engineering dossier: surface reflection behaviour

| Aspect | Detail |
|---|---|
| What is it? | The angular distribution of light reflected from a surface: concentrated in the mirror direction (specular), spread in all directions (diffuse), or a mix. |
| Why is it needed? | It decides whether a surface region appears bright or dark from the camera position. Every lighting technique exploits it. |
| Physical / mathematical principle | Law of reflection for smooth surfaces; Lambert's cosine law for ideal diffusers; BRDF (bidirectional reflectance distribution function) in general. |
| Internal operation | Smooth surfaces reflect coherently; roughness at or above the scale of λ randomises the local surface normal, spreading the reflection. |
| Hardware involved | Lighting geometry (dome, coaxial, dark field), polarisers. |
| Algorithms / protocols | Photometric stereo, shape-from-shading, BRDF measurement. |
| Input representation | Incident direction, wavelength, polarisation. |
| Output representation | Reflected radiance as a function of viewing direction. |
| Interface to next component | Radiance toward the lens determines pixel signal. |
| Key engineering parameters | Surface roughness (Ra) relative to λ, gloss, BRDF lobe width. |
| Selection & configuration | Specular parts → control the reflection (dome, coaxial); diffuse parts → almost any lighting works, choose for shadows/contrast. |
| Common misconceptions | "Shiny parts need more light" — they need *different geometry*. |
| Limitations | Real materials (anodised, painted, machined metal) are mixed and anisotropic. |
| Troubleshooting | Hot spots and glare → move/diffuse the light or cross-polarise; image changes with small tilt → specular-dominated surface. |
| Industrial use | Scratch detection, embossed code reading, solder joint inspection. |

A **Lambertian** (ideal diffuse) surface has the same radiance in every viewing direction; the radiant intensity of a small patch falls off as $I(\theta) = I_0 \cos\theta$, but the projected area also shrinks as $\cos\theta$, so the surface looks equally bright from any angle. White paper, ceramic and matte plastic are close to Lambertian. For such surfaces the camera's position barely matters; the light's position matters through $\cos$ of the incidence angle.

A **specular** surface sends light only along the mirror direction. A camera looking at a polished part therefore sees either the image of the light source (very bright) or nothing (very dark), depending on whether the mirror reflection of the source enters the lens. A tiny tilt of the part changes the image completely. Most of illumination engineering for metal, glass and glossy plastic is managing this behaviour (see [illumination](/learn/illumination)).

> [!TIP] The quick tilt test
> Hold the part under your intended light and rock it a few degrees while looking at the live image. If the brightness changes dramatically, the surface is specular-dominated and you need a geometry that is tolerant to tilt (dome, coaxial, or a deliberate dark-field scheme).

## How a laser works

### Engineering dossier: laser

| Aspect | Detail |
|---|---|
| What is it? | Light Amplification by Stimulated Emission of Radiation: a source of highly monochromatic, directional, coherent light. |
| Why is it needed? | Laser lines and dots for triangulation, structured light, alignment, long-range illumination with tight beam control. |
| Physical / mathematical principle | Stimulated emission: an incoming photon of the right energy triggers an excited atom to emit an identical photon (same frequency, phase, direction, polarisation). |
| Internal operation | Pump → population inversion in gain medium → optical resonator (two mirrors, one partially transmitting) gives feedback → oscillation at resonator modes inside the gain bandwidth. |
| Hardware involved | Laser diode (semiconductor p–n junction with cleaved facets or gratings), driver with current control and monitor photodiode, line-generating optics (Powell lens, cylindrical lens, DOE). |
| Algorithms / protocols | Peak / centre-of-gravity line detection in [laser triangulation](/learn/laser-triangulation). |
| Input representation | Drive current (mA), modulation signal. |
| Output representation | Optical power (mW), wavelength, beam profile, coherence length. |
| Interface to next component | The projected line is imaged by a camera at a triangulation angle. |
| Key engineering parameters | Wavelength (405, 450, 520, 635–660, 780–850 nm typical), power, line uniformity, line width, fan angle, laser class. |
| Selection & configuration | Blue lasers for hot/glowing or shiny metal surfaces (less penetration into material, smaller speckle); red for general use; NIR for invisibility. |
| Common misconceptions | "Laser light is always best for measurement" — coherence causes speckle, which adds noise to line-centre estimation. |
| Limitations | Speckle, eye safety, temperature-dependent wavelength and power, mode hops. |
| Troubleshooting | Grainy line → speckle (reduce coherence, use larger aperture, blue laser); line drifts with temperature → driver/thermal stability. |
| Industrial use | 3D profiling, seam tracking, tyre and wood inspection, alignment. |

### Stimulated emission and population inversion

An atom (or, in a semiconductor, an electron in the conduction band) in an excited state can drop to a lower state in two ways. In **spontaneous emission** it emits a photon at a random time in a random direction; LEDs work this way. In **stimulated emission**, a passing photon whose energy matches the transition causes the emission of a second photon that is an exact copy. One photon becomes two, two become four: amplification.

Normally more atoms are in the lower state than the upper one, so photons are more likely to be absorbed than to stimulate emission. To get net gain you need **population inversion**: more carriers in the upper state than the lower. In a laser diode this is achieved by injecting a high current density into a heavily doped p–n junction; the current above which gain exceeds losses is the **threshold current**. Below threshold the diode behaves like a weak LED; above it optical power rises steeply and almost linearly with current.

### The resonator and coherence

The gain medium is placed between two mirrors (in a diode, the cleaved crystal facets). Light bounces back and forth, being amplified on each pass; one mirror lets a small fraction out as the beam. Only wavelengths that fit an integer number of half-waves in the cavity survive, so the output is extremely narrow in spectrum (typically well under 1 nm for a diode laser, picometres for single-mode lasers).

* **Temporal coherence**: the narrow spectrum means the wave stays in phase over a long distance (the coherence length). This causes **speckle**: when coherent light hits a rough surface, the reflected wavelets interfere, giving a random granular pattern that degrades line-centre accuracy.
* **Spatial coherence**: the beam emerges from a tiny emitter, so it can be collimated or focused to a very small spot or thin line.

### Laser safety classes

Lasers are classified under **IEC 60825-1**. Machine vision integrators must know the class of every laser they install.

| Class | Meaning (simplified) | Visible CW power guidance |
|---|---|---|
| 1 | Safe under all reasonably foreseeable conditions | Very low, or fully enclosed |
| 1M | Safe unless viewed with optical instruments (magnifiers, binoculars) | — |
| 2 | Visible; eye protected by blink reflex (~0.25 s) | ≤ 1 mW |
| 2M | As class 2 but hazardous with viewing optics | — |
| 3R | Low risk, but direct intrabeam viewing potentially hazardous | ≤ 5 mW (visible) |
| 3B | Direct viewing hazardous; diffuse reflections usually safe | ≤ 500 mW |
| 4 | Diffuse reflections hazardous; fire and skin hazard | > 500 mW |

> [!WARNING] Class is for the whole product, not the diode
> A 5 mW diode spread into a wide line fan may be class 2M or 3R depending on how much power can enter a 7 mm pupil at the closest viewing distance. Use the manufacturer's classification label, and treat **NIR lasers with extra care**: they are invisible, so there is no blink reflex, yet they still focus on the retina.

## How an LED works

### Engineering dossier: LED

| Aspect | Detail |
|---|---|
| What is it? | Light-emitting diode: a semiconductor p–n junction that emits photons by spontaneous recombination of electrons and holes. |
| Why is it needed? | It is the standard machine vision light source: efficient, fast to switch (µs), long-lived, available in many wavelengths. |
| Physical / mathematical principle | Electroluminescence. Photon energy ≈ band-gap energy: $\lambda \approx 1239.84 / E_g$ [nm, eV]. |
| Internal operation | Forward bias pushes electrons and holes into the active region (quantum wells), where they recombine radiatively. |
| Hardware involved | LED chips (InGaN for UV/blue/green/white, AlGaInP for red/amber, AlGaAs/GaAs for NIR), phosphor (for white), driver (constant current), heat sink, optics (lenses, diffusers). |
| Algorithms / protocols | Strobe timing, PWM or analogue intensity control, trigger synchronisation. |
| Input representation | Forward current I_F (mA to A), pulse width and duty cycle. |
| Output representation | Radiant flux (mW), spectrum (peak λ, FWHM), angular distribution. |
| Interface to next component | Light shaped by the illuminator's geometry (ring, dome, bar…) onto the part. |
| Key engineering parameters | Peak wavelength, FWHM (typ. 15–40 nm for coloured LEDs), forward voltage, max continuous and pulsed current, thermal resistance, lifetime (L70). |
| Selection & configuration | Wavelength for contrast and sensor QE; drive in constant-current mode; overdrive only within the manufacturer's pulse rating. |
| Common misconceptions | "LEDs are monochromatic" — they have a spectral width of tens of nanometres; white LEDs are blue chips plus a broad phosphor. |
| Limitations | Output and wavelength drift with temperature (output falls as junction heats; peak shifts to longer λ); efficiency droop at high current. |
| Troubleshooting | Brightness fading over a shift → thermal; flicker → PWM frequency beating with exposure time; colour shift → junction temperature. |
| Industrial use | Ring lights, bar lights, backlights, domes, coaxial lights, strobe units. |

### Band gap, wavelength and forward voltage

In an LED, the photon energy is roughly the band-gap energy of the active material, so the band gap sets the colour. Because an electron must be lifted across the gap, the **forward voltage** is roughly the band gap expressed in volts plus resistive losses:

| Colour | Material | Peak λ (nm) | E_photon (eV) | Typical V_F (V) |
|---|---|---|---|---|
| UV-A | InGaN | 365 | 3.40 | 3.4–4.0 |
| Blue | InGaN | 450–470 | 2.64–2.76 | 2.8–3.4 |
| Green | InGaN | 520–530 | 2.34–2.38 | 2.8–3.5 |
| Red | AlGaInP | 620–660 | 1.88–2.00 | 1.9–2.4 |
| NIR | AlGaAs/GaAs | 850 | 1.46 | 1.4–1.9 |
| NIR | GaAs | 940 | 1.32 | 1.2–1.6 |

> [!ESTIMATE] Typical values
> The V_F ranges above are representative of common datasheets and vary with current and manufacturer. Always use the actual LED or illuminator datasheet for design.

**Spectral width.** Spontaneous emission from a thermal distribution of carriers produces a spectrum whose width in energy is a few $kT$ (kT ≈ 25.9 meV at 300 K). Converting to wavelength, $\Delta\lambda \approx \lambda^2 \Delta E / (hc)$, so NIR LEDs have wider spectra in nanometres than blue LEDs: typically ~20 nm for blue, ~30–50 nm for 850 nm. This matters when you choose a **bandpass filter**: the filter must pass the LED's whole emission band.

**Efficiency.** Wall-plug efficiency (optical watts out / electrical watts in) for good blue and NIR LEDs can exceed 40–50 %; green LEDs are notably less efficient (the "green gap"). The remainder becomes heat at the junction. Heat reduces output and lifetime, which is why continuous-mode lights are derated and pulsed (strobe) operation allows overdrive.

## Laser versus LED

| Property | LED | Laser diode |
|---|---|---|
| Emission process | Spontaneous | Stimulated (above threshold) |
| Spectral width (FWHM) | ~15–50 nm | < 1 nm (often ≪ 1 nm) |
| Coherence | Very low (no speckle) | High (speckle on rough surfaces) |
| Beam divergence | Wide (tens of degrees), needs diffusers/lenses to shape | Very low; easily formed into lines and dots |
| Power density on target | Moderate | Very high |
| Switching speed | ~µs–sub-µs | ns |
| Eye safety | Generally low risk (IEC 62471 photobiological safety applies) | Classified per IEC 60825-1; can be hazardous |
| Cost per watt | Low | Higher |
| Temperature sensitivity | Output drops, peak λ shifts ~0.1–0.3 nm/K | Wavelength shift ~0.2–0.3 nm/K, mode hops, threshold rises |
| Typical machine vision use | Area illumination of all kinds | Triangulation lines, structured patterns, pointers |

> [!PRINCIPLE] Rule of thumb
> Use **LEDs to illuminate** an area evenly and **lasers to mark** a precise geometric feature (a line, a dot, a pattern) whose position is the measurement.

## Human vision versus camera sensitivity

The human eye in daylight (photopic vision) is most sensitive at **555 nm** and its sensitivity, the CIE luminosity function V(λ), falls to about 1 % of peak near 430 nm and 690 nm. A silicon sensor has a far broader response: modern CMOS sensors typically have peak QE somewhere in the 500–600 nm range and still significant response at 850 nm and beyond, up to the ~1100 nm cut-off.

> [!ESTIMATE] Representative quantum efficiency
> Typical modern global-shutter CMOS (monochrome, no IR-cut filter): peak QE 60–80 % around 500–550 nm, roughly 20–40 % at 850 nm and 5–20 % at 940 nm; NIR-enhanced variants are considerably higher in the NIR. Read the EMVA 1288 data sheet of your actual camera for real numbers.

Consequences:

* **Photometric units lie to cameras.** Lux and lumens weight light by the human V(λ) curve. An 850 nm illuminator has essentially zero lux yet may produce a bright camera image. Specify machine vision lighting in radiometric units (W/m², mW/sr) or simply by camera response.
* **Unwanted NIR in colour cameras.** Colour cameras normally include an IR-cut filter so that NIR does not leak through all three Bayer filters and wash out colour (see [Bayer CFA](/learn/bayer-cfa)).
* **Why NIR helps.** In the NIR, many dyes and printing inks become transparent or uniform, so contrast comes from shape, not colour; ambient room lighting (fluorescent, LED) contains almost no NIR so an NIR light plus an NIR bandpass filter gives excellent ambient immunity; NIR scatters less in thin diffusing layers; and it is invisible to operators (no glare complaints).
* **Why NIR hurts.** Lower QE (need more light), longer absorption depth causes pixel crosstalk and lower MTF, and lenses designed for visible light may focus NIR at a different plane (axial chromatic shift).

## The role of illumination in machine vision

> [!PRINCIPLE] Contrast is engineered, not found
> Software can only amplify differences that exist in the image. The illumination's **geometry** (where light comes from relative to the camera and surface), **wavelength** (which materials absorb or reflect it), **polarisation** and **timing** create the difference between feature and background. Good lighting turns a hard vision problem into a threshold; bad lighting makes it unsolvable at any algorithm complexity.

A useful quantitative definition is the **contrast** between a feature (F) and background (B):

$$
C = \frac{I_F - I_B}{I_F + I_B}
$$

(Michelson contrast, between 0 and 1 for non-negative intensities). What really matters for robust detection is the **contrast-to-noise ratio**:

$$
\text{CNR} = \frac{\lvert I_F - I_B \rvert}{\sigma_{noise}}
$$

which grows with more photons (shot noise falls relative to signal) and with better lighting geometry (larger $I_F - I_B$).

> [!EXAMPLE] Same part, three lighting choices
> A matte black rubber O-ring on a machined aluminium surface. Front ring light: both appear grey-ish with hot spots on the aluminium; contrast is poor and varies with part tilt. Dark-field low-angle light: the aluminium appears dark, the rubber dark, edges sparkle — still poor. Backlight through a transparent fixture: the O-ring is a perfect black silhouette on white; contrast ≈ 1 and the inspection is a simple threshold. Geometry, not algorithm, solved it.

### Troubleshooting checklist rooted in physics

| Symptom | Likely physical cause | First fix |
|---|---|---|
| Image noisy at short exposure | Too few photons (shot-noise limit) | More light, larger aperture, strobe overdrive — not more gain |
| Bright hot spots move as parts tilt | Specular reflection of the source | Diffuse dome, coaxial, or cross-polarisation |
| Colour label invisible in mono camera | Label and background reflect similarly at the light's wavelength | Change LED colour (use complementary colour) |
| Image fine at start of shift, darker later | LED junction heating | Strobe mode, heat sinking, closed-loop intensity |
| Grainy laser line | Speckle from coherence | Larger aperture, blue laser, speckle reducer |
| Result changes with factory lights | Ambient light reaches sensor | Bandpass filter matched to LED, shorter exposure with strobe |

## Summary

* Light is an electromagnetic wave whose energy is delivered in photons of $E = hc/\lambda$; at 550 nm one microjoule holds about 2.77 × 10¹² photons.
* Cameras count photons via the photoelectric effect; shot noise $\sqrt{N}$ is a hard physical limit, so photon budget matters.
* In a medium, light slows to $c/n$, its wavelength shrinks, and dispersion makes n depend on λ (chromatic aberration).
* Silicon responds up to about 1100 nm (1.12 eV band gap); SWIR needs InGaAs (cut-off ~1.7 µm).
* Reflection (Fresnel, 4 % per uncoated glass surface), refraction (Snell), absorption (Beer–Lambert) and scattering (Rayleigh ∝ λ⁻⁴) are the four interactions that create image contrast.
* Specular surfaces need geometry control; Lambertian surfaces look the same from any viewing angle.
* Lasers rely on stimulated emission, population inversion and a resonator, giving narrow spectra, coherence (speckle) and safety classes; LEDs rely on spontaneous emission with tens-of-nm spectra and are the default area light.
* Human photopic sensitivity peaks at 555 nm; silicon is broader and extends into NIR, which can be exploited for colour-independent contrast and ambient immunity.
* Contrast is engineered by illumination geometry, wavelength, polarisation and timing.

## Revision questions

1. Calculate the photon energy (J and eV) and the number of photons per microjoule at 850 nm.
2. Why can a silicon sensor not detect 1550 nm light, and what detector material is used instead?
3. Light at 550 nm enters glass with n = 1.52. What are its speed, frequency and wavelength in the glass?
4. Using Snell's law, find the refraction angle for a 45° ray from air into water (n = 1.33), and the critical angle from water to air.
5. How much light does one uncoated air–glass surface (n = 1.5) reflect at normal incidence?
6. Explain the difference between specular and Lambertian reflection and how each affects lighting choice.
7. Describe population inversion and the role of the optical resonator in a laser.
8. Why does laser light produce speckle and LED light does not?
9. Why does the forward voltage of a blue LED exceed that of a red LED?
10. Give three reasons why NIR illumination is used in machine vision, and two disadvantages.
11. Why are lux values meaningless for specifying an 850 nm illuminator?
12. Explain the statement "contrast is engineered, not found" with an example.
