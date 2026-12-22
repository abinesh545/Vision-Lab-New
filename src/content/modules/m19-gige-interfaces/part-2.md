## Addressing: MAC, IP, TCP and UDP

- **MAC address** (48 bit): identifies the network interface at layer 2. Switches forward frames by MAC, using a MAC table learned from source addresses.
- **IP address** (IPv4, 32 bit): identifies the host at layer 3. GigE Vision cameras obtain one via **persistent IP**, **DHCP** or **LLA** (link-local 169.254.x.x), tried in that order when enabled. Camera and NIC must be in the same subnet, unless the vendor tool uses **ForceIP**, a broadcast command that assigns a temporary address to a camera found by MAC.
- **TCP**: connection-oriented, with in-order delivery, retransmission and congestion control. It is excellent for files. For live images, congestion control and head-of-line blocking create unpredictable latency, and its kernel processing is expensive.
- **UDP**: connectionless datagrams with no retransmission. It is lightweight and predictable. GigE Vision uses UDP and adds **its own** reliability where needed: acknowledged commands for control, selective packet resend for streams.

> [!MISCONCEPTION] "GigE Vision loses images because it uses UDP"
> UDP itself does not lose packets. Overflowing buffers in the NIC, switch or driver do. GigE Vision detects gaps by packet ID and requests a **resend** of exactly the missing packets from the camera's buffer. A well-configured system has essentially zero lost frames.

## GigE Vision protocol

GigE Vision is an A3 (formerly AIA) standard, first released in 2006, with version 2.x adding 10 GigE support, IEEE 1588, action commands, extended IDs and multi-part payloads. It has two protocols:

### GVCP: control channel

- **UDP port 3956** on the camera, registered with IANA. The host sends commands; the camera replies with acknowledgements, so the control channel is **reliable** through request/acknowledge with retries.
- Commands: **DISCOVERY** (broadcast), **FORCEIP**, **READREG/WRITEREG**, **READMEM/WRITEMEM** (used to download the GenICam XML), **PACKETRESEND**, **ACTION**, **EVENT** messages from the camera.
- **Control privilege**: one application holds *control* (exclusive or with switchover); others may have monitor access.
- **Heartbeat**: the controlling application must keep reading/writing (typically the CCP register) within `GevHeartbeatTimeout`. If the camera hears nothing, it drops the control connection, so a crashed application does not lock the camera forever. Default timeouts of a few seconds are typical, and debuggers that pause the process trigger this ("camera disconnected after breakpoint").

### GVSP: streaming channel

- Unidirectional UDP from camera to host (or to a multicast group), on a port chosen by the host.
- Each image is a **block**: a **leader** packet (pixel format, size, timestamp), many **payload** packets (pixel data, each tagged with block ID and packet ID) and a **trailer** packet.
- The host detects missing packet IDs and sends **PACKETRESEND** commands over GVCP. The camera re-sends from its frame buffer, which is why GigE camera buffers matter.
- Key camera features: `GevSCPSPacketSize` (packet size, must not exceed the network MTU), `GevSCPD` (**inter-packet delay**, in timestamp ticks), `DeviceLinkThroughputLimit` (bandwidth cap).

> [!VERIFIED] Standards ownership
> GigE Vision and USB3 Vision are hosted by A3 (Association for Advancing Automation); the specification text is available to licensees and members. Port 3956 is the GVCP port registered for GigE Vision. Sources: [A3 GigE Vision](https://www.automate.org/vision/vision-standards/vision-standards-gige-vision), [IANA service registry](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml?search=3956).

### Engineering dossier: GigE Vision streaming

| Aspect | Detail |
|---|---|
| What is it? | A UDP-based protocol for transporting images and controlling GenICam cameras over Ethernet |
| Why is it needed? | Standard, vendor-independent camera networking with long cables and multi-camera topologies |
| Physical / mathematical principle | Packet switching; throughput = packets/s × payload; loss probability grows with buffer occupancy |
| Internal operation | Camera DDR → GVSP packetiser (leader/payload/trailer) → MAC/PHY → switch → NIC → driver → SDK reassembly |
| Hardware involved | Camera MAC/PHY, switch, NIC, host CPU/RAM |
| Algorithms / protocols | GVCP (UDP 3956), GVSP, packet resend, heartbeat, PTP, action commands |
| Input representation | Frame in the camera buffer |
| Output representation | Reassembled image in host RAM |
| Interface to next component | GenTL producer → SDK → application |
| Key engineering parameters | Packet size, inter-packet delay, resend settings, NIC receive buffers, interrupt moderation |
| Selection & configuration | Jumbo frames end-to-end; dedicated NIC port per camera or a well-planned switch; filter driver |
| Common misconceptions | "More bandwidth fixes drops". Most drops come from host or switch buffering, not link rate |
| Limitations | ~118–124 MB/s per 1 GbE port; CPU load on hosts without a filter driver or offload |
| Troubleshooting | Monitor resend requests, lost packets and incomplete frames in the SDK statistics |
| Industrial use | Most factory inspection cameras; robot guidance; multi-camera lines |

## Jumbo frames, packet loss and resend

**Jumbo frames** (MTU > 1500, typically 9000 or 9014 bytes including headers, depending on the vendor's convention) must be supported and enabled on **every** element: camera (`GevSCPSPacketSize`), switch and NIC. A single non-jumbo hop silently drops oversized frames: the camera appears connected but no images arrive. Many SDKs auto-negotiate the packet size at start (a "test packet" probe).

**Where packets actually get lost:**

1. **NIC receive ring overflow**: the driver did not empty the ring before it filled (CPU busy, interrupt moderation too aggressive, ring too small).
2. **Switch buffer overflow**: several cameras burst into one output port at the same time.
3. **Socket/driver buffer overflow** in the host network stack, when no filter driver is used.
4. **Bit errors** (rare): the FCS check fails and the frame is discarded at the receiver.

Resends recover sporadic losses. **Systematic** loss, where every frame needs resends, indicates a configuration problem, and the resends themselves then add load.
