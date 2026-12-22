A camera is a data source with a fixed appetite: every second it produces $W \cdot H \cdot \text{bpp} \cdot \text{fps}$ bits that must cross a cable, a host controller, a PCIe bus, system memory and finally your software — all without stalling. If any link in that chain is slower than the camera, frames are dropped. This module teaches you to compute the camera's data rate exactly, to separate **nominal line rate** from **usable payload throughput**, and to design with enough headroom that a production system runs for months without losing a frame.

The single most important rule of the module:

> [!PRINCIPLE] Nominal line rate is not application throughput
> "5 Gbit/s", "10 GigE" and "CXP-12" are *signalling* rates on the wire. Line encoding, packet headers, flow control, host controller scheduling, drivers and CPU load all sit between that number and the bytes your application receives. Never compare a camera's data rate directly with a nominal line rate; compare it with a **usable payload throughput** and keep headroom.

Frame-size arithmetic is in [Image Size & Pixel Calculations](/learn/image-size); timing (fps, exposure, readout) is in [FPS, Exposure & Acquisition](/learn/acquisition-timing); interface hardware detail lives in [USB Hardware & Communication](/learn/usb) and [GigE & Industrial Camera Interfaces](/learn/gige-interfaces).

## Data generation rate

### Engineering dossier: camera data rate

| Aspect | Detail |
|---|---|
| What is it? | The number of payload bits (or bytes) per second the camera produces in its configured mode. |
| Why is it needed? | It is the load that every downstream link must sustain: cable, switch, host controller, PCIe, memory, CPU, disk. |
| Physical / mathematical principle | $R = W \cdot H \cdot \text{bpp} \cdot f$ — pixels per frame × bits per pixel × frames per second. |
| Internal operation | Sensor readout fills the camera's frame buffer/FIFO; the interface engine drains it in packets at the link rate. |
| Hardware involved | Sensor, camera FPGA, frame buffer RAM, PHY, cable, host controller/NIC/frame grabber. |
| Algorithms / protocols | GigE Vision GVSP, USB3 Vision bulk streaming, CoaXPress stream packets, MIPI CSI-2 long packets, Camera Link parallel tap transfer. |
| Input representation | Width, height, pixel format, frame rate (and chunk/metadata size). |
| Output representation | bit/s (for link comparison) and B/s (for memory/disk comparison). |
| Interface to next component | Compared against the usable payload throughput of each link in the chain. |
| Key engineering parameters | ROI, pixel format, fps, `DeviceLinkThroughputLimit`, packet size, inter-packet delay. |
| Selection & configuration | Reduce bpp (Bayer instead of RGB, 8-bit instead of 12-bit) and ROI before buying a faster interface. |
| Common misconceptions | "Average rate is all that matters" — burst rate at line speed and buffer depth matter too. |
| Limitations | Compressed streams vary with content; design for worst-case frames. |
| Troubleshooting | Compare measured MB/s in the SDK statistics against the computed value; discrepancy = misconfigured format, ROI or fps. |
| Industrial use | Interface selection, PC sizing, multi-camera topology design. |

### The equation

$$
R_{\text{bit/s}} = W \times H \times \text{bpp} \times f_{\text{fps}}, \qquad
R_{\text{B/s}} = \frac{R_{\text{bit/s}}}{8}
$$

Add chunk data (timestamps, frame IDs, exposure values) and per-frame leader/trailer packets if they are significant; for megapixel images they are usually < 0.1 %.

```widget
calc:camera-bandwidth
```

### Unit discipline

| Expression | Value |
|---|---|
| 1 Gbit/s | 1,000 Mbit/s = 125 MB/s |
| 1 MB/s | 8 Mbit/s |
| 100 MB/s | 800 Mbit/s |
| 1 GB/s | 8 Gbit/s |
| 1 Gbps | Same as 1 Gbit/s (marketing spelling) |

Link rates are always decimal (Gbit/s = $10^9$ bit/s). Divide by 8 to get bytes per second; multiply by 8 to go the other way. The decimal vs binary distinction (MB vs MiB) adds another 4.86 % if a tool reports MiB/s — know which your SDK uses.

