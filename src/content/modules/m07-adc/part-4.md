## Analog gain vs digital gain

### Engineering dossier: gain

| Aspect | Detail |
|---|---|
| What is it? | Multiplication of the signal — before the ADC (analog, PGA) or after it (digital, multiplication of codes). |
| Why is it needed? | To use the ADC range fully when the signal is small (short exposure, little light). |
| Physical / mathematical principle | Analog: $V_{out} = G\cdot V_{in}$. Digital: $D_{out} = \min(\text{round}(G\cdot D_{in}),\ 2^N-1)$. |
| Internal operation | PGA in column circuits or ramp-slope change (single-slope: a shallower ramp = more gain); digital multiplier in sensor logic or FPGA. |
| Hardware involved | PGA, ramp DAC, digital multiplier / LUT. |
| Algorithms / protocols | GenICam `Gain`, `GainSelector` (AnalogAll / DigitalAll), `GainAuto`. |
| Input representation | Voltage (analog) or DN (digital). |
| Output representation | Voltage or DN. |
| Interface to next component | ADC (analog) or output formatter (digital). |
| Key engineering parameters | Gain range (dB), step size, noise of the amplifier. |
| Selection & configuration | Prefer light and exposure, then analog gain, digital gain last (or never). |
| Common misconceptions | "Gain makes the camera more sensitive." It does not add photons. |
| Limitations | Amplifies existing noise; reduces dynamic range (headroom). |
| Troubleshooting | Combed histogram, missing codes → digital gain or bit-depth conversion. |
| Industrial use | Auto-gain for variable scenes; fixed gain for repeatable measurement. |

**Analog gain** multiplies the voltage *before* quantisation. It amplifies shot noise and pixel read noise equally with the signal, so it cannot improve their ratio. It *does* reduce the relative contribution of noise added **after** the amplifier (ADC quantisation and ADC/column noise), so at low light a moderate analog gain can improve SNR slightly. The price: full well now maps beyond the ADC range, so the dynamic range shrinks by the gain factor.

**Digital gain** multiplies codes *after* quantisation. It adds no information:

> [!CALCULATED] Digital gain ×2 on 10-bit data
> Input codes 0…1023. After ×2: 0, 2, 4, …, 2046 → clipped at 1023 for inputs ≥ 512.
> * Only even output codes occur → the histogram is **combed** (every other bin empty).
> * The upper half of the input range (512…1023) collapses onto one value: 1023.
> * Noise in DN doubles along with signal; SNR is unchanged — at best.
> A non-integer gain (e.g. ×1.5) gives an irregular comb pattern ("missing codes"): some output codes receive two inputs, some none.

> [!MISCONCEPTION] "Digital gain is the same as brightening in software."
> Correct — and that is the point: it is *only* that. Doing it in the camera adds nothing that you could not do on the host, but it can throw information away if the camera's output format has fewer bits than the internal data (the clipped top half is lost before transmission).

| | Analog gain | Digital gain | More exposure / light |
|---|---|---|---|
| Increases photons | No | No | **Yes** |
| Improves shot-noise SNR | No | No | **Yes** |
| Reduces relative ADC/quantisation noise | **Yes** | No | Yes |
| Reduces dynamic range | Yes | Yes | No (unless saturating) |
| Histogram combing | No | **Yes** | No |

## Troubleshooting the digital boundary

| Symptom | Likely cause | Fix |
|---|---|---|
| Image almost black although the scene is bright | 12-bit data shown as 16-bit (max 4095 of 65535 ≈ 6 %) | Scale by 16, or display with correct max value |
| Image white / wraps around | MSB-aligned data treated as LSB-aligned, or 16-bit data cast to 8-bit without shifting (keeps the low byte) | Use `>> 8` or `>> 4` as appropriate |
| Noisy "salt and pepper" texture with faint structure | Packed data decoded with the wrong unpacker (PFNC vs MIPI vs GigE legacy) | Match the unpacker to the exact `PixelFormat` |
| Every other histogram bin empty | Digital gain, or 7-bit data stretched to 8 bits | Use analog gain or exposure; check LUT |
| Bright regions flat at exactly 4095 / 1023 / 255 | ADC clipping | Reduce gain/exposure |
| Dark regions never below ~64 or ~240 | Black-level pedestal | Subtract `BlackLevel` (or calibrate with a dark frame) |
| Smooth gradients show visible steps | 8-bit quantisation after strong contrast stretch | Process at 12/16 bits, quantise last |

```widget
sim:adc
```

## Summary

* An ADC maps a continuous voltage onto $2^N$ codes; **LSB = $V_{ref}/2^N$**, quantisation error is within ±½ LSB and adds noise $\text{LSB}/\sqrt{12}$.
* CMOS sensors use **column-parallel single-slope ADCs**: tiny, monotonic, CDS-friendly; one more bit doubles conversion time.
* **1 V with a 2 V reference at 12 bits → ≈ 2048 (0x800)**. With the $2^N - 1$ convention it is 2047.5 → 2047 or 2048. Real outputs add black level and noise.
* Storage of 2048: `Mono12` → `00 08`; MSB-aligned → 0x8000; `Mono12p` with neighbour 1000 → `00 88 3E`; MIPI RAW12 → `80 3E 80`; GigE `Mono12Packed` → `80 80 3E`; 8-bit → 128.
* ADC bits, container bits and the software's assumed bits are three different things.
* **Analog gain** reduces the weight of post-amplifier noise; **digital gain** adds no information and combs histograms; neither adds photons.

## Revision questions

1. What is the LSB of a 10-bit ADC with $V_{ref}$ = 1.2 V?
2. Derive the quantisation noise of $\text{LSB}/\sqrt{12}$.
3. Why do CMOS sensors use column-parallel single-slope ADCs?
4. Compute the 12-bit code for 1 V with a 2 V reference under both endpoint conventions.
5. Why is "1.000 V → 2048" only approximately true in hardware?
6. Write the `Mono12p` bytes for pixels 2048 and 1000 and show how to decode them.
7. What happens when a `Mono12` buffer is displayed as `Mono16`?
8. Why does digital gain produce a combed histogram?
9. When does analog gain improve SNR, and by how much at most?
10. How can you tell from a histogram that 12-bit data is MSB-aligned in a 16-bit container?
