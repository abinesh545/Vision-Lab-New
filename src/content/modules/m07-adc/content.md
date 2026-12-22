The sensor chapter ended with an analog voltage on a column line ([Camera Sensor Internal Architecture](/learn/image-sensors)). Software cannot process voltages — it needs numbers. The **analog-to-digital converter (ADC)** is the boundary between the physical world of electrons and volts and the digital world of codes, bytes and pixel formats. Almost every "why is my image too dark / garbage / banded" problem in a vision application can be traced to a misunderstanding of what happens at this boundary or right after it.

```widget
diagram:m07-adc-transfer
```

## Analog vs digital signals

| Property | Analog signal | Digital signal |
|---|---|---|
| Amplitude | Continuous (any value in a range) | Discrete (one of $2^N$ codes) |
| Time | Continuous, or sampled-and-held | Sampled at discrete instants |
| Noise | Accumulates with every stage | Regenerated: a bit is either 0 or 1 |
| Copying / transmission | Degrades | Exact (bit-perfect) |
| Example in a camera | Floating-diffusion voltage, PGA output | `Mono12` pixel value 2048 |

A camera pixel is already **sampled in space** (pixels) and **in time** (frames / exposure). The ADC adds **amplitude quantisation**: the continuous voltage is replaced by the nearest of a finite set of levels. That replacement is irreversible — information finer than one step is lost forever, which is why the step size must be chosen to be smaller than the noise that is already present.

## Reference voltage, sampling and quantisation

### Engineering dossier: the ADC

| Aspect | Detail |
|---|---|
| What is it? | A circuit that maps an input voltage $V_{in}$ onto an integer code $D \in \{0, \dots, 2^N-1\}$. |
| Why is it needed? | Digital processing, storage and transmission require numbers. |
| Physical / mathematical principle | Comparison of $V_{in}$ against fractions of a reference voltage $V_{ref}$; $D \approx V_{in}/V_{ref} \cdot 2^N$. |
| Internal operation | Sample-and-hold → comparison(s) → code register. |
| Hardware involved | Comparators, capacitor DACs, ramp generators, counters, reference buffers. |
| Algorithms / protocols | Single-slope counting, binary search (SAR), multi-stage residue amplification (pipelined), oversampling + decimation (sigma-delta). |
| Input representation | Analog voltage (after CDS and PGA). |
| Output representation | N-bit unsigned integer (DN, "digital number", also ADU). |
| Interface to next component | Digital logic on the sensor: black-level clamp, FPN correction, serialiser (LVDS / SLVS / MIPI). |
| Key engineering parameters | Resolution N, $V_{ref}$ (full-scale range), conversion time, DNL/INL, noise. |
| Selection & configuration | Usually fixed by the sensor; selectable bit depth (8/10/12 bit) often trades against frame rate. |
| Common misconceptions | "More bits = more image quality." Only if the analog noise is smaller than an LSB. |
| Limitations | Quantisation error, clipping at full scale, non-linearity, missing codes. |
| Troubleshooting | Banding in smooth gradients, combed histograms, plateau at max code. |
| Industrial use | Sets the effective grey-level resolution of every measurement. |

**Reference voltage $V_{ref}$** defines the input range the ADC can represent: 0 V maps to code 0, and inputs at or above (approximately) $V_{ref}$ map to the top code. **Sampling** freezes the input during conversion (in CMOS sensors the column sample-and-hold or the CDS capacitor does this). **Quantisation** assigns one of $2^N$ codes.

The size of one quantisation step is the **least significant bit (LSB)**:

$$
\text{LSB} = \frac{V_{ref}}{2^N}
$$

and the ideal conversion (the "$2^N$" convention, truncating) is

$$
D = \left\lfloor \frac{V_{in}}{V_{ref}}\, 2^N \right\rfloor, \qquad 0 \le D \le 2^N - 1
$$

## ADC resolution and bit depth

> [!CALCULATED] Levels and LSB size for $V_{ref}$ = 2 V
> | Bits N | Levels $2^N$ | Max code | LSB = 2 V / $2^N$ | Quantisation noise LSB/√12 |
> |---|---|---|---|---|
> | 8 | 256 | 255 | 7.8125 mV | 2.255 mV |
> | 10 | 1,024 | 1,023 | 1.9531 mV | 563.8 µV |
> | 12 | 4,096 | 4,095 | 488.28 µV | 140.95 µV |
> | 14 | 16,384 | 16,383 | 122.07 µV | 35.24 µV |
> | 16 | 65,536 | 65,535 | 30.52 µV | 8.81 µV |
>
> Each extra bit halves the LSB. 12 bits → 2 V/4096 = 0.00048828 V = 488.28 µV.

What matters is not the LSB in volts but the LSB **in electrons**. With system gain $K$ (DN/e⁻, from EMVA 1288), one LSB corresponds to $1/K$ electrons. A good design rule:

> [!PRINCIPLE] Matching ADC resolution to sensor noise
> The quantisation noise ($\sigma_q = 0.289$ LSB) should be small compared with the temporal dark noise expressed in DN ($K\sigma_d$). EMVA 1288 treats quantisation as an extra variance $\sigma_q^2/K^2$ in electrons. If $K\sigma_d \gtrsim 0.5$ DN, quantisation adds only a few percent of noise; if $K\sigma_d \ll 0.3$ DN, the ADC is too coarse for the dark-level signal and you lose low-light information.

> [!EXAMPLE] Does this sensor need 12 or 10 bits?
> Saturation 10,000 e⁻, read noise 2.5 e⁻.
> * 10-bit, full well mapped to 1,023: $K = 1023/10000 = 0.102$ DN/e⁻ → read noise $= 2.5 \times 0.102 = 0.26$ DN. Too coarse: quantisation noise (0.289 DN) is *larger* than the read noise.
> * 12-bit: $K = 4095/10000 = 0.41$ DN/e⁻ → read noise $= 1.02$ DN. Quantisation adds $\sqrt{1.02^2 + 0.289^2} = 1.06$ DN, i.e. +4 %. Matched.
> This agrees with the dynamic range of 72 dB ≈ 12 bits computed in the sensor chapter.

The idealised signal-to-quantisation-noise ratio for a full-scale *sine wave* is $6.02N + 1.76$ dB — a figure from audio/communications ADCs. For image sensors the relevant noise budget is the EMVA one above, since the "signal" is not a sine and photon shot noise usually dominates.

