An industrial camera is a small embedded computer with an image sensor attached. When you call `grab()` in an SDK, you start a chain of events. A trigger edge crosses an opto-coupler. Firmware writes sensor registers over I²C. The pixel array integrates charge, the column ADCs convert it, and serial lanes carry the codes into an FPGA or SoC. That device corrects, buffers and packetises the data, and a USB or Ethernet PHY drives it onto a cable. This module goes through that hardware block by block. The goal is that when a camera drops frames, runs hot or refuses to trigger, you know which block to suspect.

> [!NOTE] Scope and epistemic status
> Manufacturers rarely publish full schematics. The generic architecture here is a **simplified educational model** of common designs. The Intel RealSense D4 case study uses only statements from Intel's public D400-series datasheet (document 337029) and Intel-authored papers, and labels inferred details explicitly.

## The camera as an embedded system

Every industrial area-scan camera has to do the same six jobs, whatever the vendor:

1. **Convert light to numbers**: image sensor with on-chip ADCs.
2. **Move and buffer the numbers**: a sensor receiver, a frame-buffer memory and a data mover.
3. **Condition the numbers**: defect-pixel correction, LUTs, binning, sometimes debayering or compression (the ISP functions).
4. **Control and time everything**: firmware on a CPU, clock generation, trigger and strobe I/O.
5. **Ship the numbers to a host**: a USB 3 device controller or Ethernet MAC plus PHY, or a CoaXPress / Camera Link transmitter.
6. **Survive the factory**: power regulation from PoE or a cable supply, thermal design, EMC and isolated I/O.

```widget
diagram:m17-camera-block
```

### Typical data flow, step by step

> [!MODEL] Data flow in a typical USB3 Vision / GigE Vision camera
> 1. A host writes `AcquisitionStart` through GenICam. The firmware translates this into sensor register writes over I²C or SPI and arms the trigger logic.
> 2. An external trigger edge arrives on an opto-isolated input. FPGA logic debounces it, applies `TriggerDelay` and fires the sensor's exposure start. It can also drive a strobe output that fires the light.
> 3. The sensor exposes, then reads out row by row. Column-parallel ADCs digitise each row, and the sensor serialises the codes on LVDS, SLVS, SLVS-EC or MIPI CSI-2 lanes.
> 4. The receiver in the FPGA or SoC deserialises the lanes, aligns them and rebuilds pixel words and line/frame boundaries.
> 5. Pixel-domain processing runs: defect correction, flat-field, LUT, binning or ROI, pixel-format packing (e.g. `Mono12p`).
> 6. The frame is written to DDR. This frame buffer absorbs the difference between the sensor's burst readout rate and the link rate, and it holds frames for resend or under host back-pressure.
> 7. A packetiser reads the buffer and wraps the data in U3V leader/payload/trailer transfers or in GVSP packets.
> 8. The USB 3 device controller or the Ethernet MAC hands symbols to the PHY, which drives the cable.

The single most important architectural idea is **decoupling through buffering**. The sensor reads out at its own pixel-clock-defined rate, which is often much faster than the link. The link drains at its own rate. The frame buffer between them decides how long a burst the camera can sustain before frames must be dropped.

## Engineering dossier: the camera platform

| Aspect | Detail |
|---|---|
| What is it? | The electronics around an image sensor that make it a networked, triggerable, configurable measuring instrument |
| Why is it needed? | A bare sensor outputs high-speed serial pixel streams with no protocol, no buffering, no isolation and no standard API |
| Physical / mathematical principle | Synchronous digital logic, serial links, memory bandwidth (bytes/s = width × clock × efficiency), power conversion efficiency, heat flow |
| Internal operation | Sensor → receiver → processing → DDR buffer → packetiser → interface controller → PHY, all under firmware control |
| Hardware involved | CMOS sensor, FPGA or SoC, DDR3/DDR4/LPDDR, SPI/QSPI NOR flash, oscillator + PLLs, USB 3 device controller or Ethernet MAC/PHY, opto-couplers, DC/DC converters, LDOs |
| Algorithms / protocols | I²C/SPI register access, MIPI CSI-2 / SLVS-EC, GenICam GenApi, USB3 Vision, GigE Vision, IEEE 1588 PTP |
| Input representation | Photons; trigger edges; GenICam register writes |
| Output representation | Packetised pixel data in a PFNC pixel format plus chunk data (timestamp, frame ID, exposure) |
| Interface to next component | Cable and host interface card: USB host controller, NIC or frame grabber |
| Key engineering parameters | Max frame rate, buffer size (MB or frames), trigger latency and jitter, power (W), operating temperature, MTBF |
| Selection & configuration | Choose by sensor, interface bandwidth, buffer depth, I/O count, power budget, housing and IP rating |
| Common misconceptions | "The sensor speed is the camera speed". In practice the interface and the buffer usually limit sustained fps |
| Limitations | Buffer fills under sustained over-subscription; heat raises dark current; firmware features are vendor-specific beyond SFNC |
| Troubleshooting | Check `DeviceTemperature`, frame/packet counters, trigger counters, the firmware version and the power source |
| Industrial use | Every inspection station; the same platform is reused across many sensor variants in a vendor's product family |
