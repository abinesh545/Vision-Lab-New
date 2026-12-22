## Interface controllers: USB 3 device controller, Ethernet MAC and PHY

The interface section always has two halves:

- a **controller**, which is digital logic implementing the protocol: the USB 3 device link and protocol layers with endpoint buffers and DMA, or the Ethernet MAC that builds frames, computes the FCS and checks addresses;
- a **PHY**, which is mixed-signal circuitry that drives and receives the analogue waveform: SerDes, equalisers, clock-and-data recovery, line drivers and hybrids.

> [!MODEL] Common partitions in USB3 Vision cameras
> (a) FPGA + a dedicated USB 3 peripheral controller chip connected by a wide parallel bus; the controller holds the USB PHY and endpoint FIFOs.
> (b) An FPGA with an integrated USB 3 device IP core and an external or hard-SerDes PHY.
> (c) An SoC with a hard USB 3 device controller.
> Vendors seldom document which they use. Treat any claim about a specific camera's partitioning as unverified unless it comes from the vendor.

For GigE Vision, the MAC is often in the FPGA and connects through RGMII (4-bit DDR at 125 MHz for 1 Gbit/s) or SGMII to an external **1000BASE-T PHY** chip. The PHY implements the four-pair PAM-5 signalling, echo cancellation and auto-negotiation (see the GigE module). For 5GBASE-T/10GBASE-T cameras, the PHY is a much more power-hungry device, which is one reason 10GigE cameras run hotter.

> [!TIP] Hardware offload matters
> GigE Vision packet resend requires the camera to keep recently sent data in DDR and to re-packetise on demand. USB 3 retries happen inside the link layer automatically. Either way, a deeper camera buffer means more tolerance to host hiccups.

See [the USB module](/learn/usb) and [the GigE module](/learn/gige-interfaces) for the protocol details.

## Power regulation: from cable to sensor rails

| Source | Budget at the camera | Notes |
|---|---|---|
| USB 2.0 VBUS | 5 V × 500 mA = 2.5 W | Insufficient for most USB 3 industrial cameras |
| USB 3.x VBUS (Standard-A/Micro-B) | 5 V × 900 mA = 4.5 W | Typical USB3 Vision camera budget |
| USB Type-C current advertisement | 5 V × 1.5 A or 3 A | Via CC pull-up; USB PD can negotiate more |
| PoE IEEE 802.3af (Type 1) | 12.95 W at the powered device | Common for GigE cameras |
| PoE IEEE 802.3at (Type 2) | 25.5 W at the powered device | Cameras with heaters, larger sensors |
| Aux 12–24 V via I/O connector | Vendor-defined | Often wide input range, reverse-polarity protected |

> [!ESTIMATE] Typical PoE and USB budgets
> The PoE figures are the commonly quoted powered-device limits of IEEE 802.3af/at. USB figures are the default (non-PD) VBUS limits. Confirm the exact limits against the standard and your switch or port documentation.

Inside the camera, a **power tree** converts the input:

1. Input protection: TVS diode, reverse-polarity protection, inrush limiting; a PoE PD controller with a classification resistor and isolated DC/DC.
2. **Switching buck converters**, 85–95 % efficient, for high-current digital rails: FPGA core (~0.9–1.0 V), DDR (1.2–1.5 V), I/O (1.8/3.3 V).
3. **Low-noise LDOs** for **sensor analogue rails** (pixel supply, ADC reference). Switching ripple coupled into these rails appears as **row noise or banding** in images.
4. **Sequencing**: many sensors and FPGAs require rails to come up in a specific order.

> [!MISCONCEPTION] "Power is just a connector spec"
> Industrial camera power is a noise problem as much as an energy problem. A camera that works on a lab supply but shows horizontal banding on a noisy 24 V machine supply is a power-integrity problem in the power tree, not an image-processing one.

## Thermal considerations

Almost all the electrical power a camera draws ends up as heat in its housing. A 4 W camera in a small aluminium cube may run 15–25 °C above ambient (ESTIMATE; it depends on mounting).

| Effect | Mechanism | Consequence |
|---|---|---|
| **Dark current** | Thermal generation of electron-hole pairs in silicon; roughly exponential in temperature | Higher dark noise and hot pixels at long exposures |
| **Hot pixels** | Defect sites with much larger dark current | More visible as temperature rises; defect maps calibrated at one temperature miss new ones |
| **Black-level drift** | Temperature-dependent offsets in the analogue chain | Changes measured grey values; affects radiometric applications |
| **Mechanical drift** | Thermal expansion of housing and lens mount | Focus and image-position shift; critical for metrology and stereo calibration |
| **Electronics lifetime** | Arrhenius-type ageing of capacitors and semiconductors | Lower MTBF at high case temperature |

> [!ESTIMATE] Dark-current doubling
> A frequently quoted rule of thumb for silicon image sensors is that dark current **doubles every ~6–8 °C** of temperature rise. The actual coefficient is sensor-specific; EMVA 1288 datasheets report dark current and sometimes its temperature dependence.

**Practical measures:** mount the camera to a metal bracket (heat sinking through the mount), avoid enclosing it in still air, read `DeviceTemperature` in your application and log it with each image batch, and respect the vendor's maximum *housing* temperature (often specified at the case, e.g. 50–65 °C). Leave the camera running for a warm-up period before metrology calibration. Stereo and triangulation systems are especially sensitive to thermally induced baseline changes.
