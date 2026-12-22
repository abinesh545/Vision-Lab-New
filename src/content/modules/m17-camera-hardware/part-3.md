## Camera firmware and the GenICam register map

Camera firmware is the layer that turns **GenICam features** into **hardware actions**.

> [!MODEL] Boot sequence of a typical FPGA-based camera
> 1. Power rails come up in a defined order. A supervisor or MCU releases reset only when every rail is in tolerance.
> 2. The FPGA loads its bitstream from flash. If the CRC fails, it falls back to a golden image.
> 3. The CPU (soft or hard core) boots its firmware, initialises DDR (memory training), the PHY and the sensor.
> 4. Firmware loads factory calibration and the `UserSetDefault` parameters into the register map.
> 5. The interface comes up: USB enumeration, or for GigE an IP configuration through DHCP, then LLA (169.254.x.x) or a persistent IP.
> 6. The host reads bootstrap registers, downloads the GenICam XML and builds a node map.

The **register map** is a flat address space. Some registers are standardised by the transport layer: GigE Vision bootstrap registers and USB3 Vision ABRM/SBRM/SIRM. The rest are vendor-defined and described in the XML. When you set `ExposureTime = 5000` in an SDK, GenApi uses the XML to find the register address, the data type and the conversion formula. The transport layer then sends a write command (a GVCP WRITEREG, or a GenCP write over USB), and the firmware's handler translates the value into sensor timing registers.

> [!MISCONCEPTION] "GenICam is a driver"
> GenICam is a **set of standards**: GenApi (XML feature description), SFNC (standard feature names), GenTL (transport-layer API) and PFNC (pixel format names), among others. It describes and accesses features, but the camera firmware still implements them. Two cameras can both expose `ExposureTime` with very different minimum steps and latencies.

## Clock generation: oscillators, PLLs and pixel clocks

A camera typically has one or a few crystal oscillators (for example 24 MHz, 25 MHz or 125 MHz references). Everything else is synthesised by **phase-locked loops (PLLs)**:

$$
f_{out} = f_{ref} \cdot \frac{N}{M \cdot P}
$$

where $N$ is the feedback divider and $M$, $P$ are the input and output dividers. Inside the sensor, a PLL produces the ADC/readout clock and the serial bit clock. In the FPGA, PLLs produce the DDR clock, the internal pixel-processing clock and the SerDes reference. The Ethernet PHY needs a 25 MHz or 125 MHz reference, and USB 3 PHYs need a low-jitter reference as well.

- **Pixel clock** is the rate at which pixel values move through a given part of the pipeline. It is not one global number: the sensor's internal readout, its serial link and the FPGA pipeline (which may process 2–8 pixels per clock) all have different "pixel clocks".
- **Jitter** on the serial-link reference closes the eye diagram and causes bit errors; jitter on the trigger path shows up as exposure-start uncertainty.
- **Timestamp clock**: GigE Vision and USB3 Vision cameras expose a timestamp counter. With PTP (IEEE 1588), GigE cameras discipline this counter to a network grandmaster.

## Trigger inputs, strobe outputs and GPIO

| Aspect | Detail |
|---|---|
| What is it? | Electrical I/O lines that synchronise exposure to the process (encoder, PLC, light barrier) and the light to the exposure |
| Why is it needed? | Software triggers have millisecond-level jitter; hardware triggers reach microsecond-level determinism |
| Physical / mathematical principle | Opto-coupler: an LED in the input current loop drives a phototransistor on the isolated side, giving galvanic isolation and ground-loop immunity |
| Internal operation | Input → opto-coupler → Schmitt trigger → FPGA debounce filter (`LineDebouncerTime`) → edge detect (`TriggerActivation`) → `TriggerDelay` → exposure start; `LineSource = ExposureActive` routes exposure to a strobe output |
| Hardware involved | Opto-couplers, current-limiting resistors, protection diodes, open-collector or push-pull output drivers, the FPGA |
| Algorithms / protocols | SFNC: `TriggerSelector`, `TriggerMode`, `TriggerSource = Line0`, `LineSelector`, `LineMode`, `LineInverter`, `TimerSelector`; `Counter` features |
| Input representation | Voltage level, e.g. a 24 V PLC signal (check the camera's input thresholds) |
| Output representation | Exposure start event; strobe pulse; event messages to the host |
| Interface to next component | Sensor exposure control; lighting controller |
| Key engineering parameters | Input threshold voltages, minimum pulse width, propagation delay (opto-couplers add µs), output current, isolation voltage |
| Selection & configuration | Match PLC logic levels; use push-pull outputs for fast strobe edges; add pull-ups for open-collector outputs |
| Common misconceptions | "Trigger latency is zero". Opto-coupler delay, debounce time, sensor exposure-start latency and the readout of a rolling-shutter sensor all add delay |
| Limitations | Opto-couplers limit edge speed and the maximum trigger frequency; long unshielded cables pick up noise |
| Troubleshooting | Double triggers: increase debounce or fix the encoder noise. Missed triggers: check `TriggerOverlap`, the frame rate limit and the counters (`AcquisitionTriggerMiss` / vendor equivalents) |
| Industrial use | Conveyor encoders, robot handshakes, multi-camera sync, strobed LED illumination |

## SPI and I²C: configuring the sensor and peripherals

- **I²C**: a 2-wire bus (SCL, SDA) with open-drain lines, pull-ups and a 7-bit address. Speeds are typically 100 kHz, 400 kHz or 1 MHz. Most sensors expose hundreds of 8/16-bit registers over I²C (MIPI also defines a compatible variant called CCI): exposure lines, gain, ROI, PLL settings, test patterns. It is cheap and slow, but configuration writes are rare.
- **SPI**: 4 wires (SCLK, MOSI, MISO, CS), push-pull, tens of MHz. It is used by some sensors for configuration and by almost every board for **boot flash** (QSPI uses 4 data lines). The Intel D4 vision processor lists "Serial Peripheral Interface for fast data transfer with external SPI flash" and "Integrated I2C ports" among its features (see the case study below).

> [!TIP] Why some settings take effect one frame late
> An exposure change travels: host → transport command → firmware → I²C write (tens of µs) → sensor shadow register → latched at the next frame boundary. Many sensors double-buffer registers so a change never corrupts the frame being read out. This is the hardware reason behind "the new exposure applies to frame N+1 or N+2".
