## Image sensor and on-sensor ADC

Modern industrial CMOS sensors are **systems-on-chip in their own right**. Besides the pixel array, they integrate column amplifiers, column-parallel ADCs (single-slope or SAR), a timing generator, a register bank, a temperature sensor and a high-speed serial output. From the camera electronics' point of view the sensor is a peripheral. It is configured by register writes and it outputs a digital stream.

| Sensor block | What the camera electronics see |
|---|---|
| Pixel array (global or rolling shutter) | Exposure start/stop pins or register-timed exposure |
| Column ADCs (10/12-bit typical) | Digital codes; bit depth is selectable through registers |
| Analog gain / black level | Registers written by firmware when you change `Gain` / `BlackLevel` |
| Timing generator | Requires an input reference clock, typically from a crystal oscillator, and the PLL settings in registers |
| Output serialiser | 1…N serial lanes (LVDS, SLVS, SLVS-EC or MIPI CSI-2) that must be deskewed and decoded |
| Temperature diode / register | Read by firmware and exposed as `DeviceTemperature` (selector `Sensor`) on many cameras |

> [!PRINCIPLE] On-sensor digitisation
> Putting the ADC on the sensor keeps the sensitive analogue signal on-chip over micrometre distances. Only robust digital signals then cross the PCB. This is why modern camera boards can place a noisy FPGA and switching regulators a few centimetres from the sensor.

## Processing devices: FPGA, DSP, SoC, MCU and vision processors

| Device | Strength | Typical role in a camera | Weakness |
|---|---|---|---|
| **FPGA** | Massively parallel, deterministic per-pixel pipelines; reprogrammable I/O standards | Sensor receiver, ISP-lite (DPC, LUT, binning), packetiser, trigger logic, often a soft CPU | Power and cost per gate; long development cycles |
| **DSP** | Efficient multiply-accumulate on streams | Older smart cameras, audio-rate control loops | Per-pixel image work at GPix/s exceeds most DSPs |
| **SoC** (ARM cores + hard peripherals) | Runs Linux, hard USB/Ethernet/DDR controllers, sometimes a hard ISP | Embedded/smart cameras, MIPI-based boards | Fixed pipelines; MIPI input limits |
| **Microcontroller (MCU)** | Cheap, low power, simple firmware | Housekeeping: power sequencing, fan/heater, LEDs, sometimes the GenICam register server in a simple camera | No pixel-rate throughput |
| **Vision processor / ASIC** | Hard-wired algorithm at very low power per operation | Stereo depth (Intel RealSense D4), neural-network accelerators, JPEG/H.264 encoders | Algorithm fixed in silicon; you tune parameters, not code |
| **ISP** (block or chip) | Colour pipeline: black level, debayer, white balance, CCM, gamma, noise reduction | Colour cameras that output RGB/YUV; webcams; UVC devices | Destroys raw radiometry if you need it |

> [!MISCONCEPTION] "Every camera debayers internally"
> Most industrial colour cameras can output **raw Bayer** formats (`BayerRG8`, `BayerRG12p` …) and do the debayering in the host SDK. Internal debayering is optional and triples the data volume (RGB8 = 3 bytes per pixel vs 1 for Bayer8). Check which pixel format your application really sets.

### Engineering dossier: FPGA-based camera core

| Aspect | Detail |
|---|---|
| What is it? | Programmable logic that implements the camera's pixel data path and timing |
| Why is it needed? | Sensors output proprietary serial formats at Gbit/s that no off-the-shelf processor can ingest deterministically |
| Physical / mathematical principle | Pipelined synchronous logic: throughput = pixels per clock × clock frequency |
| Internal operation | SerDes / IDELAY deskew → word alignment → line FIFO → processing pipeline → DDR controller → packetiser DMA |
| Hardware involved | FPGA fabric, hard SerDes, DDR controller IP, block RAM line buffers, configuration flash |
| Algorithms / protocols | Lane alignment training patterns, CRC/ECC on packets, AXI-Stream style internal buses |
| Input representation | Serial lanes from the sensor |
| Output representation | Buffered, formatted pixel words to the interface controller |
| Interface to next component | Parallel bus (e.g. a GPIF-style interface) to a USB 3 controller, or an internal MAC to an RGMII/SGMII PHY |
| Key engineering parameters | Logic utilisation, pixel clock (e.g. 2–4 px/clock at 150–250 MHz), DDR bandwidth, power |
| Selection & configuration | Firmware updates may change the bitstream; keep the camera firmware matched to the SDK version |
| Common misconceptions | "The FPGA runs software". It runs a configured circuit. Any CPU inside is a separate soft or hard core |
| Limitations | Fixed resources; new features may not fit the device |
| Troubleshooting | Corrupted images after a firmware update suggest a failed flash write; re-flash with the vendor tool |
| Industrial use | Most high-performance GigE Vision, USB3 Vision, CoaXPress and Camera Link cameras |

## Memory: DDR frame buffer and flash

**Frame buffer (DDR SDRAM).** This is volatile memory sized from tens of MB to over 1 GB. Its two jobs are (1) to *absorb bursts*, for example when a sensor reads a frame in 5 ms but the link needs 20 ms to transmit it, and (2) to *retain frames for retransmission*, as in GigE Vision packet resend. The DDR must sustain the write rate and the read rate simultaneously, so the required memory bandwidth is at least twice the sensor data rate plus refresh and arbitration overhead.

### Worked example: how many frames fit in the buffer?

> [!ASSUMPTION] Inputs
> Buffer 256 MiB = 268,435,456 bytes; 5.0 MP Mono12p frame (2448 × 2048 px, 1.5 bytes/px). The sensor bursts at 70 fps and the link drains at 40 fps.

> [!CALCULATED] Buffer depth and burst length
> Frame size = 2448 × 2048 × 1.5 = 7,520,256 bytes.
> Frames = 268,435,456 / 7,520,256 = 35.7, so **35 complete frames**.
> The buffer fills at 70 − 40 = 30 frames/s. The burst can last $N_{buf}/(f_{sensor}-f_{link})$ = 35/30 ≈ **1.2 s** before frames are dropped. That is about 82 frames captured in total, because the link drains frames during the burst.

**Flash memory (SPI/QSPI NOR, sometimes eMMC).** This is non-volatile and typically holds:

- the FPGA bitstream and/or CPU firmware image, often with a fail-safe "golden" copy;
- the **GenICam XML** description file, frequently zipped, which the host downloads at connection time (the register address is given by the bootstrap / manifest registers of the transport standard);
- factory calibration: defect-pixel maps, flat-field coefficients, colour matrices;
- **user sets** (`UserSetSave`/`UserSetLoad`) and the `UserSetDefault` selector applied at boot;
- the serial number, MAC address (GigE) and device user ID.
