## Depth maps, XYZ and point clouds

The matcher outputs a **disparity map** $d(u, v)$. Often this is stored as 16-bit fixed point; OpenCV's StereoSGBM, for example, uses 4 fractional bits, so the stored value is $16d$. Conversion to depth uses $Z = f_x B / d$ per pixel, and an invalid disparity (0 or a flag value) means "no depth".

Back-projection to 3D (left rectified camera frame):

$$
Z = \frac{f_x B}{d}, \qquad X = \frac{(u - c_x)\, Z}{f_x}, \qquad Y = \frac{(v - c_y)\, Z}{f_y}
$$

Doing this for every valid pixel gives an **organised point cloud**, one XYZ per pixel in image order, ideal for neighbourhood operations. OpenCV wraps this in a 4×4 reprojection matrix $Q$ (`reprojectImageTo3D`). RealSense outputs depth in "depth units" (e.g. 1 mm or finer, configurable) as `Z16`, and the SDK computes point clouds on the host.

> [!MISCONCEPTION] "Depth = distance from the camera"
> Stereo depth $Z$ is measured **perpendicular to the image plane** (along the optical axis), not along the ray. The Euclidean range is $R = \sqrt{X^2 + Y^2 + Z^2}$. Intel's datasheet makes the same distinction ("the depth pixel value is a measurement from the parallel plane of the imagers and not the absolute range"). At the edge of a 90° field of view, $R$ and $Z$ differ by about 40 %.

### Worked example: from disparity to XYZ

> [!ASSUMPTION] Inputs
> Rectified pair with $f_x = f_y = 1400$ px, $c_x = 960$, $c_y = 600$, $B = 120$ mm. Pixel $(u, v) = (1200, 450)$ has disparity $d = 84.0$ px.

> [!CALCULATED] Coordinates
> $Z = 1400 \times 120 / 84 = 2000$ mm.
> $X = (1200 - 960) \times 2000 / 1400 = 342.9$ mm.
> $Y = (450 - 600) \times 2000 / 1400 = -214.3$ mm.
> Range $R = \sqrt{342.9^2 + 214.3^2 + 2000^2} \approx 2040.5$ mm.

## Depth uncertainty: why error grows with Z²

### Derivation

Start from $Z = f B / d$ and differentiate with respect to $d$:

$$
\frac{\partial Z}{\partial d} = -\frac{f B}{d^2}
$$

Substitute $d = fB/Z$:

$$
\frac{\partial Z}{\partial d} = -\frac{fB}{(fB/Z)^2} = -\frac{Z^2}{fB}
$$

So a disparity error $\Delta d$ produces a depth error

$$
\Delta Z \approx \frac{Z^2}{f B}\, \Delta d
$$

> [!PRINCIPLE] The three levers
> - **Quadratic in Z**: doubling the distance quadruples the error. A relative error $\Delta Z / Z = Z \Delta d / (fB)$ grows linearly with $Z$.
> - **Inverse in f·B**: a longer baseline or more pixels across the FOV improves accuracy, at the cost of a larger minimum distance, more occlusion and bigger hardware.
> - **Linear in Δd**: subpixel matching quality (texture, SNR, calibration) directly scales the error.
>
> Intel's tuning guidance uses exactly this form: depth RMS error = distance² × subpixel RMS / (focal length in pixels × baseline).

Because $\Delta d$ is roughly constant across depth for a given texture and SNR, stereo noise is "flat" in disparity space and grows quadratically in metric space. That is why filtering is best done in disparity space.

### Worked example: a 120 mm baseline industrial stereo camera

> [!ASSUMPTION] Inputs
> $f = 1400$ px, $B = 120$ mm, subpixel RMS $\Delta d = 0.1$ px (assumed good texture).

> [!CALCULATED] Depth RMS error
> $fB = 1400 \times 120 = 168{,}000$ px·mm.
> At $Z = 500$ mm: $\Delta Z = 500^2 \times 0.1 / 168{,}000 = 0.149$ mm.
> At $Z = 1000$ mm: $1000^2 \times 0.1/168{,}000 = 0.595$ mm.
> At $Z = 2000$ mm: $2000^2 \times 0.1/168{,}000 = 2.38$ mm (0.12 % of Z).

```widget
calc:stereo-depth
```

```widget
calc:stereo-depth-uncertainty
```

### Minimum distance and the disparity search range

$Z_{min} = f B / d_{max}$. With $f = 1400$ px, $B = 120$ mm and $d_{max} = 256$ px: $Z_{min} = 168{,}000/256 = 656$ mm. Objects closer than this produce disparities the matcher never evaluates, and it then returns garbage or nothing. The cures are a shorter baseline, a lower resolution (smaller $f_{px}$), a larger search range (more compute), or a **disparity shift** (offset the search window, which adds a maximum distance).
