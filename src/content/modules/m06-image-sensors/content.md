An industrial camera is, at its core, a very precise **photon counter**. Everything you later see in software — a `Mono12` buffer, a histogram, a measured edge position — is the end of a physical chain that starts with a photon striking silicon. This chapter follows that chain step by step: photon → electron → stored charge → voltage → amplified voltage, ready for the analog-to-digital converter covered in [Analog-to-Digital Conversion](/learn/adc).

If you understand this chain, you can answer questions that otherwise feel like magic: why a longer exposure helps at low light but not in bright light, why "more gain" makes the image brighter yet not better, why two cameras with the same resolution behave completely differently in a dim inspection cell, and why a moving conveyor appears skewed with one sensor and not with another.

```widget
diagram:m06-pixel-4t
```

## The physical journey from photon to signal

The complete signal chain inside one pixel and its readout circuitry is:

| Step | Physical quantity | Unit | Where it happens |
|---|---|---|---|
| 1. Light arrives | photon flux | photons / (µm²·s) | lens image plane |
| 2. Focusing into the pixel | photons collected | photons | microlens |
| 3. Colour selection (optional) | photons transmitted | photons | colour filter (see [Colour Filter Arrays](/learn/bayer-cfa)) |
| 4. Absorption | electron–hole pairs | e⁻ | silicon photodiode depletion region |
| 5. Integration | accumulated charge | e⁻ (C) | photodiode potential well |
| 6. Transfer | charge packet | e⁻ | transfer gate (CMOS) / shift registers (CCD) |
| 7. Charge-to-voltage | voltage step | V (µV/e⁻) | floating diffusion |
| 8. Buffering | voltage | V | source follower / output amplifier |
| 9. Amplification | voltage | V | programmable-gain amplifier (PGA) |
| 10. Digitisation | digital number | DN | ADC |

Each step has its own gain and its own noise source. A good sensor engineer can point at every row of this table and say "this is where the signal is lost" or "this is where noise enters".

> [!PRINCIPLE] Linearity of the photon-transfer chain
> For a linear sensor the mean output is $\mu_y = \mu_{y,dark} + K\,\eta\,\mu_p$ — in plain words: mean digital value = dark offset + system gain × quantum efficiency × mean photons. The EMVA 1288 standard is built entirely on this linear model, which is why it can characterise any camera with a uniform light source and a set of exposure times.

## The photoelectric effect in silicon

### Engineering dossier: photon-to-electron conversion

| Aspect | Detail |
|---|---|
| What is it? | The *internal* photoelectric effect: an absorbed photon lifts an electron from the valence band to the conduction band of silicon, creating a mobile electron–hole pair. |
| Why is it needed? | It is the only step that converts light into something an electronic circuit can count. |
| Physical / mathematical principle | $E = h\nu = hc/\lambda$. Absorption requires $E > E_g$; for crystalline silicon $E_g \approx 1.12$ eV at 300 K. |
| Internal operation | The photon is absorbed at a depth that depends on wavelength; the electric field of the depletion region separates the pair; the electron is collected in the photodiode well. |
| Hardware involved | Silicon epitaxial layer, p-n junction, depletion region. |
| Algorithms / protocols | None — pure physics. Characterised by EMVA 1288 quantum efficiency measurement. |
| Input representation | Photons (count, wavelength). |
| Output representation | Electrons (count). |
| Interface to next component | Charge accumulates in the photodiode's potential well. |
| Key engineering parameters | Quantum efficiency $\eta(\lambda)$, cut-off wavelength, absorption depth. |
| Selection & configuration | Pick a sensor whose QE curve peaks at your illumination wavelength (e.g. 450 nm blue, 525 nm green, 850 nm NIR LEDs). |
| Common misconceptions | "One photon gives one electron always." No — QE < 1, and photons with $E < E_g$ produce nothing. |
| Limitations | Silicon is nearly blind beyond ≈ 1,100 nm; NIR photons are absorbed deep and often lost or cause crosstalk. |
| Troubleshooting | Weak response under 850–940 nm illumination → check QE curve; consider NIR-enhanced (thicker epi) sensors. |
| Industrial use | Choosing illumination wavelength to match sensor QE is one of the cheapest ways to gain SNR. |

A photon's energy is

$$
E = h\nu = \frac{hc}{\lambda} \quad\Rightarrow\quad E[\text{eV}] \approx \frac{1240}{\lambda[\text{nm}]}
$$

