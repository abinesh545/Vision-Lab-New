
## Optical magnification

Optical (primary) magnification is the ratio of image size to object size:

$$
m = \frac{h'}{h} = \frac{v}{u} = \frac{\text{sensor dimension}}{\text{FOV dimension}}
$$

It is a property of the lens and distances, independent of the pixel count. Pixel-level scale follows from it: an object-space pixel is $p_{obj} = p / m$, where $p$ is the pixel pitch. Do not confuse this with the "magnification" of an image on a monitor (which depends on screen size). The [calculations module](/learn/optical-calculations) works this through numerically.

## Experiment with the optical bench

The simulation below lets you move the object, change focal length and aperture, and watch the image distance, magnification, blur and depth of field respond. Try: (1) move the object toward 2f and observe $m \to 1$; (2) inside f, see the image become virtual; (3) stop down and observe the blur circle shrink.

```widget
sim:optical-bench
```

## Diffraction and the Airy disk

Even a perfect lens cannot focus light to a point. Light passing through a circular aperture diffracts, and the image of a point is the **Airy pattern**: a bright central disc surrounded by faint rings. The diameter of the central disc to the first dark ring is

$$
d_{Airy} = 2.44\,\lambda\,N_w
$$

and the incoherent **cut-off frequency** beyond which a perfect lens transfers no contrast at all is

$$
\nu_c = \frac{1}{\lambda\,N_w}
$$

> [!CALCULATED] Airy disk and cut-off at 550 nm
>
> | $N_w$ | Airy diameter (µm) | Cut-off (lp/mm) | Diffraction MTF at 145 lp/mm | at 182.5 lp/mm |
> |---|---|---|---|---|
> | 1.8 | 2.42 | 1010 | 0.82 | 0.77 |
> | 2.8 | 3.76 | 649 | 0.72 | 0.65 |
> | 4 | 5.37 | 455 | 0.60 | 0.50 |
> | 5.6 | 7.52 | 325 | 0.45 | 0.32 |
> | 8 | 10.74 | 227 | 0.25 | 0.10 |
> | 11 | 14.76 | 165 | 0.05 | 0 |
>
> 145 lp/mm and 182.5 lp/mm are the Nyquist frequencies of 3.45 µm and 2.74 µm pixels. Values are for an aberration-free lens: $\text{MTF}(\nu) = \frac{2}{\pi}\left(\varphi - \cos\varphi\sin\varphi\right)$, $\varphi = \arccos(\nu/\nu_c)$. A real lens is always lower.

The lesson: for small pixels, **diffraction sets a hard limit on how far you can stop down**. A practical rule is to keep the Airy diameter below about 2–3 pixel pitches; for 2.74 µm pixels that means $N_w \lesssim 4$–$6$ at 550 nm. Blue light (450 nm) shrinks the Airy disk by 18 %; NIR (850 nm) enlarges it by 55 %.

## MTF and spatial frequency

### Engineering dossier: modulation transfer function

| Aspect | Detail |
|---|---|
| What is it? | The MTF gives, for each spatial frequency (line pairs per mm), the fraction of object contrast that survives in the image. |
| Why is it needed? | "Resolution" as a single number hides how much contrast remains for fine detail; edge-based measurements depend on that contrast. |
| Physical / mathematical principle | The image is the object convolved with the point spread function (PSF); MTF = magnitude of the Fourier transform of the PSF, normalised to 1 at zero frequency. |
| Internal operation | Aberrations and diffraction broaden the PSF → MTF falls with frequency. System MTF = lens MTF × sensor (pixel aperture) MTF × other factors (motion, vibration, processing). |
| Hardware involved | MTF benches, slanted-edge or Siemens-star targets. |
| Algorithms / protocols | ISO 12233 slanted-edge method (edge spread → line spread → FFT). |
| Input representation | Sinusoidal or bar patterns, or an edge, at known frequencies. |
| Output representation | MTF curves vs. frequency for several field heights and both sagittal and tangential orientations. |
| Interface to next component | Pixel sampling: content above Nyquist aliases. |
| Key engineering parameters | MTF at Nyquist, MTF50 (frequency where contrast is 50 %), field dependence, wavelength and F-number used for the curve. |
| Selection & configuration | For measurement, aim for lens MTF at sensor Nyquist ≥ ~0.2–0.3 over the used field at the working F-number. |
| Common misconceptions | "Lens resolves 140 lp/mm, so details of 1/140 mm are measured" — at its limit contrast may be ~10 %, useless for sub-pixel edges. |
| Limitations | MTF curves are for specific λ, N, distance; rarely given at your magnification. |
| Troubleshooting | Lower contrast at edges of field → field-dependent MTF, tilt, or field curvature; asymmetric blur → decentration. |
| Industrial use | Lens qualification, acceptance testing, comparing lens candidates. |

### Line pairs per millimetre and Nyquist

A **line pair** is one dark plus one bright line. To sample it a sensor needs at least two pixels per line pair, so the sensor's **Nyquist frequency** is

$$
\nu_{Ny} = \frac{1}{2p}
$$

> [!CALCULATED] Nyquist frequencies
> $p = 3.45$ µm: $\nu_{Ny} = 1/(2 \times 0.00345\ \text{mm}) = 144.9$ lp/mm.
> $p = 2.74$ µm: $1/(2 \times 0.00274) = 182.5$ lp/mm.
> $p = 5.5$ µm: 90.9 lp/mm.

Above Nyquist, fine periodic detail **aliases** (appears as false, coarser patterns such as moiré). A lens with little MTF above Nyquist acts as a natural anti-aliasing filter; a lens that is much sharper than the sensor can cause moiré on periodic textures. Conversely, a lens much weaker than the sensor wastes pixels: you pay for 5 MP but the image carries the information of fewer.

The pixel itself, as an area detector of width $p$, has its own MTF: $\lvert\text{sinc}(\pi p \nu)\rvert$, which is 0.64 at Nyquist (100 % fill factor). **System MTF** = lens × pixel × motion × electronics; at Nyquist a good system typically retains 0.1–0.3.

> [!MISCONCEPTION] "Resolution = number of pixels"
> Pixel count sets the sampling grid; the lens MTF (and diffraction) sets how much detail reaches it. A 5 MP sensor behind a lens with MTF 0.05 at Nyquist delivers an image whose fine detail is essentially gone, regardless of pixel count.
