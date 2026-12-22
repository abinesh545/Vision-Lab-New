import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm19-f1', front: '1000BASE-T signalling', back: '4 pairs, PAM-5, 125 MBd, 2 bits/symbol/pair, full duplex via hybrid + echo cancellation, 100 m Cat5e.' },
  { id: 'm19-f2', front: 'Ethernet wire overhead', back: 'Preamble+SFD 8 + header 14 + FCS 4 + IFG 12 = 38 bytes per frame beyond the MTU.' },
  { id: 'm19-f3', front: 'GVSP header stack inside MTU', back: 'IPv4 20 + UDP 8 + GVSP 8 (standard) = 36 bytes.' },
  { id: 'm19-f4', front: 'GVSP efficiency', back: String.raw`$\eta = (\text{MTU}-36)/(\text{MTU}+38)$: 95.2 % at 1500, 99.2 % at 9000.` },
  { id: 'm19-f5', front: 'GVCP', back: 'GigE Vision Control Protocol: UDP port 3956, discovery, register/memory access, resend requests, action commands, events.' },
  { id: 'm19-f6', front: 'GVSP block', back: 'Leader → payload packets (block ID + packet ID) → trailer.' },
  { id: 'm19-f7', front: 'Heartbeat', back: 'Controlling application must access the camera within GevHeartbeatTimeout or control is released.' },
  { id: 'm19-f8', front: 'Inter-packet delay', back: 'GevSCPD: idle gap after each packet; lowers peak rate so several cameras interleave in a switch.' },
  { id: 'm19-f9', front: 'Store-and-forward latency', back: 'Frame length × 8 / link rate per hop: ≈ 72 µs for a 9038-byte frame at 1 Gbit/s.' },
  { id: 'm19-f10', front: 'PTP (IEEE 1588)', back: 'Synchronises camera clocks to a grandmaster using timestamped message exchange and path-delay measurement.' },
  { id: 'm19-f11', front: 'GenTL', back: 'C API between transport-layer producers (.cti) and consumers (SDKs/applications).' },
  { id: 'm19-f12', front: 'Camera Link Base/Medium/Full/80-bit', back: '≈ 255 / 510 / 680 / 850 MB/s at 85 MHz; frame grabber; ≤ ~10 m.' },
  { id: 'm19-f13', front: 'CoaXPress 2.0', back: 'Up to 12.5 Gbit/s per coax (CXP-12), uplink 41.6 Mbit/s, PoCXP ≈ 13 W, frame grabber.' },
  { id: 'm19-f14', front: 'Where GigE packets are lost', back: 'NIC RX ring, switch output buffer, host socket/driver buffers; rarely bit errors.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm19-e1',
    title: 'Jumbo vs standard frames for a 12 MP camera',
    difficulty: 'intermediate',
    prompt:
      'A 4096 × 3000 Mono8 GigE camera runs on 1000BASE-T. (a) How many GVSP payload packets per image at MTU 1500 and 9000? (b) Maximum fps for each? (c) Packets per second at the maximum fps for each case.',
    hints: ['Image data per packet = MTU − 36.', 'Usable throughput = 125 MB/s × η.'],
    solution: String.raw`Image $= 4096 \times 3000 = 12{,}288{,}000$ B.

(a) MTU 1500: $\lceil 12{,}288{,}000 / 1464 \rceil = 8394$ packets. MTU 9000: $\lceil 12{,}288{,}000/8964 \rceil = 1371$ packets.

(b) 1500: $118.99 / 12.288 \approx 9.68$ fps. 9000: $123.98/12.288 \approx 10.09$ fps.

(c) 1500: $8394 \times 9.68 \approx 81{,}300$ packets/s. 9000: $1371 \times 10.09 \approx 13{,}800$ packets/s. That is roughly 6× fewer packets, which is the main CPU and reliability benefit.`,
  },
  {
    id: 'm19-e2',
    title: 'Plan a four-camera GigE cell',
    difficulty: 'intermediate',
    prompt:
      'Four 2448 × 2048 Mono8 cameras must each run at 10 fps. Option A: one unmanaged switch with one 1 GbE uplink. Option B: a 4-port NIC. Compute the load for each option and recommend one, with throughput limits.',
    hints: ['Per camera rate = W × H × fps.', 'Usable 1 GbE with jumbo ≈ 124 MB/s.'],
    solution: String.raw`Per camera: $2448 \times 2048 \times 10 = 50.1$ MB/s. Total: 200.5 MB/s.

Option A: $200.5/124 = 162\,\%$ utilisation, which is impossible. Frames will drop no matter how the cameras are tuned.

Option B: each port carries $50.1/124 = 40\,\%$, comfortably within limits. Recommend B (or a switch with a 10 GbE uplink). Still set each camera's DeviceLinkThroughputLimit to ≈ 60–80 MB/s so that a camera does not burst at full line rate. Install the filter driver and maximise RX buffers on all four ports.`,
  },
  {
    id: 'm19-e3',
    title: 'Interface selection',
    difficulty: 'advanced',
    prompt:
      'Select an interface for: (a) a 25 MP camera at 80 fps, 10-bit packed, PC 15 m away; (b) a 5 MP camera at 20 fps, 60 m from the cabinet, PoE desired; (c) a 2 MP camera at 60 fps next to a small PC in a benchtop instrument. Justify with data rates.',
    hints: ['Compute the rate for each case: W·H·bytes/px·fps.', 'Compare with the usable throughput in the comparison table.'],
    solution: String.raw`(a) $25\times10^6 \times 1.25 \times 80 = 2.5$ GB/s. That exceeds 10GigE (~1.1 GB/s) and USB. **CoaXPress 2.0**, 2–4 × CXP-12 (≈1.2 GB/s each), with a frame grabber; 15 m is within CXP-12 reach.

(b) $5\times10^6 \times 1 \times 20 = 100$ MB/s (Mono8). That fits **GigE Vision** with jumbo frames (~124 MB/s, 81 % utilisation). 60 m is within the 100 m limit and PoE is available. Consider 2.5GigE if more headroom is needed.

(c) $2\times10^6 \times 1 \times 60 = 120$ MB/s. **USB3 Vision** (~380 MB/s) gives good margin, is cheap and simple, and the short cable is fine.`,
  },
];