> [!CALCULATED] Which photons can silicon detect?
> * Green, 550 nm: $E = 1240/550 = 2.25$ eV > 1.12 eV → absorbed, creates one electron–hole pair.
> * Cut-off: $\lambda_c = 1240/1.12 \approx 1107$ nm. Beyond this, silicon is transparent.
> * In the visible range one absorbed photon produces **at most one** electron. (Only high-energy photons, e.g. X-ray or deep UV, create multiple pairs — about one pair per 3.6 eV.)

Absorption depth matters as much as the band gap. Blue light is absorbed within a fraction of a micrometre of the surface; red and NIR photons travel several micrometres (NIR: tens of µm) before being absorbed. A photodiode that is only a few µm deep therefore loses a large fraction of NIR photons — the physical reason why QE drops at long wavelengths even though $E > E_g$.

## The photodiode and the pinned photodiode

### Engineering dossier: photodiode

| Aspect | Detail |
|---|---|
| What is it? | A reverse-biased p-n junction whose depletion region collects photo-generated electrons. |
| Why is it needed? | Separates and stores the electrons before they recombine. |
| Physical / mathematical principle | The built-in field of the depletion region sweeps electrons to the n-side; stored charge $Q = N_e \cdot q$. |
| Internal operation | Reset → integration (well fills) → transfer/readout. |
| Hardware involved | n-well in p-epi; in modern sensors a **pinned** photodiode (p⁺ surface layer over the n region). |
| Algorithms / protocols | Correlated double sampling (CDS) exploits the complete charge transfer of the pinned photodiode. |
| Input representation | Electron–hole pairs. |
| Output representation | Stored charge packet. |
| Interface to next component | Transfer gate → floating diffusion. |
| Key engineering parameters | Full well capacity (FWC), dark current, image lag, capacitance. |
| Selection & configuration | Larger pixels generally store more charge (higher FWC) and collect more light per pixel. |
| Common misconceptions | "Bigger well = more sensitive." No — sensitivity is QE × area; FWC sets the *bright* end of dynamic range. |
| Limitations | Finite well (saturation), dark current from surface/bulk defects. |
| Troubleshooting | "Ghost" of the previous frame (image lag) → incomplete transfer, typical of non-pinned designs or very short transfer pulses. |
| Industrial use | Pinned photodiode + 4T pixel is the basis of virtually every modern machine-vision CMOS sensor. |

The **pinned photodiode (PPD)** adds a heavily doped p⁺ layer on the silicon surface. This does two things:

1. It keeps the surface — full of crystal-lattice defects at the Si/SiO₂ interface — away from the depleted charge-storage region, which **greatly reduces dark current**.
2. It fixes ("pins") the potential so the photodiode can be **completely emptied** through the transfer gate. Complete transfer means no residual charge, so the reset noise ($kTC$ noise) of the photodiode itself disappears, and CDS can remove the floating-diffusion reset noise.

> [!NOTE] Further reading
> E. R. Fossum and D. B. Hondongwa, "A Review of the Pinned Photodiode for CCD and CMOS Image Sensors", IEEE J. Electron Devices Society, 2014 — a highly readable history and device explanation.

### Charge accumulation and full well capacity

During exposure (integration) the number of collected electrons grows linearly with the number of photons:

$$
\mu_e = \eta \cdot \mu_p, \qquad \mu_p = \frac{E \, A \, t_{exp}\,\lambda}{h c}
$$

where $E$ is irradiance at the pixel (W/m²), $A$ the pixel area and $t_{exp}$ the exposure time. When the well is full, extra electrons either spill into neighbours (**blooming**) or are drained by an anti-blooming structure. The maximum charge is the **full well capacity (FWC)**. In EMVA 1288 terminology the usable maximum is the **saturation capacity** $\mu_{e,sat}$ — which may be *lower* than the physical well because the ADC or analog chain often clips first (see [the ADC chapter](/learn/adc?s=saturation-and-clipping)).