> [!MISCONCEPTION] "USB 3.0 = 5 Gbit/s of image data"
> USB 5Gbps (USB 3.2 Gen 1, formerly USB 3.0) signals at 5 Gbit/s but uses 8b/10b line coding, so only 4 Gbit/s (500 MB/s) of the wire rate carries data bytes at all. Packet headers, link-level flow control and host controller scheduling reduce that further. Real USB3 Vision cameras typically deliver in the region of 350–420 MB/s — about 2.8–3.4 Gbit/s — and that figure depends on the host controller.

## From line rate to usable throughput

The path from the number on the box to the bytes in your buffer is a series of losses:

```widget
diagram:m15-throughput-funnel
```

### Engineering dossier: protocol and encoding overhead

| Aspect | Detail |
|---|---|
| What is it? | All bits on the wire that are not image payload: line-code bits, packet headers/trailers, inter-frame gaps, handshakes, retransmissions, idle. |
| Why is it needed? | Line coding provides DC balance, clock recovery and error detection; headers provide addressing, sequencing, error checking. |
| Physical / mathematical principle | Efficiency = payload bits / total bits. Encoding efficiency is fixed (8/10, 128/132, 64/66); packet efficiency = payload / (payload + headers + gaps). |
| Internal operation | PHY encodes bytes into symbols; link layer frames packets; transport adds protocol headers. |
| Hardware involved | SerDes, PHY, MAC, host controller, NIC. |
| Algorithms / protocols | 8b/10b (USB 5Gbps, CoaXPress up to CXP-12, PCIe Gen1/2), 128b/132b (USB 10Gbps/20Gbps), 128b/130b (PCIe Gen3+), Ethernet framing + IP/UDP + GVSP. |
| Input representation | Payload bytes. |
| Output representation | Symbols on the wire at the nominal rate. |
| Interface to next component | Receiver decodes and strips headers, delivering payload to DMA. |
| Key engineering parameters | Encoding scheme, packet/MTU size, header sizes, inter-packet gaps, flow control behaviour. |
| Selection & configuration | Use jumbo frames on GigE (packet size ≈ 8–9 kB) to reduce header overhead and CPU interrupt rate. |
| Common misconceptions | "Overhead is a fixed 10 %" — it depends heavily on packet size and on host behaviour. |
| Limitations | Host-side effects (interrupt moderation, driver, OS scheduling) are not captured by spec arithmetic. |
| Troubleshooting | Measure: SDK statistics (MB/s, resends, lost packets), NIC counters, USB analyser. |
| Industrial use | Every interface datasheet "max throughput" already folds in these losses — check which ones. |

### Line encoding overhead

| Encoding | Used by | Data bits / line bits | Overhead |
|---|---|---|---|
| 8b/10b | USB 5Gbps, CoaXPress CXP-1…CXP-12, PCIe Gen1/Gen2, SATA | 8/10 = 80 % | 20 % of line rate |
| 128b/132b | USB 10Gbps, USB 20Gbps (USB 3.2 Gen 2, Gen 2×2) | 128/132 = 96.97 % | ≈ 3 % |
| 128b/130b | PCIe Gen3/Gen4/Gen5 | 98.46 % | ≈ 1.5 % |
| 64b/66b | 10GBASE-R optical Ethernet, 25G+ | 96.97 % | ≈ 3 % |
| None (raw HS bytes) | MIPI D-PHY high-speed mode | 100 % (overhead is in packets and LP transitions) | — |
| 16 bits per 7 symbols | MIPI C-PHY (3-phase) | 2.2857 bit/symbol | — |

For BASE-T Ethernet the 1 Gbit/s, 2.5, 5 and 10 Gbit/s figures are already **MAC data rates** — the multi-level PAM coding on the copper is hidden below them — so for Ethernet the overhead starts at framing.

### Packet overhead: a GigE Vision calculation

Per Ethernet frame on the wire there are fixed costs: preamble + start-of-frame delimiter (8 B), Ethernet header (14 B), FCS (4 B) and the inter-frame gap (12 B) = 38 B, plus IPv4 (20 B), UDP (8 B) and the GVSP header (8 B in standard ID mode).

$$
\eta = \frac{\text{MTU} - 20 - 8 - 8}{\text{MTU} + 38}
$$

| MTU (IP packet size) | GVSP payload per packet | Bytes on wire per packet | Efficiency | Max payload at 1 Gbit/s |
|---|---|---|---|---|
| 1500 B (standard) | 1464 B | 1538 B | 95.19 % | 118.98 MB/s |
| 9000 B (jumbo) | 8964 B | 9038 B | 99.18 % | 123.98 MB/s |

