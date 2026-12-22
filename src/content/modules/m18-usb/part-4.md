## From signalling rate to usable throughput

### Worked example: USB 5Gbps (Gen 1) ceiling

> [!CALCULATED] Line-coding ceiling
> Signalling rate: 5.0 Gbit/s.
> After 8b/10b: 5.0 × 8/10 = **4.0 Gbit/s** of 8-bit symbols.
> In bytes: 4.0 / 8 = **500 MB/s**. This is the absolute ceiling *before* any packet headers, link commands, flow control or host scheduling.

> [!ESTIMATE] Practical USB3 Vision throughput (Gen 1)
> After packet framing (headers, CRCs, link commands, credit flow control) and host-controller and driver overhead, well-implemented USB3 Vision systems commonly reach about **350–420 MB/s** of image data on a dedicated 5 Gbit/s port. Many camera vendors quote ~380–400 MB/s. Treat any number above 450 MB/s with suspicion.

### Worked example: USB 10Gbps (Gen 2) ceiling

> [!CALCULATED] Line-coding ceiling
> 10 Gbit/s × 128/132 = 9.697 Gbit/s, or 9.697 / 8 = **1,212 MB/s** before protocol overhead. Practical figures depend heavily on the host controller; expect very roughly 800–1,000 MB/s (ESTIMATE).

### Worked example: USB 2.0 High-Speed bulk ceiling

> [!CALCULATED] Bulk transfer maximum
> High-Speed bulk max packet size is 512 bytes and, in the best case, 13 bulk packets fit in one 125 µs microframe.
> 13 × 512 = 6,656 bytes per 125 µs = 6,656 × 8,000 = **53.2 MB/s** theoretical. Real systems typically achieve ~35–45 MB/s (ESTIMATE). This is why a USB3 camera that falls back to USB 2.0 delivers only a small fraction of its frame rate.

```widget
sim:usb-signal
```

## Packets, CRC and retry

### USB 2.0 packets

Every USB 2.0 transaction consists of up to three packets:

1. **Token** (from host): PID (IN/OUT/SETUP), device address (7 bits), endpoint (4 bits), protected by **CRC5**.
2. **Data** (DATA0/DATA1/DATA2/MDATA): payload up to 512 bytes (HS bulk), protected by **CRC16**.
3. **Handshake**: ACK, NAK (not ready), STALL (error), or NYET at High-Speed.

The host polls. A camera with data waits for an IN token. DATA0/DATA1 toggling detects lost ACKs so data are neither duplicated nor dropped.

### SuperSpeed packets

| Packet | Purpose |
|---|---|
| **TP** (Transaction Packet) | Control flow between host and endpoint: ACK (also the request for data), NRDY, ERDY, STATUS, STALL … |
| **DP** (Data Packet) | Data Packet Header (DPH) + Data Packet Payload (DPP), up to 1024 bytes per packet for bulk, bursts of up to 16 packets |
| **LMP** (Link Management Packet) | Link-level management (e.g. U1/U2 power-state parameters, port capabilities) |
| **ITP** (Isochronous Timestamp Packet) | Bus time reference broadcast by the host |

> [!PRINCIPLE] SuperSpeed error protection (per the USB 3.x specification)
> Every header packet carries a **16-bit CRC** over the header and a link-control word with its own small CRC (**CRC-5**). Data payloads (DPP) carry a **32-bit CRC**. Packets are framed with K-symbol ordered sets (e.g. HPSTART, DPPSTART, DPPEND). The **link layer** acknowledges each header packet with **LGOOD_n** or **LBAD**. On LBAD (CRC error) the transmitter **retries** from its retry buffer, entirely in hardware, invisible to software. Link credits (LCRD_x) give flow control: a transmitter may only send when the receiver has buffer space.

> [!MISCONCEPTION] "USB bulk is unreliable because there's no TCP"
> Bulk transfers are **guaranteed delivery** with CRC checks and hardware retries at the link and protocol level. What bulk does *not* guarantee is **bandwidth or latency**: it gets whatever bus time remains after isochronous and interrupt transfers. That is why USB3 Vision uses bulk: correctness first, and the camera's frame buffer smooths out timing variation.

## Host controller: xHCI and DMA

On a PC, the USB protocol is executed by a **host controller** (xHC), usually a PCIe device in the chipset or CPU, or an add-in card. Since USB 3, all host controllers follow Intel's **eXtensible Host Controller Interface (xHCI)** specification. xHCI defines the memory-based software interface, not the wire protocol.

| xHCI concept | Meaning |
|---|---|
| **TRB** (Transfer Request Block) | 16-byte descriptor in RAM: pointer to a data buffer, length, type, flags |
| **Transfer ring** | Circular queue of TRBs per endpoint; software enqueues, controller dequeues |
| **Command ring** | Queue for controller commands (enable slot, address device, configure endpoint) |
| **Event ring** | Controller writes completion events (transfer done, errors) for the driver to consume |
| **Doorbell registers** | MMIO registers the driver writes to say "new TRBs on this endpoint's ring" |
| **Device context** | Per-device data structure with slot and endpoint state |
| **MSI/MSI-X interrupt** | Signals the CPU that the event ring has new entries (with interrupt moderation) |

**DMA (direct memory access)**: the xHC is a PCIe **bus master**. When SuperSpeed data packets arrive for an endpoint, the controller writes the payload **directly into host RAM** at the addresses given in the TRBs, without CPU involvement. The CPU learns about it only when it processes an event. At 400 MB/s that is the only viable design: copying through the CPU would waste cores and memory bandwidth.

> [!TIP] Why one camera per controller
> Several USB ports usually share one xHC and one PCIe link. Two 400 MB/s cameras on ports of the same controller compete for its scheduling and its upstream PCIe bandwidth. For multi-camera USB systems, use **one dedicated controller per camera** (multi-controller PCIe cards exist for this purpose).
