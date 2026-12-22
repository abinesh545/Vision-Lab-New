## USB standards and naming

| Specification | Year (approx.) | Signalling rate | Encoding | Wire pairs used for data |
|---|---|---|---|---|
| USB 1.0 / 1.1 | 1996 / 1998 | Low-Speed 1.5 Mbit/s, Full-Speed 12 Mbit/s | NRZI + bit stuffing | 1 pair, half-duplex |
| USB 2.0 | 2000 | + High-Speed 480 Mbit/s | NRZI + bit stuffing | 1 pair, half-duplex |
| USB 3.0 | 2008 | SuperSpeed 5 Gbit/s | 8b/10b + scrambling | +2 pairs, dual-simplex |
| USB 3.1 | 2013 | Gen 1 5 Gbit/s, Gen 2 10 Gbit/s | Gen 2: 128b/132b | 1 TX + 1 RX pair |
| USB 3.2 | 2017 | Gen 1 5, Gen 2 10, **Gen 2x2 20 Gbit/s** | Gen 2x2: two lanes of 10 Gbit/s (Type-C only) | 2 TX + 2 RX pairs |
| USB4 (v1.0 / v2.0) | 2019 / 2022 | 20/40 Gbit/s; v2.0 up to 80 Gbit/s | Tunnelling architecture (USB 3, PCIe, DP) | Type-C only |

> [!VERIFIED] USB-IF naming guidance
> USB-IF's *USB Data Performance Language Usage Guidelines* (January 2024) state that the USB4 and USB 3.2 specifications identify five transfer rates (80, 40, 20, 10 and 5 Gbps). Consumer-facing names should be **"USB 80Gbps", "USB 40Gbps", "USB 20Gbps", "USB 10Gbps" and "USB 5Gbps"**. Terms such as "USB 3.2", "SuperSpeed Plus" and "Enhanced SuperSpeed" are defined in the specifications but "are not intended to be used in product names, messaging, packaging". The earlier USB 3.2 guidelines defined USB 3.2 Gen 1 = 5 Gbps, Gen 2 = 10 Gbps and Gen 2x2 = 20 Gbps (two lanes of 10 Gbps).
> Sources: [USB-IF Data Performance Language Usage Guidelines (2024)](https://www.usb.org/sites/default/files/usb_data_performance_language_usage_guidelines_jan_2024_0.pdf), [USB 3.2 Language Usage Guidelines](https://www.usb.org/sites/default/files/USB_3_2_Language_Product_and_Packaging_Guidelines_FINAL.pdf).

> [!MISCONCEPTION] "USB 3.0, USB 3.1 Gen 1 and USB 3.2 Gen 1 are different speeds"
> They are the **same 5 Gbit/s SuperSpeed signalling**. Each new specification absorbed the previous one and renamed it. Camera datasheets still say "USB 3.0" or "USB 3.1 Gen 1"; for throughput planning they are identical. Most USB3 Vision cameras use 5 Gbit/s.

## Electrical layer: what actually moves in the wire

### Electron drift vs signal propagation

A common mental model is that "electrons carry the bits down the cable". They do not, in any useful sense.

### Worked example: drift velocity in a USB VBUS conductor

> [!ASSUMPTION] Inputs
> Current $I = 0.5$ A in a copper conductor of cross-section $A = 0.205\ \text{mm}^2$ (about 24 AWG). Free-electron density of copper $n \approx 8.5 \times 10^{28}\ \text{m}^{-3}$, $q = 1.602 \times 10^{-19}$ C.

> [!CALCULATED] Drift velocity
> $$
> v_d = \frac{I}{nqA} = \frac{0.5}{8.5\times10^{28} \times 1.602\times10^{-19} \times 2.05\times10^{-7}} \approx 1.8 \times 10^{-4}\ \text{m/s}
> $$
> That is about **0.18 mm/s**. An electron would need over four hours to drift along a 3 m cable.

The **signal**, however, is an electromagnetic wave guided *between* the two conductors of a pair, travelling in the dielectric. Its velocity is $v = c/\sqrt{\varepsilon_{r,\text{eff}}}$. For typical cable dielectrics this is about **0.6–0.75 c**, roughly 4.5–5.5 ns per metre.

> [!CALCULATED] Bits "in flight" on a 3 m SuperSpeed cable
> Propagation delay ≈ 3 m × 5 ns/m = 15 ns. One unit interval at 5 Gbit/s is 1/5×10⁹ = 200 ps. So about 15 ns / 0.2 ns = **75 bits** are on the cable at any instant. The cable is a transmission line, not a "wire": its characteristic impedance, loss and reflections matter.

### Differential signalling

USB data use **differential pairs**: two conductors carry equal and opposite voltages, and the receiver looks only at the difference $V_+ - V_-$.

- **Common-mode rejection**: noise couples almost equally onto both conductors of a tightly twisted or coupled pair, and subtracting cancels it.
- **Low emission**: opposite currents produce fields that largely cancel, so the pair radiates less.
- **Controlled impedance**: USB specifies about **90 Ω differential** impedance for the data pairs. Mismatches at connectors, vias or cheap cables cause reflections that close the eye.
- **Low swing**: USB 2.0 High-Speed uses roughly 400 mV differential; SuperSpeed transmitters swing several hundred mV, and the receivers must work with a much smaller eye after cable loss.

### Half-duplex vs full-duplex

- **USB 2.0**: one pair (D+/D−) carries traffic in **both directions, taking turns** (half-duplex). The host schedules everything; a device speaks only when polled.
- **SuperSpeed**: one pair for TX and one for RX, a **dual-simplex** arrangement. Data and acknowledgements flow simultaneously. The USB 2.0 pair remains alongside, and a SuperSpeed device also implements USB 2.0 for fallback.