> [!CALCULATED] GigE payload ceiling
> $125 \text{ MB/s} \times 1464/1538 = 118.98$ MB/s; $125 \times 8964/9038 = 123.98$ MB/s. These are *theoretical* ceilings with zero idle time, no resends and no leader/trailer packets. Field-measured values are lower.

> [!ESTIMATE] Typical usable GigE Vision throughput
> Well-configured GigE Vision systems (jumbo frames, performance driver, dedicated NIC port) commonly sustain roughly 110–118 MB/s per camera link. Many vendors therefore quote "up to ~115 MB/s" or similar. Confirm with your camera and NIC.

### USB: what the spec arithmetic gives

- **USB 2.0 Hi-Speed** (480 Mbit/s): a high-speed bulk endpoint can move at most 13 packets × 512 B per 125 µs microframe: $13 \times 512 \times 8000 = 53.248$ MB/s theoretical. Practical is lower and shared with every device on the bus.
- **USB 5Gbps**: $5 \times 8/10 = 4$ Gbit/s = 500 MB/s after 8b/10b, before packet headers, link commands and flow control.
- **USB 10Gbps**: $10 \times 128/132 = 9.697$ Gbit/s = 1,212 MB/s after encoding.
- **USB 20Gbps** (Gen 2×2): two 10 Gbit/s lanes → ≈ 2,424 MB/s after encoding.

## Interface comparison

