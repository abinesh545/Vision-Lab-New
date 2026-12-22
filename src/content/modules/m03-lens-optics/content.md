A machine vision lens has one job: to map every point of the object plane onto a corresponding point of the sensor plane, sharply, with the correct scale and with as much light as possible. This chapter explains how that mapping works physically — from refraction at a single glass surface to the multi-element, focusable, aperture-controlled assemblies used in industry — and how the lens's limits (depth of field, diffraction, aberrations, distortion, vignetting, MTF) translate into pixel-level effects that your software sees.

> [!PRINCIPLE] What a lens really does
> A lens converts the **direction** of rays leaving an object point into a **position** on the sensor. All rays from one object point that pass through the aperture are bent so that they reconverge at one image point. Every imperfection of the lens is a failure to make them reconverge exactly, or to put the point at exactly the right position.

## Lenses and refraction

A lens is a piece of glass (or polymer) with curved surfaces. At each surface, light refracts according to Snell's law ($n_1\sin\theta_1 = n_2\sin\theta_2$, see [light fundamentals](/learn/light-fundamentals)). Because the surface is curved, rays hitting different heights meet the surface at different angles and are bent by different amounts.

* A **convex (converging, positive) lens** is thicker at the centre. Parallel rays converge to a real focal point behind it. Positive focal length.
* A **concave (diverging, negative) lens** is thicker at the edge. Parallel rays diverge as if from a virtual focal point in front of it. Negative focal length.

Real lenses combine positive and negative elements of different glasses to cancel each other's aberrations; a typical fixed-focal-length machine vision lens has 5–10 elements in several groups.

The focal length of a single thin lens in air follows the **lensmaker's equation**:

$$
\frac{1}{f} = (n-1)\left(\frac{1}{R_1} - \frac{1}{R_2}\right)
$$

where $R_1$, $R_2$ are the surface radii (positive if the centre of curvature lies to the right of the surface). Since $n$ depends on wavelength, so does $f$ — the root of chromatic aberration.

> [!EXAMPLE] Lensmaker's equation
> A biconvex N-BK7 lens, $R_1 = +50$ mm, $R_2 = -50$ mm, $n = 1.517$ at 587.6 nm:
> $1/f = 0.517 \times (1/50 + 1/50) = 0.517 \times 0.04 = 0.02068\ \text{mm}^{-1}$ → $f = 48.4$ mm.
> At 486 nm (blue), $n \approx 1.522$ → $f = 47.9$ mm: half a millimetre of axial chromatic focus shift for a single element.

## Optical axis, centre, focal points and planes

```widget
diagram:m03-thin-lens
```

### Engineering dossier: the imaging lens

| Aspect | Detail |
|---|---|
| What is it? | A centred system of refracting elements that forms a real image of the object plane on the sensor. |
| Why is it needed? | Without a lens every pixel would receive light from the whole scene; the lens creates the point-to-point correspondence. |
| Physical / mathematical principle | Refraction (Snell), paraxial (Gaussian) optics, thin-lens equation, wave optics for diffraction. |
| Internal operation | Groups of positive and negative elements bend ray bundles; an iris limits the bundle; a focus mechanism moves elements to set image distance. |
| Hardware involved | Glass elements with AR coatings, barrel, iris diaphragm, focus helicoid, mount (C, CS, M12, F, M42…), locking screws. |
| Algorithms / protocols | Camera calibration (pinhole + distortion model), distortion correction, MTF measurement (ISO 12233 slanted edge). |
| Input representation | Light field leaving the object (positions and directions). |
| Output representation | Irradiance distribution on the sensor plane (the optical image). |
| Interface to next component | Image plane must coincide with the sensor surface (flange focal distance) and the image circle must cover the sensor. |
| Key engineering parameters | Focal length, F-number, image circle, MOD, magnification range, MTF, distortion, telecentricity, transmission spectrum. |
| Selection & configuration | See [lens specifications](/learn/lens-specifications) and [calculations](/learn/optical-calculations). |
| Common misconceptions | "Focal length is the distance from the lens to the sensor" (only for objects at infinity and only from the rear principal plane). |
| Limitations | Diffraction, aberrations, finite depth of field, distortion, vignetting. |
| Troubleshooting | Soft images → focus, aperture, MTF; corner softness → field curvature, tilt, image circle; scale errors → distortion, perspective. |
| Industrial use | Every camera system. |

Definitions (for a rotationally symmetric system):

* **Optical axis** — the line through the centres of curvature of all surfaces; the axis of symmetry.
* **Optical centre** — for a thin lens, the point on the axis through which rays pass undeviated. In a thick lens this role is taken by the **nodal points** (which in air coincide with the principal points).
* **Front and rear focal points F and F′** — rays parallel to the axis on one side converge to (or appear to diverge from) the focal point on the other.
* **Focal planes** — planes perpendicular to the axis through F and F′. Parallel rays at an angle focus to a point in the focal plane, offset from the axis: an object at infinity images onto the rear focal plane.
* **Principal planes H and H′** — the planes from which the focal lengths are measured in a thick lens (next section).
* **Image plane** — the plane where the image of the current object plane is sharp. **Sensor plane** — where the sensor actually is. Focusing means making them coincide.

### Real, inverted image formation

For an object farther than $f$ from a positive lens, the three construction rays in the diagram converge to a **real** image (light really arrives there; a sensor placed there records it) that is **inverted** (upside down and left-right reversed). Camera firmware or the driver usually flips nothing: the sensor's readout order together with the inversion gives an upright picture on screen when the camera is mounted the "right way up". If you mount a camera rotated by 180°, use the sensor's `ReverseX`/`ReverseY` features rather than rotating in software.
