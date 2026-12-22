USB is the most common camera interface on engineering desks and in compact machines, and it is one of the most misunderstood. "USB 3" on a box can mean a connector shape, a signalling rate, a marketing name or a specification revision, and those four things are independent. This module builds USB from the bottom up: copper and connectors, electrons and electromagnetic waves, differential pairs and equalisers, line codes and scramblers, packets and CRCs, the xHCI host controller and DMA, the operating-system driver stack, and finally USB3 Vision and the camera SDK. The guiding question is **where exactly does a voltage on a wire become a pixel in your buffer?**

## Connector vs communication standard

> [!PRINCIPLE] Three independent things
> 1. **Connector**: the mechanical shape and pin count (Type-A, Type-B, Micro-B, Type-C …).
> 2. **Signalling standard / data rate**: what the electronics behind the pins can do (USB 2.0 High-Speed 480 Mbit/s, USB 3.2 Gen 1 5 Gbit/s …).
> 3. **Power capability**: default VBUS current, Type-C current advertisement, USB Power Delivery contracts.
>
> A Type-C connector can carry USB 2.0 only. A Type-A connector can carry 10 Gbit/s. Always identify all three.

## Connectors and pin configurations

### USB 2.0 connectors (4 or 5 pins)

| Pin | Signal | Function |
|---|---|---|
| 1 | VBUS | +5 V supply from host |
| 2 | D− | Half-duplex differential data pair (negative) |
| 3 | D+ | Differential data pair (positive) |
| 4 | GND | Ground / power return |
| (Mini/Micro only) ID | ID | OTG role detection; sits between D+ and GND, so GND moves to pin 5 |

Type-A (host side), Type-B (device side, square), Mini-B (older cameras and devices) and Micro-B (phones, small devices) all carry these signals. VBUS and GND pins are **longer** in Type-A/B receptacles so power mates first and breaks last.

### USB 3.x Standard-A and Micro-B (SuperSpeed additions)

USB 3 keeps the USB 2.0 pair **untouched** and adds two more differential pairs plus a drain:

| Standard-A pin | Signal | Function |
|---|---|---|
| 1–4 | VBUS, D−, D+, GND | USB 2.0 (legacy) |
| 5, 6 | SSRX−, SSRX+ | SuperSpeed receive pair |
| 7 | GND_DRAIN | Ground for SuperSpeed signal return |
| 8, 9 | SSTX−, SSTX+ | SuperSpeed transmit pair |

The USB 3 **Micro-B** connector is the wide two-part plug found on many older USB3 Vision cameras and on the Intel RealSense D405 datasheet pin list: a USB 2.0 Micro-B section plus a SuperSpeed section with 10 pins in total. Many industrial cameras use a Micro-B variant with **screw locks** because the plain Micro-B retention is weak.

> [!MISCONCEPTION] "Blue connector = 5 Gbit/s"
> Blue inserts are only a convention for SuperSpeed-capable Standard-A ports. They do not tell you whether the port is 5 or 10 Gbit/s, whether it shares a controller, or whether the cable is good. Use OS tools (Device Manager → *Device connection* view, `lsusb -t`) to see the negotiated speed.

### USB Type-C (24 pins, reversible)

The Type-C receptacle has two rows (A1–A12, B1–B12), arranged rotationally symmetric:

| Pins | Signals | Function |
|---|---|---|
| A1, A12, B1, B12 | GND | Ground |
| A4, A9, B4, B9 | VBUS | Power (higher current through multiple pins) |
| A2/A3, B2/B3 | TX1+/TX1−, TX2+/TX2− | SuperSpeed transmit pairs (two lanes) |
| A10/A11, B10/B11 | RX2−/RX2+, RX1−/RX1+ | SuperSpeed receive pairs |
| A6/A7, B6/B7 | D+/D− (both rows) | USB 2.0 pair; shorted together in the receptacle so either orientation works |
| A5 | CC1 | Configuration channel |
| B5 | CC2 / VCONN | Configuration channel / power for e-marked cable electronics |
| A8, B8 | SBU1, SBU2 | Sideband use (alternate modes, e.g. DisplayPort AUX) |

**The CC lines do the clever work.** The source (host) presents pull-up resistors (Rp) on CC and the sink (camera) presents pull-down resistors (Rd). Through the resistor divider, the host can detect:

- **Attachment**: a voltage appears on CC.
- **Orientation**: whichever CC pin sees the Rd tells the host which way the plug is inserted. A **multiplexer** in the host or device then routes the correct TX/RX pairs to the SuperSpeed PHY. A single-lane (Gen 1/Gen 2) link uses only one TX/RX pair set.
- **Current advertisement**: the value of Rp advertises Default USB power, 1.5 A or 3.0 A at 5 V.
- **USB Power Delivery (PD)**: BMC-coded messages on CC negotiate higher voltages and currents. Under the PD Standard Power Range the maximum is 20 V × 5 A = 100 W (5 A needs an e-marked cable); the Extended Power Range in PD 3.1 adds 28/36/48 V up to 240 W.
- **Alternate modes**: DisplayPort, Thunderbolt and others are negotiated via PD messages and reuse the high-speed pairs and SBU.

> [!WARNING] Orientation-dependent failures
> If a camera links at 5 Gbit/s in one plug orientation and drops to 480 Mbit/s in the other, the cause is a damaged or poorly routed pair or mux path on one side: cable, receptacle or PCB. It is not software. Mark the cable and test both orientations as a standard diagnostic.
