## The NIC and the host

| NIC / driver setting | What it does | Typical vision recommendation |
|---|---|---|
| **Jumbo packet** | Allows MTU up to ~9000 | Enable (9014 or the largest supported) |
| **Receive buffers / descriptors** | Size of the RX ring the NIC DMA-writes into | Maximum (e.g. 2048–4096) |
| **Interrupt moderation** | Coalesces several packets per interrupt; lowers CPU, adds latency | Enabled (adaptive) for throughput; tune lower for latency |
| **Flow control (802.3x pause)** | NIC/switch can pause the sender | Vendor-specific; often disabled for cameras that cannot pause |
| **Energy-Efficient Ethernet / green features** | Link sleeps between bursts | Disable |
| **Filter driver** (vendor) | Intercepts GVSP packets below the OS IP stack and writes pixels straight into image buffers | Install; it reduces CPU load dramatically |

> [!PRINCIPLE] Why a filter driver helps
> Without it, every GVSP packet goes through the OS network stack (IP, UDP, socket buffer, copy to user space), and then the SDK copies payload again into the image. A filter or "performance" driver recognises GVSP early in the kernel and places the payload directly into the target buffer. One copy instead of two, and far fewer context switches.

## Switches and shared bandwidth

Industrial networks often put several cameras behind one switch with one uplink to the PC.

- **Store-and-forward**: the switch receives the whole frame, checks the FCS, then forwards it. Latency per hop ≈ frame length / link rate. For a 9038-byte jumbo frame at 1 Gbit/s that is ≈ 72 µs per hop (CALCULATED: 9038 × 8 / 10⁹).
- **Buffer depth**: when N cameras burst simultaneously into one uplink, frames queue in the switch's output buffer. Low-cost switches have only a few hundred kB shared across ports, much less than one image, so they drop.
- **Oversubscription**: the sum of camera rates exceeds the uplink. Example: 4 cameras × 50 MB/s = 200 MB/s into a 1 GbE uplink (~124 MB/s), which cannot work regardless of settings. Use a 10 GbE uplink, a multi-port NIC with one camera per port, or throttle the cameras.
- **PoE switches**: check the **total PoE budget** of the switch, not just per-port class.

```widget
calc:camera-bandwidth
```

### Inter-packet delay and bandwidth reservation

When several cameras share a link, **spreading** each camera's packets in time is as important as the average rate. Two controls exist:

- **Inter-packet delay** (`GevSCPD`): an idle gap after each packet. It lowers each camera's peak rate so that packets from several cameras interleave instead of colliding in switch buffers.
- **Throughput limit** (`DeviceLinkThroughputLimit`, vendor bandwidth reservation): the camera caps its average rate; the frame buffer absorbs the difference.

### Worked example: three cameras on one 1 GbE uplink

> [!ASSUMPTION] Inputs
> Three cameras, each 1920 × 1200 Mono8 at 15 fps; jumbo frames; usable uplink 124 MB/s; target utilisation ≤ 85 %.

> [!CALCULATED] Budget
> Per camera: 1920 × 1200 × 1 × 15 = 34.56 MB/s. Total: 3 × 34.56 = 103.68 MB/s.
> Utilisation = 103.68 / 124 = 83.6 %, which is just within target.
> Set each camera's throughput limit to ≈ 124 × 0.85 / 3 ≈ 35 MB/s so that no camera bursts at the full 124 MB/s. Without a limit, each camera sends its frame at line rate, the switch must buffer up to two other frames (2 × 2.3 MB), and it overflows.

```widget
sim:bandwidth-pipeline
```

## Synchronisation: PTP and action commands

- **IEEE 1588 Precision Time Protocol (PTP)**: cameras synchronise their timestamp clocks to a grandmaster by exchanging timestamped messages and measuring path delay. With hardware timestamping in camera and switch (or switches that do not add variable delay), clocks align to the sub-microsecond to microsecond level (ESTIMATE; depends on the network). PTP makes timestamps comparable across cameras.
- **Action commands** (GigE Vision 2.0): a single broadcast or multicast GVCP packet triggers an action, such as an acquisition, in all cameras whose device key, group key and mask match. With **scheduled action commands**, the packet carries a PTP time at which to execute, removing network latency jitter from the trigger.
- For hard real-time synchronisation, a hardware trigger line is still the simplest and most deterministic option.