> [!VERIFIED] Example of published numbers: Sony IMX174 (Pregius, 1st generation)
> Pixel size 5.86 µm × 5.86 µm, global shutter, 1920 × 1200 effective pixels. Distributor/camera-maker pages report saturation capacity ≈ 30–32 ke⁻ (e.g. 31,278 e⁻ on the FRAMOS product page; 30.5 ke⁻ full well on the XIMEA camera page) — values differ by measurement and gain setting, so always use the EMVA 1288 report of *your* camera.
> Sources: https://framos.com/products/sensors/area-sensors/imx174lqj-c-16222/ and https://www.ximea.com/products/usb-vision-industrial/xic-sony-cmos-pregius-usb3-cameras/sony-imx174-usb3-mono-xic-industrial-camera

## The microlens layer and fill factor

Not all of a pixel's area is light-sensitive. In a front-side-illuminated (FSI) pixel, the transistors and metal wiring sit *above* the photodiode and shade part of it. The light-sensitive fraction is the **fill factor**:

$$
FF = \frac{A_{photodiode}}{A_{pixel}}
$$

A 4T FSI pixel can have a fill factor well below 50 % without optics. The **microlens** — a tiny dome of transparent polymer formed over each pixel — focuses light that would hit metal onto the photodiode, raising the *effective* fill factor substantially.

> [!MODEL] Microlens side effects
> Microlenses work best for light arriving near-perpendicular. Lenses with a short exit-pupil distance send light at steep **chief-ray angles (CRA)** to the sensor edges; the microlens then misses the photodiode, giving corner darkening and colour shift. Many sensors use *shifted* microlenses matched to a design CRA. This is one reason a lens "made for" a sensor size matters (see the lens modules).

### FSI vs BSI

| Property | FSI (front-side illuminated) | BSI (back-side illuminated) |
|---|---|---|
| Light path | Through metal layers to photodiode | Wafer thinned; light enters from the back, directly into silicon |
| Fill factor | Limited by wiring | Close to 100 % |
| QE (small pixels) | Lower | Higher, especially for pixels < ~3 µm |
| Crosstalk | Optical crosstalk between metal "tunnels" | Electrical/optical crosstalk; mitigated by deep-trench isolation |
| Manufacturing | Simpler | Wafer bonding + thinning, more complex |
| Typical use | Older and larger-pixel sensors | Most modern small-pixel sensors |

## Pixel architectures: 3T, 4T and 5T

### Engineering dossier: active pixel (4T)

| Aspect | Detail |
|---|---|
| What is it? | A CMOS pixel with four transistors: transfer gate (TG), reset (RST), source follower (SF), row select (RS). |
| Why is it needed? | Converts the charge *inside each pixel* into a buffered voltage so that rows can be addressed like memory. |
| Physical / mathematical principle | $V = Q/C_{FD}$; conversion gain $CG = q/C_{FD}$. |
| Internal operation | RST pulses FD to $V_{DD}$ → sample reset level → TG pulses, charge moves to FD → sample signal level → difference = signal (CDS). |
| Hardware involved | PPD, TG, FD, three MOSFETs, column bus, column current source. |
| Algorithms / protocols | Correlated double sampling, row/column addressing. |
| Input representation | Charge packet (e⁻). |
| Output representation | Voltage on the column line. |
| Interface to next component | Column amplifier / PGA → column ADC. |
| Key engineering parameters | Conversion gain (µV/e⁻), FD capacitance, SF noise, read noise (e⁻ rms). |
| Selection & configuration | High conversion gain = low read noise but small FWC; some sensors offer dual conversion gain (HCG/LCG). |
| Common misconceptions | "The pixel outputs a digital number." No — the pixel outputs an analog voltage; digitisation happens in the column. |
| Limitations | SF 1/f and random telegraph noise, FD leakage, finite FD capacity. |
| Troubleshooting | A few pixels flicker between levels → random telegraph signal (RTS) noise, a property of individual SF transistors. |
| Industrial use | Practically all rolling-shutter CMOS machine-vision sensors; GS sensors extend it with storage nodes. |

* **3T pixel** (photodiode + RST + SF + RS): the photodiode itself is the sense node. No transfer gate, so true CDS is impossible (reset and signal are not from the same reset event) → higher $kTC$ noise. Mostly historical, still used where simplicity matters.
* **4T pixel**: adds the transfer gate and a separate floating diffusion. Enables CDS and low read noise. Neighbouring pixels can **share** the FD/SF/RS (e.g. "2×2 shared, 1.75 transistors per pixel") to save area.
* **5T and beyond**: a fifth transistor can act as an anti-blooming / global reset gate (resetting all photodiodes simultaneously). Global-shutter pixels add a **storage node** (charge domain) or sample-and-hold capacitors (voltage domain), so they have more transistors (e.g. 5T–8T, design-dependent).

