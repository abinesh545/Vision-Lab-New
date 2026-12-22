## GenICam: the software layer that unifies interfaces

GenICam (hosted by EMVA) makes cameras on different interfaces look the same to software:

| Module | Role |
|---|---|
| **GenApi** | XML schema that describes every camera feature (name, type, register address, min/max, dependencies, formulas). The XML file lives on the camera |
| **SFNC** (Standard Features Naming Convention) | Common names and semantics: `ExposureTime`, `Gain`, `TriggerMode`, `PixelFormat`, `Width` … |
| **PFNC** (Pixel Format Naming Convention) | Precise names and bit layouts: `Mono8`, `Mono12p`, `BayerRG12p`, `RGB8` … |
| **GenTL** | A C API between a **producer** (a transport-layer library, `.cti` file, supplied per interface by vendors) and a **consumer** (your SDK or a library such as HALCON or Aravis-like tools) |
| **GenCP** | A generic control protocol, used by USB3 Vision and others |
| **GenDC** | Generic data container for complex payloads (3D, multi-part) |

> [!TIP] One application, many interfaces
> Because GigE Vision, USB3 Vision, CoaXPress and Camera Link HS cameras all expose GenApi XML and are reachable through GenTL producers, the same application code can drive all of them. Interface-specific tuning (packet size, resend, link limits) remains different.

## Other camera interfaces

### USB3 Vision

GenICam over USB 3 bulk transfers, with a practical ≈ 350–420 MB/s at 5 Gbit/s, plug-and-play, typical passive cables of a few metres, and 4.5 W of bus power. Reliability comes from USB link-level retry rather than resend. Covered in depth in [the USB module](/learn/usb).

### MIPI CSI-2

A board-level sensor interface with lanes rather than a networked camera protocol. It delivers several Gbit/s on a few centimetres of trace or flex; longer reach requires SerDes bridges (e.g. automotive-style GMSL or FPD-Link). It has no GenICam by itself; Linux uses V4L2/libcamera or vendor stacks. See [camera hardware](/learn/camera-hardware).

### Camera Link

A point-to-point interface (AIA, 2000) based on **Channel Link** LVDS serialisers. It always needs a **frame grabber**.

| Configuration | Bits per clock | Rate at 85 MHz |
|---|---|---|
| Base | 24 | 2.04 Gbit/s ≈ 255 MB/s |
| Medium | 48 | ≈ 510 MB/s |
| Full | 64 | ≈ 680 MB/s |
| 80-bit ("Deca") | 80 | ≈ 850 MB/s |

> [!ESTIMATE] Camera Link figures
> These are the commonly quoted maxima at the 85 MHz pixel clock. Cable length is typically up to ~10 m, and less at the highest clock rate. **Power over Camera Link (PoCL)** supplies small cameras. Camera Link uses dedicated serial (UART) lines for control and LVDS lines for triggers (CC1–CC4), which gives very low, deterministic trigger latency. Confirm against the A3 specification and grabber documentation.

### CoaXPress (CXP)

A JIIA standard (v1.0 in 2010; v2.0 in 2019) that sends high-speed serial data over **75 Ω coaxial cable**, with a low-speed **uplink** for control and triggers, and power on the same coax.

> [!VERIFIED] CoaXPress 2.0 key figures
> Downlink rates CXP-1 … CXP-12, up to **12.5 Gbit/s per coax connection**; uplink **41.6 Mbit/s** for CXP-10/12 (20.83 Mbit/s for lower rates); **PoCXP ≈ 13 W available at the device** per connection; links aggregate connections (e.g. 4 × CXP-12 = 50 Gbit/s). Sources: [Euresys CoaXPress 2.0 white paper](https://multipix.com/wp-content/uploads/2019/10/Euresys_WhitePaper_CoaXPress2.0.pdf), [Active Silicon CoaXPress resources](https://www.activesilicon.com/resources/coaxpress/), [CoaXPress consortium](https://www.coaxpress.com/).

CXP uses 8b/10b coding on the downlink, so a CXP-12 connection carries at most 12.5 × 0.8 / 8 = **1.25 GB/s** of payload before packet overhead. Reach at CXP-12 is quoted at about 30–40 m depending on cable, and 100 m or more at lower rates. A frame grabber is required, which gives deterministic DMA into host memory, trigger I/O on the grabber and very low CPU load.

### Engineering dossier: CoaXPress

| Aspect | Detail |
|---|---|
| What is it? | A high-speed point-to-point camera link over coax with uplink, trigger and power |
| Why is it needed? | GigE and USB cannot carry multi-GB/s sensor output with deterministic latency |
| Physical / mathematical principle | 75 Ω coax transmission line, 8b/10b coded serial at up to 12.5 Gbit/s |
| Internal operation | Camera packetises stream data; grabber receives on 1–8 connections, reassembles, DMAs into RAM |
| Hardware involved | CXP transmitter/equaliser in camera; DIN 1.0/2.3 or HD-BNC connectors; frame grabber (PCIe) |
| Algorithms / protocols | CXP packet protocol, GenICam/GenTL, trigger packets on uplink |
| Input representation | Sensor data in camera |
| Output representation | Frames in host RAM via grabber DMA |
| Interface to next component | Grabber's GenTL producer / SDK |
| Key engineering parameters | Connections × speed grade, cable type/length, PoCXP budget |
| Selection & configuration | Match grabber to connection count and speed; use specified coax |
| Common misconceptions | "Coax is old technology". At 12.5 Gbit/s it is a carefully equalised high-speed channel |
| Limitations | Grabber cost; point-to-point only; PCIe slot required |
| Troubleshooting | Link discovery at lower speed means cable/connector loss; check grabber link status, CRC counters |
| Industrial use | High-speed inspection, line-scan, semiconductor, battery and display inspection |
