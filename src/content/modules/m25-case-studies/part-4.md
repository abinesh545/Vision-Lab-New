## Case 6: USB and GigE interface troubleshooting

### Requirements

A running line reports "camera lost" a few times per day and intermittent missing images. The goal is to find the root cause systematically, without guessing.

### Design reasoning: a layered method

Work bottom-up and **change one variable at a time**:

1. **Physical layer**: cable type/length, connectors, strain relief, EMI sources (drives, welders), grounding, power (PoE budget, USB port power).
2. **Link layer**: negotiated speed (USB SuperSpeed vs High-Speed fallback; Ethernet 1G vs 100M), link errors (NIC CRC counters), switch port errors.
3. **Transport**: resends, lost/incomplete frames, packet size, inter-packet delay, filter driver installed and bound.
4. **Host**: controller sharing, power management (USB selective suspend, NIC energy-efficient Ethernet), CPU load, interrupt moderation, receive buffers.
5. **Application**: buffer starvation, callback blocking, heartbeat timeout during debugging, reconnect logic.

### Symptom → cause → check

| Symptom | Interface | Probable causes | Checks / fixes |
|---|---|---|---|
| Camera enumerates as USB 2 (low fps) | USB | Bad/passive long cable, USB 2 port/hub, dirty connector | Check link speed in the viewer; certified/active cable; direct port |
| Random disconnects, "device removed" | USB | Selective suspend, insufficient power, EMI, connector strain | Disable selective suspend; powered hub/port; screw-lock connectors; ferrites/routing |
| Drops when a second USB camera streams | USB | Two cameras on one host controller sharing bandwidth | One camera per controller (add a PCIe USB card) |
| Many resends, incomplete frames | GigE | No jumbo frames, small NIC receive buffers, no filter driver, interrupt moderation | MTU 9000 end-to-end (if supported), max receive buffers, filter driver, adjust interrupt moderation |
| Drops only when several cameras trigger together | GigE | Switch buffer overflow on a shared uplink | Inter-packet delay / frame transmission delay; faster uplink; direct NIC ports |
| Camera not found after moving it | GigE | Wrong subnet/IP conflict, DHCP timeout → link-local | Use discovery + FORCEIP; static persistent IP per NIC subnet |
| Camera "lost" after a breakpoint | GigE | Heartbeat timeout | Increase heartbeat timeout in debug builds |
| PoE camera reboots under load | GigE (PoE) | PoE budget exceeded, cable resistance | Check switch PoE budget per port/class; separate power |
| Lost frames with no network errors | Both | Application buffer starvation | Frame-ID gaps vs incomplete counter (see [Module 23](/learn/software-integration)) |
| Errors correlate with a machine starting | Both | EMI, ground loops | Route away from drive cables; shielded, grounded cables; opto-isolated I/O |

> [!TIP] Prove it with counters
> Log per camera every minute: frames delivered, frame-ID gaps, incomplete frames, resend requests, link speed, device temperature, and Windows/NIC error counters. "It drops sometimes" becomes "it drops 30 frames every time conveyor motor M3 starts" — a solved problem.

### Calculations

> [!CALCULATED] Does the link have headroom?
> A GigE camera at 22 fps of 5 MP Mono8 uses 5,013,504 × 22 = 110.3 MB/s, about 96 % of an ~115 MB/s usable payload (ESTIMATE). There is no headroom for resends, so any disturbance becomes lost frames. Reduce to 18 fps (90.2 MB/s, 78 %) or use ROI. Keep sustained link utilisation below about 80 % as a rule of thumb.

### Risks

* Changing several settings at once hides the real cause; the problem returns later.
* Vendor tools and your application may use different drivers (socket vs filter) and behave differently.

### Validation

* After the fix: soak test ≥ 24 h under real production conditions (motors running) with zero frame-ID gaps, or a documented, tolerated rate.
* Keep the counter logging permanently. It is the early-warning system for cable wear.