### Charge-to-voltage conversion at the floating diffusion

The floating diffusion is a tiny capacitor. Charge $Q = N_e q$ on capacitance $C_{FD}$ produces

$$
\Delta V = \frac{N_e \, q}{C_{FD}}, \qquad CG = \frac{q}{C_{FD}} \;[\text{V/e}^-]
$$

> [!CALCULATED] Conversion gain of a 1.6 fF floating diffusion
> $CG = 1.602\times10^{-19}\,\text{C} / 1.6\times10^{-15}\,\text{F} = 1.0\times10^{-4}$ V = **100 µV/e⁻**.
> A full well of 10,000 e⁻ would then produce $10{,}000 \times 100\,\mu\text{V} = 1.0$ V at the FD. The source follower has a voltage gain slightly below 1 (assume 0.85) → ≈ 0.85 V on the column line.

This explains a deep trade-off: **small $C_{FD}$** → large µV/e⁻ → the read noise of downstream circuits (fixed in µV) corresponds to fewer electrons → **low read noise**, but the FD voltage swing limits the charge it can hold → **small usable full well**. Dual-conversion-gain sensors switch an extra capacitor onto the FD to choose between the two regimes.

### Analog amplification (PGA)

After the source follower, the column circuit applies a **programmable gain amplifier (PGA)** — the "analog gain" you set in GenICam (`Gain`, often in dB). Its purpose is to map the useful voltage range onto the ADC input range.

$$
G_{dB} = 20 \log_{10}(G_{lin}) \qquad (6.02\text{ dB} \approx 2\times)
$$

Analog gain amplifies signal *and* the noise that is already present (shot noise, pixel read noise). It helps only against noise added *after* the amplifier (ADC quantisation, later stages). The full story — including why digital gain is worse — is in [Analog gain vs digital gain](/learn/adc?s=analog-gain-vs-digital-gain).

## Quantum efficiency

**Quantum efficiency** is the fraction of incident photons that produce a collected electron:

$$
\eta(\lambda) = \frac{\mu_e}{\mu_p}
$$

QE includes everything between "photon arrives at the pixel" and "electron collected": microlens efficiency, fill factor, colour-filter transmission, reflection at surfaces, absorption depth and charge collection efficiency. EMVA 1288 reports QE at the measurement wavelength (and optionally as a curve).

> [!ESTIMATE] Typical magnitudes
> Peak QE of modern monochrome machine-vision CMOS sensors is commonly in the 60–80 % range in green; at 850 nm it often falls to roughly 10–40 % depending on the sensor (NIR-enhanced variants are higher). Treat these as orders of magnitude and use the datasheet curve.

## Noise sources

Every measurement is signal plus noise. In a camera the important temporal noise sources are:

| Noise | Origin | Statistics | Scales with |
|---|---|---|---|
| Photon shot noise | Quantum nature of light — photon arrivals are random | Poisson: $\sigma = \sqrt{\mu_e}$ | √signal |
| Dark current shot noise | Thermally generated electrons are also Poisson | $\sigma = \sqrt{\mu_{dark}}$ | √(dark current × time) |
| Read noise | Reset ($kTC$) residual, source-follower thermal / 1/f / RTS noise, column amplifier, ADC | ≈ Gaussian, e⁻ rms | constant per read |
| Quantisation noise | Rounding to integer DN | Uniform: $\sigma_q^2 = 1/12$ DN² | constant |

And fixed-pattern (spatial) noise:

| Spatial non-uniformity | Meaning |
|---|---|
| DSNU (dark signal non-uniformity) | Pixel-to-pixel variation of the dark offset — visible as a fixed "grain" in dark images, often column stripes. |
| PRNU (photo response non-uniformity) | Pixel-to-pixel variation of sensitivity, in % — scales with signal. |

### Shot noise — the noise you cannot engineer away

Photon arrivals follow a Poisson distribution. If the mean signal is $\mu_e$ electrons, the standard deviation is

$$
\sigma_{shot} = \sqrt{\mu_e}
$$

> [!MISCONCEPTION] "A better camera would remove shot noise."
> Shot noise is a property of the light, not the camera. Even a perfect sensor with QE = 100 % and zero read noise shows $\sqrt{N}$ fluctuation. The only remedies are *more photons* (brighter light, longer exposure, larger pixels, faster optics, binning, averaging frames).

