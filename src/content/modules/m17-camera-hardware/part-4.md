## MIPI CSI-2: the sensor-to-processor link

MIPI CSI-2 (Camera Serial Interface 2, MIPI Alliance) is the dominant sensor link in mobile and embedded vision. Many industrial sensors also offer it, and boards that use it include the Intel RealSense D4 board, NVIDIA Jetson camera modules and Raspberry Pi cameras. CSI-2 is a **board-level** interface with traces of a few centimetres up to a short flex cable. It is *not* a camera-to-PC cable interface.

### Protocol layers

| Layer | Function |
|---|---|
| PHY (D-PHY or C-PHY) | Electrical signalling: high-speed differential bursts plus low-power control states |
| Lane management | Distributes bytes round-robin across the data lanes and merges them at the receiver |
| Low-level protocol | Packets: **short packets** (frame start/end, line start/end) and **long packets** (pixel lines) |
| Pixel/byte packing | Maps RAW8/RAW10/RAW12/YUV/RGB pixels onto bytes (RAW10: 4 pixels in 5 bytes) |
| Application | The receiver writes frames into memory (V4L2, vendor drivers) |

**Packet structure.** A long packet has a 32-bit header: **Data Identifier** (virtual channel + data type), a 16-bit **word count** and an ECC byte that can correct single-bit header errors. The payload follows, then a 16-bit **CRC** footer. Short packets carry only the header, with the 16-bit field used as a frame or line number.

- **Data type (DT)** tells the receiver how to unpack the payload. Commonly used codes include 0x2A = RAW8, 0x2B = RAW10, 0x2C = RAW12, 0x1E = YUV422 8-bit and 0x24 = RGB888.
- **Virtual channel (VC)** lets several logical streams share one physical link, for example two sensors merged by a serialiser/aggregator, or image plus embedded metadata. The original 2-bit VC field gave 4 channels. Later CSI-2 versions extend the VC number space; check the specification version your SoC supports.

### MIPI ports vs lanes

This distinction confuses many datasheets readers:

- A **port** is one logical CSI-2 link, with one receiver instance and one sensor or aggregated stream.
- A **lane** is a physical channel inside a port. On **D-PHY**, a lane is a differential pair. Every port has **one clock lane** (a forwarded DDR clock) plus **1, 2 or 4 data lanes**. A 4-lane D-PHY port therefore uses 10 wires.
- On **C-PHY**, there is no clock lane. Data travel on **trios** (3 wires) using a 3-phase symbol encoding with an embedded clock, at about 2.28 bits per symbol (16 bits are mapped onto 7 symbols).

```widget
diagram:m17-mipi-lanes
```

> [!VERIFIED] Intel Vision Processor D4: MIPI capability
> Intel's D400-series datasheet lists "5 MIPI camera ports with each MIPI lane capable of handling data transfers of up to 750 Mbps" and specifies the D401/D405 OV9782 stereo imagers with "MIPI CSI-2, 2X Lanes". Source: [Intel RealSense D400 Series Datasheet, doc. 337029-017, §3.3.1 and Table 3-15](https://www.realsenseai.com/wp-content/uploads/2023/10/Intel-RealSense-D400-Series-Datasheet-September-2023.pdf).

> [!ESTIMATE] Per-lane rates by PHY generation
> D-PHY lane rates have grown from about 1 Gbit/s (v1.0) to several Gbit/s per lane in v2.x. C-PHY trios run at several Gsym/s. Exact maxima depend on the specification version and, in practice, on the specific SoC receiver, which is often well below the spec maximum. Always size a design against the **receiver's datasheet**, not the MIPI headline figure.

### Worked example: does the D405 imager fit its MIPI link?

> [!ASSUMPTION] Inputs
> OV9782 full array 1280 × 800 px, RAW10, 90 fps (the maximum depth/imager frame rate listed for the D405), 2 data lanes at 750 Mbit/s per lane (D4 per-lane maximum). Blanking and packet overhead are estimated at 15 %.

> [!CALCULATED] Link utilisation
> Payload rate = 1280 × 800 × 10 bit × 90 = 921.6 Mbit/s.
> With 15 % overhead: 921.6 × 1.15 ≈ 1,060 Mbit/s.
> Link capacity = 2 × 750 = 1,500 Mbit/s, so utilisation ≈ 1,060 / 1,500 ≈ **71 %**. It fits with margin.
> At 1 lane (750 Mbit/s) the same stream would **not** fit, which is why the datasheet specifies 2 lanes.

### Worked example: a high-resolution embedded camera

> [!ASSUMPTION] Inputs
> 12.3 MP sensor (4056 × 3040), RAW12, 30 fps, 4 D-PHY lanes, 10 % overhead.

> [!CALCULATED] Required lane rate
> Payload = 4056 × 3040 × 12 × 30 = 4,438,886,400 bit/s ≈ 4.44 Gbit/s.
> With overhead: 4.44 × 1.10 ≈ 4.88 Gbit/s, or **≈ 1.22 Gbit/s per lane** over 4 lanes. Any receiver supporting ≥ 1.5 Gbit/s/lane has margin; a receiver limited to 1.0 Gbit/s/lane would force a lower frame rate or RAW10.

```widget
calc:mipi-lane-bandwidth
```

### Engineering dossier: MIPI CSI-2

| Aspect | Detail |
|---|---|
| What is it? | A packetised serial interface from image sensor to processor over D-PHY lanes or C-PHY trios |
| Why is it needed? | It replaces wide parallel buses (pixel clock + 10–16 data lines + sync) with a few high-speed pairs; low pin count and power |
| Physical / mathematical principle | Low-swing differential signalling (D-PHY HS) with source-synchronous clocking; C-PHY 3-phase coding with embedded clock |
| Internal operation | Pixels → byte packing → lane distribution → HS bursts between LP states; receiver: lane merge → ECC/CRC check → unpack → DMA |
| Hardware involved | Sensor CSI-2 TX, SoC/FPGA CSI-2 RX + D-PHY/C-PHY, short PCB traces or flex, serialisers (GMSL/FPD-Link) for longer reach |
| Algorithms / protocols | Header ECC, payload CRC-16, VC/DT multiplexing |
| Input representation | Sensor pixel codes |
| Output representation | Frames in SoC memory |
| Interface to next component | ISP or DMA engine; V4L2 / vendor camera stack |
| Key engineering parameters | Lanes, lane rate, data type, VCs, max line length, receiver buffer |
| Selection & configuration | Lane count and lane rate in the device tree / driver must match the sensor registers exactly |
| Common misconceptions | "MIPI = a cable standard". CSI-2 is board-level; long reach needs a SerDes bridge |
| Limitations | Short reach; no standard industrial connector; no GenICam by itself |
| Troubleshooting | No image: lane count or rate mismatch, wrong data type, polarity swap, missing LP→HS transitions; ECC/CRC errors: signal integrity |
| Industrial use | Embedded vision boards, smart cameras, 3D modules (RealSense), robotics and automotive |
