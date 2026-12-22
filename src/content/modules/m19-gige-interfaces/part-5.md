## Interface comparison

> [!ESTIMATE] How to read this table
> Nominal rates are from the respective standards. "Typical usable throughput", latency, cost and use cases are **representative estimates** for planning, not guarantees. Always confirm against camera, grabber and NIC datasheets.

| Property | GigE Vision (1 GbE) | 10GigE Vision | USB3 Vision (5 Gbit/s) | MIPI CSI-2 | Camera Link | CoaXPress 2.0 |
|---|---|---|---|---|---|---|
| Internal mechanism | UDP/IP packets (GVSP) + GVCP control, resend | Same as GigE | USB bulk endpoints, link-level retry | Packetised lanes, D-PHY/C-PHY | Parallel-to-LVDS (Channel Link), fixed clock | 8b/10b serial over coax + uplink |
| Nominal bandwidth | 1 Gbit/s | 10 Gbit/s | 5 Gbit/s | Lanes × lane rate (several Gbit/s) | 2.04 Gbit/s (Base) … 6.8 Gbit/s (80-bit) | 12.5 Gbit/s per connection (CXP-12) |
| Typical usable throughput | ~115–124 MB/s | ~1.0–1.15 GB/s | ~350–420 MB/s | Close to raw lane rate minus blanking | 255 / 510 / 680 / 850 MB/s | ~1.2 GB/s per CXP-12 connection |
| Latency (transport) | Frame transfer time + µs-level stack; jitter from host | Lower transfer time, same stack issues | Frame transfer time; OS scheduling jitter | Very low, on-board | Very low, deterministic | Very low, deterministic (grabber DMA) |
| Cable distance | 100 m (copper), longer with fibre | 100 m Cat6A / fibre | ~3–5 m passive; tens of m active/optical | cm (board/flex); more with SerDes | ≤ ~10 m | ~30–40 m at CXP-12; ≥ 100 m at low rates |
| Reliability mechanism | Packet resend + buffer | Packet resend + buffer | CRC + hardware retry | CRC/ECC (no retry) | None (deterministic link) | CRC; robust coax |
| Power over cable | PoE (802.3af/at) | Usually separate (PoE rare) | VBUS 4.5 W | Board supply | PoCL | PoCXP ≈ 13 W per connection |
| Frame grabber required? | No (NIC) | No (10 GbE NIC) | No (USB host controller) | No (SoC receiver) | **Yes** | **Yes** |
| Relative cost | Low | Medium | Low | Lowest (embedded) | High | High |
| Multi-camera | Switches, PTP, action commands | Switches, PTP | One controller per camera | Per-SoC port count | One grabber port per camera | One grabber per 1–4 cameras |
| Industrial use cases | General inspection, robot guidance, long cable runs | High-res / high-speed area scan | Benchtop, compact machines, lab | Embedded, smart cameras, robots, 3D modules | Legacy high-speed, line scan | High-speed and high-resolution area and line scan |

## Troubleshooting GigE Vision

| Symptom | Likely cause | Fix |
|---|---|---|
| Camera found, but no images | Jumbo packet size larger than an element's MTU; firewall blocking UDP stream | Enable jumbo on NIC and switch or reduce `GevSCPSPacketSize`; allow the SDK through the firewall |
| Camera not found at all | Wrong subnet, IP conflict, link down | Vendor IP tool / ForceIP; check LEDs; put the NIC in the same subnet |
| Incomplete frames, many resends | NIC RX buffers, interrupt moderation, CPU load, no filter driver | Maximise RX descriptors, install the filter driver, isolate the NIC, reduce other load |
| Drops only when several cameras run | Switch buffer overflow / uplink oversubscribed | Throughput limits, inter-packet delay, staggered triggers, a 10 GbE uplink or one NIC port per camera |
| Disconnect while debugging | Heartbeat timeout | Increase `GevHeartbeatTimeout` during debugging |
| Link at 100 Mbit/s | Damaged pair, poor connector | Replace the cable; test all 4 pairs |
| Random disconnects with PoE | PoE budget exceeded, cable voltage drop | Check switch PoE budget; use a higher class or local power |

## Summary

- 1000BASE-T sends 1 Gbit/s each way over 4 pairs using PAM-5 at 125 Mbaud with echo and crosstalk cancellation.
- Each Ethernet packet costs MTU + 38 bytes of line time; a GVSP packet carries MTU − 36 bytes of image data. η = 95.2 % at MTU 1500 and 99.2 % at MTU 9000, so ≈ 119 vs ≈ 124 MB/s.
- Jumbo frames mainly cut the **packet rate** by about 6×, reducing CPU and loss risk.
- GigE Vision = GVCP (UDP 3956, acknowledged control, heartbeat, resend requests) + GVSP (leader/payload/trailer streaming over UDP).
- Packet loss comes from buffer overflows in the NIC, switch or host, not from UDP itself. Fix it with RX buffers, filter drivers, throughput limits and inter-packet delay.
- PTP aligns camera clocks; scheduled action commands trigger many cameras at a common time.
- GenICam (GenApi, SFNC, PFNC, GenTL) unifies GigE Vision, USB3 Vision, CoaXPress and Camera Link HS for software.
- Camera Link and CoaXPress need frame grabbers but give deterministic, high-throughput links; MIPI CSI-2 is a board-level sensor link.

## Revision questions

1. How does 1000BASE-T achieve 1000 Mbit/s in both directions on four pairs?
2. List the Ethernet frame fields and their byte sizes, and the wire overhead outside the MTU.
3. Derive the GVSP efficiency for MTU 1500 and 9000, and the resulting MB/s.
4. Why does GigE Vision use UDP rather than TCP, and how does it make streaming reliable?
5. What do GVCP and GVSP do? Which UDP port does GVCP use?
6. What is the heartbeat, and why do breakpoints disconnect cameras?
7. Name four places where packets are lost in a GigE Vision system.
8. What do a filter driver, interrupt moderation and receive buffers each change?
9. Four cameras each need 40 MB/s through a 1 GbE uplink. What happens, and how do you fix it?
10. Explain inter-packet delay and throughput limiting, and why they help even when the average rate fits.
11. How do PTP and scheduled action commands enable synchronised multi-camera capture?
12. What are GenApi, SFNC, PFNC and GenTL?
13. Compare CoaXPress and Camera Link in throughput, cable length, power and frame-grabber requirement.