### Dark current and temperature

Dark current is thermally generated charge, typically quoted in e⁻/s per pixel at a given temperature. It roughly **doubles for every 6–8 °C** of temperature increase.

> [!ESTIMATE] Doubling rule of thumb
> The "doubles every ~6–8 °C" figure is an empirical approximation for silicon near room temperature; the actual factor depends on the generation mechanism and the sensor. Use measured dark-current-vs-temperature data where available (EMVA 1288 reports dark current and, optionally, its temperature dependence).

> [!CALCULATED] Dark current in a hot cabinet
> Assume 10 e⁻/s at 25 °C and doubling every 7 °C. At 60 °C: $\Delta T = 35$ °C → $2^{35/7} = 2^5 = 32$ → 320 e⁻/s.
> * 10 ms exposure: 3.2 e⁻ dark signal, shot noise $\sqrt{3.2} = 1.8$ e⁻ — negligible vs a few-e⁻ read noise.
> * 1 s exposure: 320 e⁻ dark signal, $\sqrt{320} = 17.9$ e⁻ noise — dominates a 2–3 e⁻ read noise.
> Conclusion: dark current matters for long exposures and hot environments; for typical sub-10 ms machine-vision exposures it is usually minor — but DSNU hot pixels can still appear.

### Read noise

Read noise is the noise added each time the pixel is read, quoted in **electrons rms**. It is measured in the dark at the shortest exposure. In EMVA 1288 the corresponding parameter is the **temporal dark noise** $\sigma_d$ (which includes dark-current shot noise at the measured exposure). Modern CMOS machine-vision sensors report values from below 2 e⁻ to over 10 e⁻ depending on pixel design and gain mode.

## SNR and the EMVA 1288 linear model

### Engineering dossier: signal-to-noise ratio

| Aspect | Detail |
|---|---|
| What is it? | Ratio of mean signal to the total temporal noise, at a given exposure level. |
| Why is it needed? | Determines repeatability of every measurement (edge position, grey value, blob area). |
| Physical / mathematical principle | Independent noise variances add. |
| Internal operation | Shot noise grows as √signal; read and quantisation noise are constant. |
| Hardware involved | Whole pixel + readout chain. |
| Algorithms / protocols | EMVA 1288 photon-transfer measurement. |
| Input representation | Mean photons per pixel $\mu_p$. |
| Output representation | SNR (ratio, dB or bits). |
| Interface to next component | Defines the useful number of ADC bits (see the ADC chapter). |
| Key engineering parameters | $\eta$, $\sigma_d$, $K$, $\mu_{e,sat}$. |
| Selection & configuration | Choose exposure so that the bright features approach (but do not reach) saturation. |
| Common misconceptions | "Gain increases SNR." Only marginally, by reducing the relative weight of post-gain noise. |
| Limitations | Linear model ignores non-linearity near saturation and fixed-pattern noise. |
| Troubleshooting | Grainy image at low light → compute photons per pixel; usually the light budget, not the camera, is the limit. |
| Industrial use | Comparing cameras objectively via EMVA 1288 data sheets. |

EMVA 1288 Release 4.0 (Linear) expresses the temporal SNR as:

$$
SNR(\mu_p) = \frac{\eta\,\mu_p}{\sqrt{\sigma_d^2 + \sigma_q^2/K^2 + \eta\,\mu_p}} = \frac{\mu_e}{\sqrt{\sigma_d^2 + \sigma_q^2/K^2 + \mu_e}}
$$

with $\sigma_d$ the temporal dark noise in e⁻, $\sigma_q^2 = 1/12$ DN² the quantisation noise variance, and $K$ the **overall system gain** in DN/e⁻. Dividing by $K^2$ converts the DN² quantisation noise into e⁻².

Two limiting regimes:

* **Low light** ($\mu_e \ll \sigma_d^2$): $SNR \approx \mu_e/\sigma_d$ — read-noise-limited; SNR grows linearly with light.
* **High light** ($\mu_e \gg \sigma_d^2$): $SNR \approx \sqrt{\mu_e}$ — shot-noise-limited; doubling light improves SNR by only √2. The maximum SNR is $\sqrt{\mu_{e,sat}}$.

