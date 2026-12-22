A lens barrel or catalogue line such as **"OPT 12 mm 1:1.8 C 2/3-inch 5 MP"** compresses a whole optical design into a handful of tokens. Each token is a promise about one physical property — and each hides assumptions the engineer must unpack before relying on it. This chapter decodes the label token by token, using the physics from [lens optics](/learn/lens-optics), then builds a systematic lens-selection method and explains why the "megapixel" rating alone cannot tell you whether a lens is fit for measurement.

> [!NOTE] The case-study lens
> The label matches the **OPT Machine Vision OPT-C1218-5M**, a 5 MP fixed-focal-length C-mount lens. Where this chapter quotes its data, the source and verification status are stated explicitly. Other manufacturers' 12 mm f/1.8 2/3″ 5 MP lenses (Computar, Fujinon, Ricoh/Kowa…) follow the same labelling logic.

## Decoding the label

| Token | Meaning | Physical quantity | Where it matters |
|---|---|---|---|
| OPT | Manufacturer (OPT Machine Vision) | — | Datasheet source, support, MTF data availability |
| 12 mm | Nominal (paraxial) focal length | $f$ | FOV, magnification, working distance |
| 1:1.8 | Maximum aperture ratio $D/f = 1/1.8$, i.e. f/1.8 | Minimum F-number $N_{min}$ | Light gathering, DOF, diffraction, aberrations wide open |
| C | C-mount thread and flange focal distance | 1″-32 UN, 17.526 mm | Mechanical and focus compatibility with the camera |
| 2/3-inch | Largest sensor format the image circle is designed to cover | Image circle ≈ 11 mm diameter | Vignetting, corner sharpness |
| 5 MP | Resolution class: designed to resolve detail at the pixel pitch of typical 5 MP sensors of that format | Lens MTF at a frequency near sensor Nyquist | Whether the lens can feed enough contrast to the pixels |

What is **not** on the label: minimum object distance, distortion, MTF curves, relative illumination, wavelength range, telecentricity, focus mechanism, mechanical dimensions, filter thread. You must get these from the datasheet.

## Focal length

### Engineering dossier: focal length specification

| Aspect | Detail |
|---|---|
| What is it? | The distance from the rear principal plane to the image of an object at infinity. A 12 mm lens maps a field angle θ to image height $h' = f\tan\theta$ (for a distortion-free lens). |
| Why is it needed? | Together with sensor size it sets the angle of view; together with distance it sets the magnification. |
| Physical / mathematical principle | Thin/thick lens equations; $m \approx f/(u - f)$. |
| Internal operation | Fixed by the optical design; "nominal" values are rounded (a "12 mm" lens may be 12.0–12.5 mm). |
| Hardware involved | Fixed focal (FFL), varifocal (adjustable f, refocus needed), zoom (parfocal) lenses. |
| Algorithms / protocols | Calibration recovers the effective focal length in pixels, $f_{px} = f/p$. |
| Input representation | mm. |
| Output representation | Angle of view, magnification at a given distance. |
| Interface to next component | Sensor size (format) and object distance. |
| Key engineering parameters | Nominal f, tolerance (often ±5 %), angle of view per format. |
| Selection & configuration | Compute required f from FOV, distance and sensor size ([calculations](/learn/optical-calculations)), then pick the nearest standard value. |
| Common misconceptions | "A 12 mm lens gives the same FOV on every camera" — the FOV depends on sensor size. |
| Limitations | Nominal value is approximate; effective f changes with focus in internal-focus designs. |
| Troubleshooting | FOV different from prediction → nominal f tolerance, principal plane offset, or wrong sensor dimensions. |
| Industrial use | Choosing a lens from a series (8, 12, 16, 25, 35, 50 mm…). |

**Angle of view.** For sensor dimension $s$ and focal length $f$ (object at infinity):

$$
\text{AOV} = 2\arctan\frac{s}{2f}
$$

> [!CALCULATED] Angle of view of a 12 mm lens
> On a 2/3″ 5 MP sensor (2448 × 2048 px × 3.45 µm = 8.446 × 7.066 mm): horizontal $2\arctan(8.446/24) = 38.8°$.
> On the 1/1.8″ Baumer VCXU.2-57C sensor (2464 × 2048 × 2.74 µm = 6.751 × 5.612 mm): horizontal $2\arctan(6.751/24) = 31.4°$, diagonal $2\arctan(8.779/24) = 40.2°$.
> Same lens, different sensor, different FOV.

## Maximum aperture 1:1.8

"1:1.8" is the ratio of entrance-pupil diameter to focal length at full aperture: $D/f = 1/1.8$, so $N_{min} = 1.8$ and $D = 12/1.8 = 6.67$ mm. The iris can be closed to a maximum F-number — for the OPT-C1218-5M a distributor lists **F1.8–F16**.

What the number implies:

* **Light**: relative to f/4, f/1.8 collects $(4/1.8)^2 = 4.9\times$ more light. Useful for short strobe exposures.
* **DOF**: at f/1.8 the depth of field is $1.8/4 = 0.45\times$ that at f/4.
* **Sharpness**: most lenses are softest wide open (spherical aberration, coma, field curvature). Datasheet MTF is often given at a specific aperture — check which.
* **Diffraction at the other end**: at f/16 the Airy disk at 550 nm is $2.44 \times 0.55 \times 16 = 21.5$ µm — 6 to 8 pixels on a 5 MP sensor. The usable range for a 5 MP camera is typically f/2.8–f/8.

> [!MISCONCEPTION] "f/1.8 means the lens is sharper"
> A larger maximum aperture means more light, not more resolution. A fast lens used wide open is usually less sharp than the same lens at f/4, and much less DOF. Resolution at your working aperture is what counts.
