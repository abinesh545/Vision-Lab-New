GigE Vision cameras dominate factory floors because Ethernet gives long cables (100 m), power over the data cable (PoE), cheap switches and multi-camera networks. The price is that Ethernet was not designed for 100 MB/s of bursty, loss-intolerant image data. The camera, NIC, switch and driver all need to be understood and tuned. This module builds the GigE stack from twisted-pair signalling to GVSP packets, then places GigE in context with GenICam, USB3 Vision, MIPI CSI-2, Camera Link and CoaXPress.

## Ethernet physical layer: 1000BASE-T

Gigabit Ethernet over copper (IEEE 802.3 clause 40) achieves 1000 Mbit/s **in each direction simultaneously** over standard Cat5e cable up to 100 m. It does this with four techniques at once:

1. **All four pairs**: each pair carries 250 Mbit/s.
2. **PAM-5**: each symbol takes one of five voltage levels (−2, −1, 0, +1, +2) at **125 Mbaud**. That is 2 data bits per symbol per pair; the fifth level supplies redundancy for trellis coding (4D-PAM5 with an 8-state trellis code) to gain noise margin.
3. **Full duplex on the same pairs**: both ends transmit on every pair simultaneously. A **hybrid** circuit plus a digital **echo canceller** subtracts each transceiver's own transmitted signal from what it receives.
4. **Crosstalk cancellation**: DSP cancels near-end and far-end crosstalk (NEXT/FEXT) from the other three pairs.

> [!CALCULATED] 1000BASE-T rate
> 4 pairs × 125 Msymbol/s × 2 bit/symbol = **1000 Mbit/s** per direction.

### Engineering dossier: Ethernet PHY

| Aspect | Detail |
|---|---|
| What is it? | The transceiver that converts MAC bit streams into line signals on twisted pairs and back |
| Why is it needed? | Reaching 1 Gbit/s over 100 m of unshielded twisted pair needs heavy DSP |
| Physical / mathematical principle | Multi-level PAM, trellis-coded modulation, adaptive equalisation, echo and crosstalk cancellation |
| Internal operation | MAC (RGMII/SGMII) → scrambler → 4D-PAM5 trellis encoder → DAC → hybrid → magnetics → RJ45. RX: ADC → equaliser + cancellers → Viterbi decoder → descrambler |
| Hardware involved | PHY chip (or integrated), magnetics (isolation transformers), RJ45/M12 X-coded connector, Cat5e/Cat6 cable |
| Algorithms / protocols | Auto-negotiation (speed, duplex, master/slave clock), link pulses, Energy-Efficient Ethernet (often disabled for vision) |
| Input representation | 8-bit bytes from the MAC at 125 MHz (GMII) |
| Output representation | PAM-5 symbols on 4 pairs |
| Interface to next component | MAC in camera FPGA/SoC or NIC |
| Key engineering parameters | Link speed, cable category, length ≤ 100 m, bit-error rate, PHY latency (sub-µs to a few µs) |
| Selection & configuration | Use Cat5e minimum (Cat6/6A for 10GBASE-T), industrial M12 X-coded or screw-locked RJ45, shielded cable near drives |
| Common misconceptions | "1 Gbit/s means 125 MB/s of images". Framing, headers and inter-frame gaps reduce it, see below |
| Limitations | 100 m segment limit; noise susceptibility near motors; PoE adds heat |
| Troubleshooting | Link at 100 Mbit/s: a broken pair (100BASE-TX uses only 2 pairs). Check the link LEDs, cable tester, NIC statistics (CRC errors) |
| Industrial use | Every GigE Vision camera; 2.5G/5G/10GBASE-T for higher-rate cameras |

> [!NOTE] Faster copper variants
> 2.5GBASE-T and 5GBASE-T (IEEE 802.3bz) run over Cat5e/Cat6; 10GBASE-T (PAM-16 with stronger coding) needs Cat6A for 100 m. Many newer GigE Vision cameras use 2.5G, 5G or 10G links with the same protocol.

## Ethernet frames and overhead

```widget
diagram:m19-ethernet-frame
```

| Field | Bytes | Purpose |
|---|---|---|
| Preamble + Start Frame Delimiter | 7 + 1 | Receiver clock sync and frame start (on the wire, not counted in frame size) |
| Destination MAC | 6 | 48-bit hardware address (or broadcast/multicast) |
| Source MAC | 6 | Sender's address; GigE Vision cameras have a unique factory MAC |
| EtherType | 2 | 0x0800 = IPv4 (0x8100 means an 802.1Q VLAN tag of 4 more bytes) |
| Payload | 46–1500 (standard) or up to ~9000 (jumbo) | IP packet; the maximum is the **MTU** |
| FCS | 4 | CRC-32 over the frame; bad frames are discarded by the receiver |
| Inter-frame gap (IFG) | 12 byte-times | Mandatory idle time between frames |

**Wire overhead per frame** = 8 + 14 + 4 + 12 = **38 bytes** outside the MTU. Inside the MTU, a GVSP packet carries an IPv4 header (20 B), a UDP header (8 B) and a GVSP header (8 B in standard mode, 20 B in GigE Vision 2.x extended-ID mode). That is **36 bytes** in the standard case.

### Worked example: GigE efficiency for 1500 vs 9000 byte MTU

> [!ASSUMPTION] Inputs
> 1000BASE-T = 125,000,000 bytes/s of line time. IPv4 without options, no VLAN tag, standard GVSP header (8 B). Leader/trailer packets and resends are neglected.

> [!CALCULATED] Standard MTU 1500
> Image bytes per packet = 1500 − 36 = 1464. Wire bytes per packet = 1500 + 38 = 1538.
> Efficiency η = 1464 / 1538 = **95.19 %**. Throughput = 125 × 0.9519 = **118.99 MB/s**.

> [!CALCULATED] Jumbo MTU 9000
> Image bytes per packet = 9000 − 36 = 8964. Wire bytes per packet = 9000 + 38 = 9038.
> η = 8964 / 9038 = **99.18 %**. Throughput = 125 × 0.9918 = **123.98 MB/s**.

> [!CALCULATED] Packets and frame rate for a 5 MP Mono8 image (5,013,504 bytes)
> MTU 1500: ⌈5,013,504 / 1464⌉ = **3,425 packets**; max ≈ 118.99 / 5.0135 ≈ **23.7 fps**.
> MTU 9000: ⌈5,013,504 / 8964⌉ = **560 packets**; max ≈ 123.98 / 5.0135 ≈ **24.7 fps**.

The bandwidth gain from jumbo frames is only ~4 %. The real benefit is **6× fewer packets**: fewer NIC interrupts, less per-packet CPU work and fewer chances for loss. On a busy host that difference often decides whether frames drop.

$$
\eta = \frac{\text{MTU} - 36}{\text{MTU} + 38}
$$