> [!EXAMPLE] Worked example: SNR of one pixel
> Given: 10,000 photons reach the pixel during exposure, $\eta = 0.65$, $\sigma_d = 2.5$ e⁻, $K = 0.1$ DN/e⁻.
> 1. Signal: $\mu_e = 0.65 \times 10{,}000 = 6{,}500$ e⁻.
> 2. Variances (e⁻²): dark $2.5^2 = 6.25$; quantisation $(1/12)/0.1^2 = 0.0833/0.01 = 8.33$; shot $6{,}500$.
> 3. Total noise: $\sqrt{6.25 + 8.33 + 6{,}500} = \sqrt{6{,}514.6} = 80.71$ e⁻.
> 4. $SNR = 6{,}500/80.71 = 80.5$ → $20\log_{10}(80.5) = 38.1$ dB.
> Shot noise alone would give $\sqrt{6500} = 80.6$: this pixel is completely shot-noise-limited.

```widget
sim:camera-sensor
```

## Dynamic range

Dynamic range is the ratio between the largest and smallest usable signals in one image:

$$
DR = \frac{\mu_{e,sat}}{\sigma_d}, \qquad DR_{dB} = 20\log_{10}\!\left(\frac{\mu_{e,sat}}{\sigma_d}\right), \qquad DR_{bits} = \log_2\!\left(\frac{\mu_{e,sat}}{\sigma_d}\right)
$$

> [!CALCULATED] Dynamic range of a 10 ke⁻ / 2.5 e⁻ pixel
> Ratio $= 10{,}000/2.5 = 4{,}000$. $DR_{dB} = 20\log_{10}(4000) = 72.0$ dB. $DR_{bits} = \log_2(4000) = 11.97$ bits.
> A 12-bit ADC is therefore matched to this sensor; a 16-bit output would mostly digitise noise.

> [!MISCONCEPTION] "A 12-bit camera has 72 dB dynamic range."
> ADC bit depth is an upper bound on what can be *represented*. The *sensor's* dynamic range is set by full well and read noise. An 8-bit output from a 72 dB sensor throws information away; a 16-bit output from a 60 dB sensor adds no information.

## Exposure and integration time

**Exposure time** (`ExposureTime` in GenICam, µs) is the interval during which the photodiode integrates charge. Signal is proportional to exposure time (linear regime), but so is motion blur. For a moving object:

$$
\text{blur [px]} = \frac{v \cdot t_{exp}}{\text{pixel size in object space}}
$$

Integration starts with a reset of the photodiode (or global reset in GS sensors) and ends with charge transfer to the FD / storage node. With strobed illumination, the *effective* exposure is the overlap of strobe pulse and integration window — a common technique to freeze motion even with longer sensor exposures.

## Global shutter vs rolling shutter

```widget
diagram:m06-shutter-timing
```

### Engineering dossier: shutter architecture

| Aspect | Detail |
|---|---|
| What is it? | The timing scheme that determines *when* each row integrates light. |
| Why is it needed? | Readout is sequential (row by row); the shutter decides whether exposure is too. |
| Physical / mathematical principle | Rolling: row $r$ starts exposure at $t_0 + r \cdot t_{line}$. Global: all rows share one window. |
| Internal operation | GS pixels transfer charge simultaneously into an in-pixel storage node, then read row by row. |
| Hardware involved | GS: extra storage node + transistors, light shield over storage. |
| Algorithms / protocols | Trigger modes, exposure-active output, strobe synchronisation. |
| Input representation | Light over time. |
| Output representation | Frame with (RS) row-dependent or (GS) common timestamp. |
| Interface to next component | Rows go to column ADCs in either case. |
| Key engineering parameters | Line time, frame time, shutter efficiency (GS parasitic light sensitivity), read noise. |
| Selection & configuration | Moving objects, flash illumination or robot-guided measurement → GS. Static scenes, low noise, low cost → RS can be fine. |
| Common misconceptions | "Short exposure removes rolling-shutter skew." No — skew depends on line time × rows, not exposure. |
| Limitations | GS: larger pixels / lower FWC or higher noise for the same area, parasitic light sensitivity. RS: skew, partial flash illumination. |
| Troubleshooting | Slanted vertical edges on a conveyor; horizontal bands with LED/flash → rolling shutter. |
| Industrial use | Conveyor inspection, pick-and-place, 3D structured light usually use GS. |

