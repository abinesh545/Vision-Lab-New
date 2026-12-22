
## The 5 MP resolution rating

### What "5 MP" actually claims

A lens has no pixels. "5 MP" is a **marketing class** meaning: *this lens is designed to deliver useful contrast up to roughly the Nyquist frequency of a typical 5 MP sensor of the stated format*. For a 2/3″ 5 MP sensor that means 3.45 µm pixels:

$$
\nu_{Ny} = \frac{1}{2 \times 0.00345\ \text{mm}} = 144.9\ \text{lp/mm}
$$

There is no industry standard defining the MTF value that a "5 MP lens" must reach at that frequency, at which F-number, at which field position or at which wavelength. Two "5 MP" lenses can differ greatly. Treat the MP class as a **first filter**, then compare actual MTF curves.

> [!VERIFIED] OPT-C1218-5M published data (as found on 2026-12-21)
> * Manufacturer page (OPT Machine Vision): "Suitable for 2/3″ image circle and under of sensor", "resolution is up to 140 lp/mm", "Relative distortion is below 0.55 %" — [en.optmv.com OPT-C1218-5M](https://en.optmv.com/content/details75_981.html) (mirrored by distributor [machinevision.co.th](https://machinevision.co.th/shop/products/lens/opt-lenes/c-mount-lens-opt/5-mp-fixed-focal-length-lenses/opt-c1218-5m/)).
> * Distributor Eureca (article 06.23.0022): focal length 12 mm, aperture F1.8–F16, working distance 150 mm – ∞, filter thread M30.5 × 0.5, distortion 0.55 %, weight 0.09 kg, C-mount — [eureca.de OPT 5 MP series](https://www.eureca.de/651-1-OPT_5MP_Fixed_Focal_Length_Lenses_06230022.html).
>
> Sources differ slightly on distortion (one OPT listing states < 0.7 % total distortion). The full datasheet (OPT-C1218-5M-V3.0) could not be read automatically; **confirm all values against the current datasheet before design sign-off**.

> [!ASSUMPTION] Values not verified
> Exact image-circle diameter in mm, MTF curve values at specific frequencies, focus mechanism, mechanical length and back focal length of the OPT-C1218-5M were **not** verified. This chapter assumes an image circle of about 11 mm (nominal 2/3″) and unit focusing.

### What 140 lp/mm means against different pixel sizes

The frequency a lens "resolves" (some low contrast still visible) corresponds to a pixel pitch of $p = 1/(2\nu)$:

$$
p_{matched} = \frac{1}{2 \times 140\ \text{lp/mm}} = 3.57\ \mu\text{m}
$$

| Sensor pixel | Sensor Nyquist | Lens 140 lp/mm vs Nyquist | Interpretation |
|---|---|---|---|
| 5.5 µm | 90.9 lp/mm | Lens 1.54× above Nyquist | Lens comfortably out-resolves the sensor; possible aliasing on periodic textures |
| 3.45 µm (2/3″ 5 MP) | 144.9 lp/mm | ≈ Nyquist | Matched design point; contrast at Nyquist modest |
| 2.74 µm (1/1.8″ IMX548, Baumer VCXU.2-57C) | 182.5 lp/mm | Lens limit below Nyquist | Lens is the limiting element; pixels oversample the optical image |
| 2.2 µm | 227.3 lp/mm | Far below Nyquist | Clearly lens-limited; consider a 10–12 MP-class lens |

> [!WARNING] The case-study camera has smaller pixels than the lens is rated for
> The Baumer VCXU.2-57C has 2.74 µm pixels (Nyquist 182.5 lp/mm). OPT's own description targets 5 MP cameras with 3.45 µm-class pixels. The combination works mechanically and the 1/1.8″ sensor is well inside the 2/3″ image circle, but **the image will be lens-limited**: edges are spread over more pixels and the effective resolution is closer to what ~3.5 µm pixels would deliver. For measurement this is not automatically fatal — oversampled edges can support good sub-pixel interpolation if SNR is high — but it means you should not count on 2.74 µm-level detail. A lens rated for ≤ 2.74 µm pixels (often sold as 10 MP or 12 MP for 1/1.8″–2/3″) is the better match.

### MTF at Nyquist

Ask the vendor for MTF curves at your F-number, wavelength band, and **working distance** (many curves are at infinity or at the lens's nominal WD), for on-axis, ~70 % field and full field, tangential and sagittal. Practical acceptance values:

| Application | Lens MTF at sensor Nyquist (working F-number, used field) |
|---|---|
| Presence/absence, coarse inspection | ≥ 0.1 is often enough |
| Code reading, OCR | ≥ 0.2 |
| Precision edge measurement | ≥ 0.3 across the used field, and uniform across the field |

> [!ESTIMATE] These thresholds
> The table gives common industry guidance rather than a standard. Your actual requirement depends on SNR, edge algorithm and tolerance; validate with a slanted-edge (ISO 12233) measurement on the real system.

## Pixel pitch and sensor compatibility

Compatibility is a checklist, not a single number:

| Check | Rule | 12 mm 2/3″ lens + VCXU.2-57C | Result |
|---|---|---|---|
| Mount | Lens mount = camera mount (or legal adapter) | C on C | ✓ |
| Image circle | Sensor diagonal ≤ image circle | 8.78 mm ≤ ~11 mm | ✓ (uses central 80 %) |
| Pixel pitch | Lens rated for pitch ≤ sensor pitch | Rated for 3.45 µm-class, sensor 2.74 µm | ⚠ lens-limited |
| Chief ray angle | Lens CRA within sensor microlens acceptance | Not published | ? check with vendor if colour shading appears |
| Spectral range | Lens coatings and correction cover your illumination λ | Visible lens; NIR not specified | ? verify if using 850 nm |
| Max protrusion | Lens rear does not hit sensor/filter | Standard C-mount | ✓ (normally) |
| Mechanical | Weight/length OK for mount and vibration | 0.09 kg | ✓ |

> [!VERIFIED] Baumer VCXU.2-57C (camera used in this case study)
> USB 3.0, 5 MP colour, **Sony IMX548** (Pregius S, global shutter), **1/1.8″**, **2464 × 2048 px**, pixel size **2.74 × 2.74 µm**, up to **75 fps**, C-mount — [Baumer product page](https://www.baumer.com/int/en/product-overview/industrial-cameras-image-processing/industrial-cameras/cx-series/vcxg-vcxu-cameras/global-shutter-cameras/vcxu/vcxu-2-57c/p/47305) and [datasheet PDF](https://media.baumer.com/Baumer_VCXU.2-57C_EN_20250722_DS.pdf). An EMVA 1288 summary sheet lists the sensor diagonal as 8.78 mm. Verified from Baumer-published pages as indexed on 2026-12-21; re-check the current datasheet revision.
