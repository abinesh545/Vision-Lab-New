
## Telecentric lenses

```widget
diagram:m03-telecentric
```

### Engineering dossier: telecentric lens

| Aspect | Detail |
|---|---|
| What is it? | A lens whose chief rays are parallel to the optical axis in object space (object-side telecentric) or in both object and image space (bi-telecentric). |
| Why is it needed? | With a conventional lens, magnification depends on object distance, so height variations, part tilt or vibration change the measured size. Telecentricity makes magnification (nearly) independent of distance. |
| Physical / mathematical principle | The aperture stop is placed at the rear focal point of the front group, so the entrance pupil is at infinity; only rays parallel to the axis pass the stop centre. |
| Internal operation | Large front group (≥ FOV), stop at its focal point, rear group re-images onto the sensor. Bi-telecentric: rear group also telecentric, so sensor position errors do not change scale either. |
| Hardware involved | Telecentric lenses (fixed magnification, e.g. 0.1×–4×), collimated backlights, coaxial illumination ports. |
| Algorithms / protocols | Affine (orthographic) camera model instead of pinhole; simple scale + distortion calibration. |
| Input representation | Object within a fixed FOV and telecentric depth. |
| Output representation | Orthographic image: no perspective, constant scale. |
| Interface to next component | Fixed magnification and working distance: the mechanical layout must match. |
| Key engineering parameters | Magnification, FOV, working distance, telecentric slope (e.g. < 0.1°), distortion (often < 0.1 %), working F-number (often large → diffraction), DOF. |
| Selection & configuration | Front lens diameter ≥ FOV diagonal; check working N vs pixel size; pair with collimated backlight for edges. |
| Common misconceptions | "Telecentric lenses have infinite depth of field" — scale is constant over depth, but sharpness still falls off with defocus. |
| Limitations | Large, heavy, expensive; FOV limited to front-lens size; fixed magnification; light-hungry. |
| Troubleshooting | Residual scale change with height → check telecentric slope spec and that WD is nominal; soft image → defocus or diffraction at high $N_w$. |
| Industrial use | Precision gauging of shafts, springs, connectors, stamped parts; bore inspection; any measurement where part height varies. |

### Quantifying perspective error

For a conventional (entocentric) lens, the image of a feature at lateral distance $x$ from the axis moves when the object moves axially by $\Delta z$:

$$
\Delta x_{obj} \approx x \cdot \frac{\Delta z}{u_{EP}}
$$

where $u_{EP}$ is the distance from the object to the entrance pupil. For a telecentric lens with residual telecentric slope $\theta_t$:

$$
\Delta x_{obj} \approx \Delta z \cdot \tan\theta_t
$$

> [!CALCULATED] Entocentric vs telecentric for 0.1 mm height variation
> Entocentric, $u_{EP} \approx 44$ mm, feature at $x = 7.5$ mm from axis: $\Delta x = 7.5 \times 0.1/44 = 0.017$ mm $= 17$ µm.
> Telecentric with slope 0.1°: $\Delta x = 0.1\ \text{mm} \times \tan 0.1° = 0.1 \times 0.001745 = 0.000175$ mm $= 0.17$ µm.
> A factor of ~100 improvement — which is why micrometre-level gauging of parts with height variation uses telecentric lenses.

## Troubleshooting optics

| Symptom | Likely optical cause | Check / fix |
|---|---|---|
| Whole image soft | Defocus; wide-open aberrations; diffraction at small aperture | Refocus with live sharpness metric; try 1–2 stops from maximum; keep Airy ≤ 2–3 px |
| Centre sharp, corners soft | Field curvature, sensor tilt, image circle too small, lens decentred | Focus at ~70 % field; check flange seating; compare four corners |
| One side soft | Sensor or lens tilt | Shim/replace adapter; check mount |
| Scale changes after maintenance | Focus ring moved (breathing), WD changed | Lock screws; recalibrate |
| Measured size depends on part height | Perspective (entocentric lens) | Telecentric lens or fixed height reference |
| Colour fringes at edges | Lateral chromatic aberration | Monochromatic illumination |
| Dark corners | Vignetting, image circle < sensor diagonal | Stop down, flat-field, lens for larger format |
| Ghosts, low contrast | Flare from bright sources, missing AR, dirty optics | Hood, clean, block stray light |

## Summary

* A lens maps object points to image points by refraction; the thin-lens equation $1/f = 1/u + 1/v$ (real-is-positive convention) with $m = v/u$ gives the first-order geometry; thick lenses use principal planes, so datasheet working distance ≠ $u$.
* Focusing increases $v$ (unit, internal or floating focusing); the travel limit sets the MOD; extension tubes allow closer focus; refocusing changes scale (breathing) and invalidates calibration.
* The F-number $N = f/D$ controls light (∝ 1/N²), depth of field (∝ N), aberrations and diffraction; the working F-number is $N(1+m)$.
* DOF ≈ $2Nc(1+m)/m^2$; depth of focus ≈ $2N_w c$ — sensor positioning tolerances are tens of micrometres.
* The Airy disk ($2.44\lambda N_w$) and cut-off ($1/\lambda N_w$) limit resolution; Nyquist is $1/(2p)$: 145 lp/mm at 3.45 µm, 182.5 lp/mm at 2.74 µm.
* MTF describes contrast versus spatial frequency; system MTF is the product of lens, pixel and motion MTFs.
* Aberrations (spherical, coma, astigmatism, field curvature, chromatic) blur; distortion moves points and must be calibrated (Brown–Conrady); vignetting combines cos⁴, mechanical and optical effects.
* Telecentric lenses make magnification independent of object distance, the basis of precision gauging.

## Revision questions

1. State the thin-lens equation and the sign convention used. Compute $v$ and $m$ for $f = 16$ mm and $u = 200$ mm.
2. Why is the datasheet working distance not equal to the object distance $u$ in the thin-lens equation?
3. Using Newton's form, how far must a 25 mm lens move to refocus from infinity to 250 mm (object distance)?
4. Explain unit focusing, internal focusing and focus breathing, and the consequence for a calibrated system.
5. Define F-number, entrance pupil and working F-number. What is $N_w$ for f/2.8 at $m = 0.5$?
6. Derive the approximate depth-of-field formula and compute DOF for $N = 5.6$, $c = 7$ µm, $m = 0.2$.
7. Compute the Airy disk diameter at 450 nm and 850 nm for $N_w = 8$. Compare with a 3.45 µm pixel.
8. What is the Nyquist frequency of a 2.2 µm pixel sensor, and what does MTF at Nyquist tell you?
9. Distinguish axial and lateral chromatic aberration and give a practical remedy.
10. Write the Brown–Conrady model and explain which coefficients capture barrel distortion and decentering.
11. What three mechanisms cause vignetting? What is the cos⁴ factor at 25°?
12. Quantify the perspective error for a 0.2 mm height change at 10 mm off-axis with an entocentric lens at $u_{EP} = 100$ mm, and with a telecentric lens of 0.05° slope.