> [!CALCULATED] Rolling-shutter skew on a conveyor
> Sensor: 1,200 rows, line time 10 µs → skew $= 1{,}200 \times 10\,\mu\text{s} = 12$ ms between first and last row.
> Conveyor at 1 m/s → object moves $1\,\text{m/s} \times 0.012\,\text{s} = 12$ mm while the frame is captured.
> At a scale of 0.1 mm/px this is **120 px** of horizontal shear between top and bottom of the image — regardless of the exposure time.

**Global-shutter reset (GRR) mode** on rolling sensors: all rows start integration together (global reset) but read out sequentially, so later rows integrate longer. Used with a flash that fires after all rows are reset and ends before the first row is read — effectively global exposure, as long as ambient light is low.

> [!WARNING] Parasitic light sensitivity (PLS)
> In global-shutter pixels, light leaking into the storage node during readout adds signal after the exposure ended. Check the vendor's "shutter efficiency" or PLS figure if bright objects move during readout.

## CCD sensors and charge transfer

### Engineering dossier: CCD

| Aspect | Detail |
|---|---|
| What is it? | Charge-Coupled Device: charge packets are physically shifted across the chip to a single (or few) output amplifier(s). |
| Why is it needed? | Historically the lowest-noise, most uniform imaging architecture. |
| Physical / mathematical principle | Clocked gate voltages move potential wells; charge "flows" from well to well. |
| Internal operation | Interline CCD: photodiode → vertical CCD (all at once = global shutter) → shifted row by row into the horizontal register → shifted pixel by pixel to the output node. |
| Hardware involved | Vertical and horizontal shift registers, output amplifier, off-chip ADC. |
| Algorithms / protocols | Multi-phase clocking, CDS in the analog front end (AFE). |
| Input representation | Charge packets. |
| Output representation | Analog voltage at one output node. |
| Interface to next component | External AFE (CDS + PGA + ADC). |
| Key engineering parameters | Charge transfer efficiency (CTE), readout rate, smear. |
| Selection & configuration | Largely legacy in machine vision; still in some scientific niches. |
| Common misconceptions | "CCD is always better quality." Modern CMOS matches or exceeds CCD in noise and QE for most machine-vision tasks. |
| Limitations | Speed (one output), high clock voltages and power, smear under bright light, blooming. |
| Troubleshooting | Vertical bright streaks from a bright spot → smear (light reaching the vertical register during transfer). |
| Industrial use | Legacy installations; the end of CCD production by major suppliers has driven many migrations to CMOS. |

**Charge transfer efficiency (CTE)** is the fraction of charge moved correctly per transfer. Losses compound:

> [!CALCULATED] CTE loss across a large CCD
> CTE = 0.99999, a pixel needing 2,000 vertical + 2,000 horizontal transfers: $0.99999^{4000} = e^{4000\ln 0.99999} = e^{-0.04} = 0.961$.
> The farthest pixel loses about 3.9 % of its charge — and that charge smears into trailing pixels.

## CCD vs CMOS: the internal differences

| Aspect | CCD | CMOS (active pixel sensor) |
|---|---|---|
| Charge-to-voltage conversion | Once, at the output node | In every pixel (floating diffusion + SF) |
| Readout | Serial charge shifting | Row/column addressing, like memory |
| ADC | Off-chip, one or few channels | On-chip, typically one per column (column-parallel) |
| Speed | Limited by single output rate | High; thousands of columns convert in parallel |
| Shutter | Interline CCD: global by nature | Rolling (4T) or global (extra storage per pixel) |
| Power | High (large clock swings) | Lower |
| Windowing / ROI | Limited speed benefit | Faster frame rates with smaller ROI height |
| Non-uniformity | One amplifier → very uniform | Per-column amps/ADCs → column FPN (corrected on-chip) |
| Artefacts | Smear, blooming | Rolling skew, column FPN, RTS noise |
| On-chip integration | Separate timing/AFE chips | Timing, ADC, digital logic, LVDS/MIPI on chip |
| Current machine-vision status | Legacy | Dominant |

## EMVA 1288 parameters you will meet on data sheets

