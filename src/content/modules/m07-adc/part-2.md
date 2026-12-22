## ADC architectures

| Architecture | Principle | Conversion time | Area / power | Typical use |
|---|---|---|---|---|
| Single-slope (ramp) | Counter runs while a shared ramp rises; stops when ramp crosses $V_{in}$ | $\approx 2^N$ clock cycles | Tiny per column (comparator + counter) | Column-parallel CMOS image sensors |
| SAR (successive approximation) | Binary search with a capacitor DAC, one bit per cycle | ≈ N cycles | Moderate | Column-parallel in some high-speed sensors, CCD AFEs, general-purpose |
| Pipelined | Cascade of stages, each resolves a few bits and passes an amplified residue | Latency of several stages, very high throughput | Larger, power-hungry | CCD analog front ends, video |
| Sigma-delta | Heavy oversampling + noise shaping + digital decimation | Slow per sample, high resolution | Moderate | Audio, precision measurement; rare for image readout |

### Why column-parallel single-slope dominates

A CMOS sensor reads one **row** at a time. If each of, say, 2,448 columns has its own ADC, the whole row converts simultaneously. Each column ADC then has a whole line time available instead of a few nanoseconds per pixel.

* A single-slope ADC needs only a **comparator and a counter** per column; the ramp generator is shared. That fits in the narrow column pitch (a few µm).
* It is inherently **monotonic** (no missing codes from DAC mismatch) — very important for image gradients.
* **Digital CDS** is natural: convert the reset level, then the signal level, and subtract the counts (or count down then up).
* Bit depth trades directly against speed: one extra bit doubles the ramp duration.

> [!MODEL] Single-slope timing
> 12-bit ramp with a 400 MHz counter clock: $4096/400\,\text{MHz} = 10.24\,\mu$s for the signal phase; the reset phase usually uses a shorter ramp. If the line time is ≈ 12 µs, a 2,048-row frame takes $2048 \times 12\,\mu\text{s} = 24.6$ ms → ≈ 40 fps. Switching to 10-bit shortens the ramp to $1024/400\,\text{MHz} = 2.56\,\mu$s — which is why many sensors run faster in 8/10-bit mode. Numbers are illustrative; actual clocks are sensor-specific.

## Quantisation error and quantisation noise

For an ideal ADC with rounding (mid-tread), the difference between the input and the reconstructed value lies within **±½ LSB**. If the input is "busy" (noise of more than about one LSB), the error is uniformly distributed over one LSB, with variance

$$
\sigma_q^2 = \int_{-1/2}^{1/2} x^2\,dx = \frac{1}{12}\ \text{LSB}^2 \quad\Rightarrow\quad \sigma_q = \frac{\text{LSB}}{\sqrt{12}} \approx 0.289\ \text{LSB}
$$

### Mid-tread vs mid-rise

| Convention | Code k represents | Decision thresholds | Zero input |
|---|---|---|---|
| **Mid-rise** ("truncating", floor) | $[k\cdot\text{LSB},\ (k+1)\cdot\text{LSB})$ | at $k \cdot$ LSB | sits at the lower edge of code 0's interval |
| **Mid-tread** ("rounding") | $[(k-\tfrac12)\text{LSB},\ (k+\tfrac12)\text{LSB})$ | at $(k-\tfrac12)$ LSB | lies in the middle of code 0 |

With truncation the average error is −½ LSB (a constant bias), with rounding it is zero. In image sensors this bias disappears in the black-level offset anyway.

## Worked example: 1 V into a 12-bit ADC with a 2 V reference

> [!EXAMPLE] The question
> A photosite produces 1.000 V at the ADC input. $V_{ref}$ = 2.000 V. ADC resolution N = 12 bits. What code comes out, and how is it stored?

### Step 1 — the ideal code

$$
D = \frac{V_{in}}{V_{ref}} \cdot 2^N = \frac{1.000}{2.000} \cdot 4096 = 0.5 \times 4096 = 2048
$$

$2048 = 2^{11}$ = **0x800** = binary `1000 0000 0000` — exactly the most significant bit set and all others zero. Half of full scale is "MSB on".

### Step 2 — the endpoint conventions

**The "$2^N$" convention** (used above, standard for most converter data sheets):

* $\text{LSB} = V_{ref}/2^N = 2/4096 = 488.28\,\mu$V.
* Code $k$ represents the interval $[k\cdot\text{LSB},\ (k+1)\cdot\text{LSB})$.
* Code 2048 covers $[2048 \times 488.28\,\mu\text{V},\ 2049 \times 488.28\,\mu\text{V}) = [1.000000,\ 1.000488)$ V.
* The top code 4095 is reached at $4095 \times 488.28\,\mu\text{V} = 1.999512$ V $= V_{ref} - 1$ LSB. The value $V_{ref}$ itself is never represented — it would need code 4096, which does not fit in 12 bits.

**The "$2^N - 1$" convention** (common in software and some textbooks, where $V_{ref}$ maps exactly to the top code):

$$
D = \frac{V_{in}}{V_{ref}} \cdot (2^N - 1) = 0.5 \times 4095 = 2047.5
$$

Rounding gives **2048** (both round-half-up and round-half-to-even land on 2048, because 2048 is even); truncation gives **2047**. In hardware the tie never occurs exactly — noise decides. The LSB here is $2/4095 = 488.40\,\mu$V.

> [!NOTE] Why the answer is "≈ 2048", not "exactly 2048"
> 1.000 V sits *exactly on a decision threshold* in the truncating $2^N$ convention (the boundary between 2047 and 2048). A real ADC with a few hundred µV of noise, offset and gain error will output 2047 and 2048 (and neighbours) with roughly equal probability. Exact-threshold inputs are a classroom idealisation; the robust statement is **D ≈ 2048 ± noise**.

### Step 3 — what a real sensor adds

* **Black-level offset**: sensors add a pedestal so that noise around zero is not clipped. Assume a black level of 64 DN (an example value — read the actual value from the `BlackLevel` feature): the output would be ≈ 2112 DN for the same photo-signal, and the ISP or your software subtracts 64 again.
* **Temporal noise**: shot and read noise make the code fluctuate frame to frame (e.g. ±10 DN rms).
* **Gain and offset errors** of the ADC and PGA, and FPN between columns (corrected on chip).