> [!VERIFIED] Nominal rates and sources
> - USB: USB-IF names the five rates USB 5Gbps, 10Gbps, 20Gbps, 40Gbps and 80Gbps; USB 3.2 Gen 1 = 5 Gbps, Gen 2 = 10 Gbps, Gen 2×2 = 20 Gbps (two 10 Gbps lanes). [USB-IF Data Performance Language Guidelines (2024)](https://www.usb.org/sites/default/files/usb_data_performance_language_usage_guidelines_jan_2024_0.pdf), [USB-IF USB 3.2 Language Guidelines](https://www.usb.org/sites/default/files/USB_3_2_Language_Product_and_Packaging_Guidelines_FINAL.pdf). USB 2.0 Hi-Speed = 480 Mbit/s.
> - Ethernet: 1000BASE-T = 1 Gbit/s; 2.5GBASE-T and 5GBASE-T defined in IEEE Std 802.3bz-2016 ([IEEE P802.3bz Task Force](https://www.ieee802.org/3/bz/)); 10GBASE-T = 10 Gbit/s (IEEE 802.3an).
> - MIPI: D-PHY up to 1.5 Gbit/s/lane without deskew calibration and up to 2.5 Gbit/s/lane with deskew (v1.2/v2.0 generation); D-PHY v2.5 up to 4.5 Gbit/s/lane over the standard channel; C-PHY v2.0 up to 6 Gsps per trio (standard channel). [MIPI Alliance blog: A look at MIPI's two new PHY versions](https://www.mipi.org/blog/a-look-at-mipis-two-new-phy-versions).
> - Camera Link at 85 MHz: Base 255 MB/s (24 bit), Medium 510 MB/s (48 bit), Full 680 MB/s (64 bit), Deca 850 MB/s (80 bit). [NI: Choosing the right camera bus](https://ni.com/white-paper/5386/en), [Camera Link overview](https://www.activesilicon.com/resources/camera-link/).
> - CoaXPress: CXP-1/2/3/5/6 = 1.25/2.5/3.125/5/6.25 Gbit/s; CoaXPress 2.0 adds CXP-10 (10 Gbit/s) and CXP-12 (12.5 Gbit/s) per coax link; links aggregate (e.g. 4 × CXP-12). [A3 CoaXPress glossary](https://www.automate.org/glossary/coaxpress), [Euresys Coaxlink Quad CXP-12](https://www.euresys.com/en/products/frame-grabber/coaxlink-quad-cxp-12/).
> - GigE Vision and USB3 Vision are A3 standards; USB3 Vision 1.2 covers USB3/USB4 at up to 20 Gbps. [A3 vision standards](https://www.automate.org/vision/vision-standards/vision-standards).

### Nominal line rates (verified) and arithmetic ceilings (calculated)

| Interface | Nominal rate | Line coding | Ceiling after coding | Notes |
|---|---|---|---|---|
| USB 2.0 Hi-Speed | 480 Mbit/s | NRZI + bit stuffing | 53.248 MB/s bulk max (calc.) | Shared bus; legacy only |
| USB 5Gbps (USB 3.2 Gen 1, "USB 3.0") | 5 Gbit/s | 8b/10b | 500 MB/s | USB3 Vision workhorse |
| USB 10Gbps (USB 3.2 Gen 2) | 10 Gbit/s | 128b/132b | 1,212 MB/s | Few machine-vision cameras |
| USB 20Gbps (USB 3.2 Gen 2×2) | 2 × 10 Gbit/s | 128b/132b | 2,424 MB/s | Host support uncommon |
| USB4 (20/40 Gbps; v2.0 80 Gbps) | 20/40/80 Gbit/s aggregate | tunnelled | depends on tunnel | USB 3.x devices run in a USB 3.x tunnel |
| GigE (1000BASE-T) | 1 Gbit/s | PAM-5 below MAC | 125 MB/s MAC; 124 MB/s payload (jumbo, calc.) | 100 m copper |
| 2.5GBASE-T | 2.5 Gbit/s | below MAC | 312.5 MB/s MAC | IEEE 802.3bz |
| 5GBASE-T | 5 Gbit/s | below MAC | 625 MB/s MAC | IEEE 802.3bz |
| 10GBASE-T | 10 Gbit/s | below MAC | 1,250 MB/s MAC | IEEE 802.3an |
| MIPI CSI-2 over D-PHY | up to 1.5 / 2.5 / 4.5 Gbit/s per lane (by PHY version and deskew), 1–4 lanes | none in HS | lanes × rate ÷ 8 | Board-level, short reach |
| MIPI CSI-2 over C-PHY v2.0 | 6 Gsps per trio | 16 bit / 7 symbols | 13.71 Gbit/s per trio (calc.) | 1–3 trios typical |
| Camera Link Base / Medium / Full / Deca | 85 MHz × 24/48/64/80 bit | parallel over LVDS (Channel Link) | 255 / 510 / 680 / 850 MB/s | Rates are already pixel-data rates |
| CoaXPress CXP-6 | 6.25 Gbit/s per link | 8b/10b | 625 MB/s per link | 1–4+ links |
| CoaXPress CXP-12 | 12.5 Gbit/s per link | 8b/10b | 1,250 MB/s per link | 4 links = 5,000 MB/s |

### Typical usable payload throughput

> [!ESTIMATE] Representative sustained payload (not guaranteed)
> The following are **typical engineering estimates** for a single, well-configured camera link on a capable host. Actual values depend on the host controller/NIC chipset, driver, OS, packet size and CPU load. Always confirm with vendor measurements and your own tests.

| Interface | Typical usable payload (estimate) | Suggested design budget (≈ 75 %) |
|---|---|---|
| USB 2.0 | 35–45 MB/s | ≈ 30 MB/s |
| USB 5Gbps | 350–420 MB/s | ≈ 280–300 MB/s |
| USB 10Gbps | 800–1,100 MB/s | ≈ 650–800 MB/s |
| GigE | 110–118 MB/s | ≈ 85–90 MB/s |
| 2.5GigE | 280–305 MB/s | ≈ 215–230 MB/s |
| 5GigE | 560–610 MB/s | ≈ 430–460 MB/s |
| 10GigE | 1,050–1,200 MB/s | ≈ 800–900 MB/s |
| CXP-6 (per link) | ≈ 590–620 MB/s | ≈ 450–470 MB/s |
| CXP-12 (per link) | ≈ 1,180–1,240 MB/s | ≈ 900–930 MB/s |
| Camera Link Full / Deca | ≈ 600–680 / ≈ 750–850 MB/s, reduced by line and frame blanking | ≈ 500 / ≈ 640 MB/s |
| MIPI CSI-2, 4 × 2.5 Gbit/s D-PHY | ≈ 1,000–1,150 MB/s | ≈ 900 MB/s |

```widget
calc:mipi-lane-bandwidth
```

> [!MISCONCEPTION] "CXP-12 delivers 1.56 GB/s"
> $12.5 \text{ Gbit/s} / 8 = 1.5625$ GB/s is the raw symbol rate divided by eight. CoaXPress uses 8b/10b, so the data-byte rate is 1.25 GB/s per link before stream packet overhead.

## Bottlenecks beyond the cable

The cable is only the first hop. A frame must traverse the full chain:

camera → cable → (hub / switch) → host controller or NIC or frame grabber → PCIe → memory controller → RAM → CPU/GPU → disk or network.

### Engineering dossier: system bottlenecks

| Aspect | Detail |
|---|---|
| What is it? | The slowest stage in the acquisition chain, which sets the maximum sustainable throughput for all cameras sharing it. |
| Why is it needed? | Adding a faster camera interface does nothing if the PCIe slot, the switch uplink or the CPU is already saturated. |
| Physical / mathematical principle | Sustained throughput ≤ min(capacity of each stage); queues only absorb bursts, not sustained overload. |
| Internal operation | Each stage has a buffer; when input rate > output rate for long enough the buffer overflows and packets/frames are dropped. |
| Hardware involved | USB root hubs and host controllers, Ethernet switches, NICs, frame grabbers, PCIe lanes, chipset (DMI) links, DRAM. |
| Algorithms / protocols | GVSP resend requests, USB bulk flow control (NRDY/ERDY), CXP flow control, PAUSE frames (802.3x). |
| Input representation | Sum of camera data rates at each shared stage. |
| Output representation | Utilisation % per stage. |
| Interface to next component | The output of each stage is the input of the next. |
| Key engineering parameters | Uplink rates, PCIe generation × lanes, switch buffer size, memory bandwidth, copies per frame. |
| Selection & configuration | One NIC port or one USB host controller per high-rate camera; frame grabbers with enough PCIe lanes. |
| Common misconceptions | "Four USB ports = four independent 5 Gbit/s channels" — often they share one controller. |
| Limitations | Chipset topology is rarely documented clearly; measure. |
| Troubleshooting | Disconnect cameras one by one; if errors vanish below N cameras, a shared stage is saturated. |
| Industrial use | Multi-camera line-scan and area-scan cells, robot cells, AOI machines. |

### Shared USB host controllers and root hubs

All ports on one xHCI host controller share that controller's bandwidth and its PCIe/chipset link. Many motherboards route several front/rear "USB 3" ports through a single controller or a hub. Two 5 Gbit/s cameras behind one internal hub share one 5 Gbit/s upstream link. Industrial practice: one camera per dedicated host controller (e.g. a PCIe card with one controller per port), or check the device manager tree to see which ports share a root hub.

### Ethernet switches and uplink oversubscription

A switch forwards traffic from many camera ports to one uplink. If $\sum R_i$ exceeds the uplink's usable rate, the switch buffers fill and then drop packets; GVSP resends add even more traffic. The **oversubscription ratio** is

$$
\text{OS} = \frac{\sum_i R_i}{R_{\text{uplink, usable}}}
$$

It must be well below 1 in sustained operation. Hardware-triggered cameras that fire simultaneously also create *microbursts*: each camera transmits its frame at full line rate at the same instant, so even when the average fits, the switch needs buffer space for the burst. GigE Vision features such as `GevSCPD` (inter-packet delay) and `GevSCFTD` (frame transmission delay) spread the bursts.

### PCIe, memory and CPU

| Link | Approx. usable per direction |
|---|---|
| PCIe Gen2 ×1 (5 GT/s, 8b/10b) | 500 MB/s before TLP overhead |
| PCIe Gen3 ×1 (8 GT/s, 128b/130b) | 985 MB/s before TLP overhead |
| PCIe Gen3 ×4 | 3.94 GB/s before TLP overhead |
| PCIe Gen4 ×4 | 7.88 GB/s before TLP overhead |

> [!CALCULATED] PCIe arithmetic
> Gen2: $5 \times 10^{9} \times 8/10 / 8 = 500$ MB/s per lane. Gen3: $8 \times 10^{9} \times 128/130 / 8 = 984.6$ MB/s per lane. Transaction-layer packet overhead typically removes a further several percent.

A quad-port 10GigE NIC in a Gen3 ×4 slot (3.94 GB/s) cannot carry four saturated 10GigE links (4 × 1.25 GB/s = 5 GB/s). A 10GigE NIC in a Gen2 ×1 slot is limited to less than half its link rate.

Memory bandwidth: every received byte is written by DMA, then typically read and written again (copy, unpack, demosaic, convert), and read by algorithms. A 1 GB/s camera stream can easily generate 4–6 GB/s of DRAM traffic. On an embedded SoC with shared LPDDR memory this, not the MIPI link, is frequently the true limit.

> [!TIP] Zero-copy and pinned buffers
> Use SDK features that DMA straight into application-owned, pre-allocated (pinned) buffers and avoid per-frame allocations and copies. Each avoided copy saves 2× the frame size in memory traffic.

## Multi-camera bandwidth

$$
R_{\text{total}} = \sum_{i=1}^{N} W_i H_i \,\text{bpp}_i\, f_i, \qquad \text{utilisation}_s = \frac{\sum_{i \in s} R_i}{R_{\text{usable}, s}}
$$

Compute utilisation for **each shared stage** $s$ — switch uplink, NIC port, host controller, PCIe slot, memory, disk.

```widget
calc:multi-camera-bandwidth
```

```widget
diagram:m15-multicam-topology
```

### Bandwidth headroom

> [!PRINCIPLE] Design to 70–80 % of usable throughput
> Keep sustained utilisation of every stage at or below roughly 70–80 % of its *usable* (not nominal) throughput. Headroom absorbs: GVSP resends, OS jitter and interrupt latency, bursts from synchronised triggering, temperature-related link retraining, future fps/ROI changes, and the gap between vendor "typical" numbers and your host.

$$
\text{headroom} = 1 - \frac{R_{\text{camera(s)}}}{R_{\text{usable}}}
$$

## Worked examples

> [!ASSUMPTION] Assumptions for all examples
> Decimal units (1 MB = $10^6$ B). "5 MP" = 5,000,000 px and "12 MP" = 12,000,000 px unless a resolution is given. No chunk data. Usable throughput values are the estimates in the table above; nominal values are verified spec rates.

### Worked example: 5 MP Mono8 at 60 fps

$$
R = 5{,}000{,}000 \times 8 \times 60 = 2.4 \times 10^{9}\ \text{bit/s} = 2.4\ \text{Gbit/s} = 300\ \text{MB/s}
$$

(With a real 2448 × 2048 sensor: $5{,}013{,}504 \times 60 = 300.81$ MB/s.)

| Interface | Usable (est.) | Utilisation | Verdict |
|---|---|---|---|
| GigE | ≈ 115 MB/s | 261 % | No — reduce to ≈ 18 fps at 75 % budget |
| 2.5GigE | ≈ 295 MB/s | 102 % | No |
| USB 5Gbps | ≈ 380 MB/s | 79 % | Marginal; host-dependent — test thoroughly |
| 5GigE | ≈ 590 MB/s | 51 % | Yes |
| USB 10Gbps | ≈ 950 MB/s | 32 % | Yes (few cameras available) |
| CXP-6 × 1 | ≈ 600 MB/s | 50 % | Yes |

> [!CALCULATED] GigE fps limit
> At a 75 % budget of 115 MB/s = 86.25 MB/s: $86.25 / 5 = 17.25$ fps. Alternatively, an ROI of 2448 × 1024 halves the frame and doubles the achievable fps.

Note that `Mono12p` would raise the rate to 450 MB/s (1.5×) and `Mono12` to 600 MB/s (2×), pushing USB 5Gbps far beyond budget.

### Worked example: 12 MP RGB24 at 30 fps

$$
R = 12 \times 10^{6} \times 24 \times 30 = 8.64\ \text{Gbit/s} = 1{,}080\ \text{MB/s}
$$

(With 4096 × 3000: $12{,}288{,}000 \times 3 \times 30 = 1{,}105.92$ MB/s.)

| Option | Data rate | Interface | Utilisation (est.) | Verdict |
|---|---|---|---|---|
| RGB8 on 10GigE | 1,080 MB/s | ≈ 1,150 MB/s | 94 % | No headroom |
| RGB8 on CXP-12 × 1 | 1,080 MB/s | ≈ 1,200 MB/s | 90 % | No headroom |
| RGB8 on CXP-12 × 2 | 1,080 MB/s | ≈ 2,400 MB/s | 45 % | Yes |
| **BayerRG8** on 5GigE | 360 MB/s | ≈ 590 MB/s | 61 % | Yes — demosaic on host |
| **BayerRG8** on USB 5Gbps | 360 MB/s | ≈ 380 MB/s | 95 % | No |

> [!TIP] Transmit Bayer, demosaic on the host
> In-camera demosaicing triples the data rate for no new information. Sending `BayerRG8` and demosaicing on the host GPU/CPU turns a 10 GigE/CXP problem into a 5GigE problem — at the cost of host compute (≈ 360 MP/s of demosaicing here).

### Worked example: four cameras on one GigE switch

Four GigE cameras, each 1920 × 1200 `Mono8` at 40 fps, connected to an unmanaged switch with one uplink to the PC.

Per camera: $2{,}304{,}000 \times 40 = 92.16$ MB/s = 737.28 Mbit/s.

- **Camera port**: $92.16 / 115 = 80\,\%$ of usable GigE → at the upper edge of the budget, acceptable with jumbo frames and a performance driver.
- **Total**: $4 \times 92.16 = 368.64$ MB/s = 2.949 Gbit/s.
- **1 GbE uplink**: $368.64 / 115 = 3.2$ → oversubscribed 3.2:1. The switch drops packets continuously; resends make it worse. **Fails.**
- **10 GbE uplink + 10 GbE NIC**: $368.64 / 1{,}150 = 32\,\%$ ✓ — provided the switch has enough buffer for the four simultaneous frame bursts (4 × 2.304 MB ≈ 9.2 MB if all trigger at once; many unmanaged switches have only 1–4 MB of shared buffer) — so also stagger transmission with `GevSCFTD`/`GevSCPD`, or:
- **Quad-port GigE NIC (one camera per port, no switch)**: each port 80 %; the NIC needs ≥ 368.64 MB/s of PCIe → Gen2 ×4 (2 GB/s) ✓. This is the most deterministic option.

### Worked example: MIPI CSI-2 4K sensor on an embedded SoC

3840 × 2160 RAW10 at 60 fps: $8{,}294{,}400 \times 10 \times 60 = 4.977$ Gbit/s.

- 4 lanes × 1.5 Gbit/s = 6 Gbit/s → 83 % before packet headers and line blanking → too tight.
- 4 lanes × 2.5 Gbit/s = 10 Gbit/s → 50 % ✓.
- 2 lanes × 4.5 Gbit/s = 9 Gbit/s → 55 % ✓ (if both the sensor and SoC support D-PHY v2.5 rates).

Remember that the sensor transmits each line in a burst at the lane rate and is idle during blanking; the *instantaneous* lane rate must exceed the line payload rate including the horizontal blanking ratio set by the sensor timing.

```widget
sim:bandwidth-pipeline
```

## Packet loss, buffer overflow and sustained throughput

### What happens when bandwidth runs out

| Interface | Mechanism when overloaded | Symptom in the SDK |
|---|---|---|
| GigE Vision | Switch/NIC drops UDP packets → host requests resends → more traffic → more drops | Resend requests, lost packets, incomplete frames, "missing packets" |
| USB3 Vision | Host stops accepting bulk packets (flow control) → camera FIFO fills | Camera-side frame drops, frame counter gaps, "buffer overrun" |
| CoaXPress / Camera Link | Frame grabber FIFO or host DMA can't keep up | Grabber overflow flags, lost frames |
| MIPI CSI-2 | Receiver/ISP FIFO overflow | Corrupted frames, CRC/ECC errors, driver timeouts |

### Engineering dossier: sustained throughput

| Aspect | Detail |
|---|---|
| What is it? | The data rate a system can maintain indefinitely without loss, as opposed to a short burst or benchmark peak. |
| Why is it needed? | Production lines run for hours; a 0.01 % drop rate is thousands of missing inspections per day. |
| Physical / mathematical principle | Queueing: a buffer of size $B$ absorbs an overload $\Delta R$ for only $t = B / \Delta R$. |
| Internal operation | Camera frame buffer, NIC ring buffers, driver buffer pool and application queue each provide finite elasticity. |
| Hardware involved | Camera RAM, NIC/host controller, DRAM, disk. |
| Algorithms / protocols | Ring buffers, resend, flow control, back-pressure. |
| Input representation | Time series of input rate. |
| Output representation | Delivered frames, losses, latency. |
| Interface to next component | Processing and storage consume from the buffer pool. |
| Key engineering parameters | Average rate, peak rate, buffer depth (frames), processing time per frame. |
| Selection & configuration | Allocate enough buffers to cover worst-case processing stalls (e.g. 1 s of frames). |
| Common misconceptions | "A 10-second test without drops proves the system works." |
| Limitations | Long-tail events (antivirus scan, Windows update, thermal throttling) only appear in long tests. |
| Troubleshooting | Run 8–24 h soak tests with frame counters and timestamps; log every gap. |
| Industrial use | Acceptance testing (FAT/SAT) of vision cells. |

> [!EXAMPLE] How long does a camera buffer last?
> A camera with 256 MB of frame memory producing 300 MB/s into a link that can only drain 250 MB/s overflows after $256 / (300 - 250) = 5.1$ s. Camera memory buys time for bursts; it never fixes a sustained deficit.

### Throughput is not latency

High throughput means many bytes per second; low latency means each frame arrives soon after exposure. Large packets, interrupt moderation and deep buffers increase throughput but add latency. A robot guidance application cares about latency; an inspection archive cares about throughput. See [FPS, Exposure & Acquisition](/learn/acquisition-timing).

## Troubleshooting checklist

| Symptom | Likely cause | Fix |
|---|---|---|
| GigE resends/lost packets at high fps only | Link or switch over budget; no jumbo frames | Enable jumbo frames end-to-end, raise NIC receive buffers, lower fps/ROI |
| Errors only when a second USB camera is attached | Shared host controller or hub | Move cameras to separate controllers |
| Throughput capped at ≈ 480 Mbit/s | USB device enumerated at Hi-Speed (USB 2.0) — bad cable or port | Use a certified USB 5Gbps cable/port; check the enumerated speed |
| 10GigE stuck at ≈ 400 MB/s | NIC in a narrow/slow PCIe slot or CPU-bound driver | Check PCIe link width/generation; use vendor filter driver |
| Fine at desk, fails in machine | Long cable, EMI, link retraining | Industrial cables, shorter runs, fibre/active cables |
| Drops every few minutes | OS jitter, power saving, antivirus | Disable NIC/USB power saving, set CPU performance mode |
| Measured rate ≠ computed | Wrong pixel format, chunk data on, binning not applied | Read back `PixelFormat`, `PayloadSize`, `AcquisitionFrameRate` |

> [!WARNING] Throughput limits in the camera
> Many cameras have a `DeviceLinkThroughputLimit` feature. If set low it silently caps the frame rate; if disabled, the camera may burst at the full link rate and overload a shared switch. Set it deliberately.

## Summary

- Camera data rate $R = W \cdot H \cdot \text{bpp} \cdot f$. Divide bits by 8 for bytes: 1 Gbit/s = 125 MB/s.
- Nominal line rate → line coding (8b/10b = 20 %, 128b/132b ≈ 3 %) → packet/protocol overhead → host effects → usable payload. Only the last is comparable with the camera rate.
- GigE: 125 MB/s MAC; theoretical payload 119 MB/s (1500 MTU) / 124 MB/s (jumbo); typical 110–118 MB/s (estimate).
- USB 5Gbps: 500 MB/s after 8b/10b; typical 350–420 MB/s (estimate). CXP-12: 1,250 MB/s per link after 8b/10b. Camera Link Full: 680 MB/s at 85 MHz.
- Check every shared stage: hub/host controller, switch uplink, NIC, PCIe, memory, disk.
- Design to ≤ 70–80 % of usable throughput; account for burst behaviour of synchronised cameras.
- Reduce data at the source (ROI, Bayer instead of RGB, 8-bit, packed formats) before buying faster interfaces.

## Revision questions

1. Compute the data rate of a 2448 × 2048 `Mono12p` camera at 75 fps in MB/s and Gbit/s.
2. Why does USB 5Gbps deliver at most 500 MB/s of data bytes, and why is the practical value lower still?
3. Derive the GigE Vision payload efficiency for a 1500-byte and a 9000-byte MTU.
4. Four GigE cameras at 92 MB/s each share a switch with a 1 GbE uplink. What happens, and what are two fixes?
5. Why is sending `BayerRG8` usually better than `RGB8` for bandwidth-limited colour cameras?
6. What PCIe generation and lane count are needed for a dual-port 10GigE NIC running both ports at 1.1 GB/s?
7. What is the difference between throughput and latency, and give an application where each dominates?
8. How long can a 512 MB camera buffer absorb a 100 MB/s overload?
9. Why is "CXP-12 = 1.56 GB/s" wrong?
10. What design headroom would you use, and which effects does it protect against?
