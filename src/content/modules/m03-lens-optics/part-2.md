
## Thin-lens and thick-lens models

### The thin-lens equation and sign convention

> [!ASSUMPTION] Sign convention used throughout VisionLab
> Real-is-positive convention: the object distance $u$ (object to lens) and image distance $v$ (lens to image) are **positive** for a real object in front of the lens and a real image behind it. A converging lens has $f > 0$. Lateral magnification is $m = -v/u$; the minus sign records that the image is inverted. In engineering calculations we usually quote the magnitude $\lvert m \rvert = v/u$ and simply call it $m$.

$$
\frac{1}{f} = \frac{1}{u} + \frac{1}{v}
\qquad
m = -\frac{v}{u}
$$

(The Cartesian convention used in many physics texts writes $1/f = 1/v - 1/u$ with $u$ negative for a real object. Both give the same physical answer; never mix them inside one calculation.)

Useful rearrangements, with $m$ as the magnitude:

$$
v = f(1+m), \qquad u = f\left(1+\frac{1}{m}\right), \qquad u + v = f\left(2 + m + \frac{1}{m}\right)
$$

The total object-to-image distance (track length) $u+v$ has a minimum of $4f$ at $m = 1$.

> [!CALCULATED] Worked example: 12 mm lens focused at 150 mm
> $f = 12$ mm, $u = 150$ mm.
> $1/v = 1/12 - 1/150 = 0.083333 - 0.006667 = 0.076667\ \text{mm}^{-1}$ → $v = 13.043$ mm.
> $m = v/u = 13.043/150 = 0.0870$.
> The sensor must be 1.043 mm farther from the rear principal plane than for infinity focus ($v - f$).

### Newton's form

Measuring distances from the focal points instead ($x = u - f$, $x' = v - f$):

$$
x \cdot x' = f^2 \qquad m = \frac{f}{x} = \frac{x'}{f}
$$

This form is the cleanest way to compute **focus travel**: the image moves by $x' = f^2/x$ behind the rear focal point. For the 12 mm lens at 150 mm: $x = 138$ mm, $x' = 144/138 = 1.043$ mm — the same result.

### Thick lenses and principal planes

Real lenses are thick, multi-element systems. Gaussian optics shows that any such system (paraxially) behaves like a thin lens **if** object distances are measured from the front principal plane H and image distances from the rear principal plane H′. Between H and H′ rays are "transferred" parallel to the axis. The planes can lie inside the lens, outside it, or even in crossed order (common in wide-angle retrofocus designs, where H′ lies behind the last element so that there is room for the mount).

Consequences for practitioners:

* **"Working distance" on a datasheet is not $u$.** It is measured from the front mechanical edge of the lens (or the front of the filter thread). $u = WD + \delta$, where $\delta$ is the distance from the front vertex to H — unknown unless the manufacturer publishes it. For short distances this offset matters a great deal.
* **Back focal length** (last glass surface to focal point) and **flange focal distance** (mount flange to focal plane, 17.526 mm for C-mount) are mechanical quantities; neither equals $f$.
* For accurate geometry, use the **pinhole camera model** calibrated from images (focal length in pixels, principal point, distortion) instead of datasheet values (see [CV algorithms](/learn/cv-algorithms)).

## Focusing mechanism

To focus on a nearer object, $v$ must increase. Lenses do this in two main ways.

### Unit focusing

The whole optical assembly moves forward along a helicoid thread relative to the mount. All elements keep their spacing, so the optical design is unchanged; only $v$ grows. This is the norm for fixed-focal-length machine vision lenses. The available helicoid travel defines the **minimum object distance (MOD)**.

> [!EXAMPLE] Why MOD exists
> A 12 mm lens with 1.1 mm of focus travel can focus down to $x = f^2/x' = 144/1.1 = 131$ mm from the front focal point, i.e. $u \approx 143$ mm. To focus closer you must add **extension** between lens and camera: a 5 mm extension tube gives $x' \ge 5$ mm → $x \le 144/5 = 28.8$ mm, $u \approx 40.8$ mm, $m = f/x \approx 0.42$. With extension, infinity focus is no longer possible.

### Floating and internal focusing

* **Internal (inner) focusing**: only one inner group moves; the front element and barrel length stay fixed. Faster focusing, sealed front, but the effective focal length changes with focus distance.
* **Floating elements**: two or more groups move by different amounts. Used in macro and high-end lenses to keep aberrations (especially field curvature and spherical aberration) corrected over a wide range of distances.
* **Liquid lenses**: an electrically controlled liquid interface changes curvature in milliseconds, giving autofocus with no moving parts; they add a small focal-power change in front of a fixed lens.

### Focus breathing

**Focus breathing** is the change of image scale (field of view) when focus is adjusted. With unit focusing $m = f/x$ changes directly with object distance, and with internal focusing the focal length itself changes. For measurement this has a clear consequence: **every refocus changes the mm-per-pixel scale and invalidates the calibration.** Lock the focus ring (set screw) after calibration, and recalibrate after any refocus. Telecentric and specially designed "non-breathing" lenses minimise the effect.