| Parameter | Symbol | Unit | Meaning |
|---|---|---|---|
| Quantum efficiency | $\eta$ | % | Photons → electrons at stated λ |
| System gain | $K$ | DN/e⁻ | Digital numbers per electron ($1/K$ = e⁻/DN) |
| Temporal dark noise | $\sigma_d$ | e⁻ | Read noise incl. dark shot noise |
| Saturation capacity | $\mu_{e,sat}$ | e⁻ | Max usable signal (may be ADC-limited) |
| Absolute sensitivity threshold | $\mu_{p,min}$ | photons | Photons for SNR = 1 |
| Dynamic range | DR | dB / bits | $\mu_{p,sat}/\mu_{p,min}$ |
| Max SNR | $SNR_{max}$ | dB / bits | $\approx \sqrt{\mu_{e,sat}}$ |
| Dark current | $\mu_I$ | e⁻/s | Thermal signal rate |
| DSNU | $DSNU_{1288}$ | e⁻ | Spatial std of dark image |
| PRNU | $PRNU_{1288}$ | % | Spatial std of response relative to signal |

> [!CALCULATED] Using K to go from DN back to electrons
> A camera reports $K = 0.1$ DN/e⁻ and the mean (offset-subtracted) grey value of a bright region is 2,000 DN → $\mu_e = 2000/0.1 = 20{,}000$ e⁻, expected shot noise $\sqrt{20000} = 141$ e⁻ = $141 \times 0.1 = 14.1$ DN. If you measure a temporal std of ~14 DN, the camera behaves as data-sheeted.

This last trick is the **photon transfer method**: plot variance vs mean of grey values; the slope is $K$. It lets you verify a camera in your own lab with nothing more than a stable light and a set of exposures.

## Troubleshooting from the physics

| Symptom | Likely physical cause | Check |
|---|---|---|
| Grainy image at short exposure | Too few photons (shot noise) | Compute photons/pixel; add light or binning |
| Fixed bright dots, worse when warm | Hot pixels (dark current DSNU) | Dark frame at operating temperature; defect correction |
| Vertical stripes in dark images | Column FPN | Black-level calibration, firmware FPN correction |
| Bright highlights plateau at a value below max DN | Saturation capacity / analog clipping | Reduce exposure; check gain/black level |
| Image brighter with gain, but measurements noisier | Gain amplifies shot noise | Use exposure/light instead |
| Skewed moving parts | Rolling shutter | Use GS, strobe in GRR mode, or slower motion |
| Dark corners, colour shift at edges | Chief-ray angle mismatch with microlenses | Lens with telecentric/long exit pupil |

## Summary

* A pixel converts **photons → electrons** via the internal photoelectric effect in silicon ($E_g$ ≈ 1.12 eV, cut-off ≈ 1,100 nm); QE captures all losses on the way.
* Electrons accumulate in a (pinned) photodiode up to the **full well**; they are transferred to a **floating diffusion** where $V = Q/C$ produces a voltage (conversion gain in µV/e⁻), buffered by a source follower and amplified by a PGA.
* **3T/4T/5T** pixels differ in transistors; the 4T pinned-photodiode pixel enables CDS and low read noise; global-shutter pixels add storage.
* Noise = **shot noise** ($\sqrt{N}$, physical, unavoidable) + **dark noise** (read noise and dark current, which roughly doubles every ~6–8 °C) + **quantisation noise**; plus fixed-pattern DSNU/PRNU.
* EMVA 1288: $SNR = \mu_e/\sqrt{\sigma_d^2 + \sigma_q^2/K^2 + \mu_e}$; dynamic range $= \mu_{e,sat}/\sigma_d$.
* **Rolling shutter** skew = rows × line time, independent of exposure; **global shutter** freezes the scene.
* **CCD** moves charge to one output; **CMOS** converts in each pixel and digitises per column — CMOS now dominates machine vision.

## Revision questions

1. Why can a silicon photodiode not detect 1,300 nm light, no matter how long the exposure?
2. What two problems does the pinned photodiode solve?
3. Derive the conversion gain of a floating diffusion with $C_{FD}$ = 2 fF.
4. In which light regime does read noise dominate, and in which does shot noise dominate?
5. Write the EMVA 1288 SNR equation and explain each term.
6. A sensor has 20 ke⁻ saturation and 4 e⁻ read noise. What is its dynamic range in dB and bits?
7. Why does a shorter exposure not reduce rolling-shutter skew?
8. Explain charge transfer efficiency and why it matters more for large CCDs.
9. List three internal differences between CCD and CMOS sensors.
10. How can you estimate the system gain $K$ of a camera in your own lab?
