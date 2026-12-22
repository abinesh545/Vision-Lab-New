import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm18-f1', front: 'USB 2.0 pins', back: 'VBUS (+5 V), D−, D+, GND (+ ID on Mini/Micro).' },
  { id: 'm18-f2', front: 'USB 3 Standard-A extra pins', back: 'SSRX−/SSRX+, GND_DRAIN, SSTX−/SSTX+ (pins 5–9).' },
  { id: 'm18-f3', front: 'Type-C CC lines', back: 'Attach/orientation detection (Rp/Rd), current advertisement, USB PD BMC messaging; CC2 can supply VCONN.' },
  { id: 'm18-f4', front: 'USB-IF consumer names', back: 'USB 5Gbps, USB 10Gbps, USB 20Gbps, USB 40Gbps, USB 80Gbps (2024 guidelines).' },
  { id: 'm18-f5', front: 'NRZI rule (USB 2.0)', back: '0 = transition, 1 = no transition; stuff a 0 after six consecutive 1s.' },
  { id: 'm18-f6', front: '8b/10b', back: '8 data bits → 10-bit symbol; DC balance via running disparity; max run length 5; K28.5 comma for alignment; 80 % efficient.' },
  { id: 'm18-f7', front: '128b/132b', back: 'Gen 2 line code: 4-bit block header + 128 bits; 96.97 % efficient; relies on scrambling.' },
  { id: 'm18-f8', front: 'CDR', back: 'Clock-and-data recovery: a PLL-like loop that aligns a sampling clock to data transitions; no clock wire in USB 3.' },
  { id: 'm18-f9', front: 'De-emphasis / CTLE / DFE', back: 'TX pre-compensation; RX analogue high-frequency boost; RX feedback cancellation of ISI from decided bits.' },
  { id: 'm18-f10', front: 'SuperSpeed CRCs', back: 'Header: CRC-16 (+ CRC-5 on the link control word); data payload: CRC-32; LGOOD/LBAD + retry in the link layer.' },
  { id: 'm18-f11', front: 'xHCI TRB', back: '16-byte Transfer Request Block in RAM describing a buffer; queued on per-endpoint transfer rings.' },
  { id: 'm18-f12', front: 'Windows USB 3 stack', back: 'USBXHCI → UCX → USBHUB3 → client driver (WinUSB / vendor / usbvideo).' },
  { id: 'm18-f13', front: 'USB3 Vision streaming', back: 'Bulk endpoint carrying leader → payload → trailer per image; GenCP for control.' },
  { id: 'm18-f14', front: 'USB 2.0 HS bulk ceiling', back: '13 × 512 B per 125 µs microframe = 53.2 MB/s theoretical.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm18-e1',
    title: 'Will it fit on USB 5Gbps?',
    difficulty: 'intermediate',
    prompt:
      'A 2448 × 2048 camera outputs Mono12p (1.5 bytes/px). (a) What is the maximum frame rate on USB 5Gbps if practical throughput is 380 MB/s? (b) What would it be in Mono8? (c) What if the link falls back to USB 2.0 at 40 MB/s practical, in Mono8?',
    hints: ['Frame bytes = W × H × bytes/px.', 'fps = throughput / frame bytes.'],
    solution: String.raw`(a) Frame $= 2448 \times 2048 \times 1.5 = 7{,}520{,}256$ B. $380\times10^6 / 7{,}520{,}256 \approx 50.5$ fps.

(b) Mono8: $5{,}013{,}504$ B → $380\times10^6/5{,}013{,}504 \approx 75.8$ fps (if the sensor can deliver that).

(c) $40\times10^6/5{,}013{,}504 \approx 8.0$ fps, roughly ten times slower. Fallback is a dramatic failure, not a subtle one.`,
  },
  {
    id: 'm18-e2',
    title: 'Encode a bit stream with NRZI and bit stuffing',
    difficulty: 'foundation',
    prompt:
      'Encode the data bits 1 1 1 1 1 1 1 0 1 with USB 2.0 bit stuffing and NRZI. Assume the line starts in state J (call it H). List the stuffed bit sequence and the line states.',
    hints: ['Insert a 0 after the sixth consecutive 1.', 'A 0 toggles the line; a 1 holds it.'],
    solution: String.raw`Stuffed sequence: 1 1 1 1 1 1 **0** 1 0 1 (the bold 0 is inserted after six 1s; the seventh data 1 follows).

Line states, starting at H: 1→H, 1→H, 1→H, 1→H, 1→H, 1→H, 0→L, 1→L, 0→H, 1→H.

The receiver sees the transition at the stuffed bit, which keeps its clock locked, and then discards that bit.`,
  },
  {
    id: 'm18-e3',
    title: 'Line-coding and signal-propagation arithmetic',
    difficulty: 'intermediate',
    prompt:
      '(a) Compute the payload ceilings (MB/s) for USB 5Gbps (8b/10b) and USB 10Gbps (128b/132b). (b) How long is one unit interval at each rate? (c) For a 3 m cable with velocity factor 0.67, how many bits are in flight at 10 Gbit/s?',
    hints: ['UI = 1 / bit rate.', 'Delay = length / (0.67 c).'],
    solution: String.raw`(a) $5\times10^9 \times 0.8 / 8 = 500$ MB/s; $10\times10^9 \times 128/132 / 8 \approx 1212$ MB/s.

(b) UI = 200 ps at 5 Gbit/s, 100 ps at 10 Gbit/s.

(c) $v = 0.67 \times 3\times10^8 \approx 2.01\times10^8$ m/s. Delay $= 3/2.01\times10^8 \approx 14.9$ ns. Bits in flight $= 14.9\ \text{ns}/0.1\ \text{ns} \approx 149$ bits.`,
  },
  {
    id: 'm18-e4',
    title: 'Diagnose a multi-camera USB system',
    difficulty: 'advanced',
    prompt:
      'Two USB3 Vision cameras, each needing 250 MB/s, are connected to two adjacent rear ports of a PC. Both drop frames; each alone works. Explain the likely cause and give two fixes.',
    hints: ['How many host controllers serve those ports?'],
    solution: String.raw`Adjacent ports very likely share one xHCI controller (and its PCIe uplink). 2 × 250 = 500 MB/s exceeds the practical ≈ 380–420 MB/s of a single 5 Gbit/s controller path, so both cameras are starved and their buffers overflow.

Fixes: (1) install a multi-controller PCIe USB card with **one dedicated controller per camera**, or use ports verified to be on different controllers. (2) If that is impossible, throttle each camera with the DeviceLinkThroughputLimit feature (e.g. 180 MB/s), reduce the ROI or the frame rate, or use a packed pixel format, so that the sum stays below ~75 % of the controller capacity.`,
  },
];
