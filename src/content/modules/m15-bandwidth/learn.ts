import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm15-f1', front: 'Camera data rate', back: '$R = W \\cdot H \\cdot \\text{bpp} \\cdot f$ bit/s; divide by 8 for B/s.' },
  { id: 'm15-f2', front: '1 Gbit/s in MB/s', back: '125 MB/s (nominal, before overhead).' },
  { id: 'm15-f3', front: '8b/10b overhead', back: '20 % of the line rate (USB 5Gbps, CoaXPress up to CXP-12, PCIe Gen1/2).' },
  { id: 'm15-f4', front: '128b/132b overhead', back: '≈ 3 % (USB 10Gbps and 20Gbps).' },
  { id: 'm15-f5', front: 'USB 5Gbps: after coding vs typical usable', back: '500 MB/s after 8b/10b; typically ≈ 350–420 MB/s usable (estimate, host-dependent).' },
  { id: 'm15-f6', front: 'GigE payload ceiling (1500 / 9000 MTU)', back: '118.98 MB/s / 123.98 MB/s theoretical; typical 110–118 MB/s.' },
  { id: 'm15-f7', front: 'Camera Link Base / Medium / Full / Deca', back: '255 / 510 / 680 / 850 MB/s at 85 MHz (24/48/64/80 bit).' },
  { id: 'm15-f8', front: 'CXP-6 and CXP-12 per link', back: '6.25 and 12.5 Gbit/s line rate → 625 and 1,250 MB/s after 8b/10b.' },
  { id: 'm15-f9', front: 'MIPI D-PHY v2.5 per lane', back: 'Up to 4.5 Gbit/s over the standard channel; 4 lanes = 18 Gbit/s.' },
  { id: 'm15-f10', front: 'Oversubscription ratio', back: 'Sum of input rates ÷ usable uplink rate; must stay well below 1.' },
  { id: 'm15-f11', front: 'Design headroom rule', back: 'Keep sustained load ≤ 70–80 % of usable (not nominal) throughput at every shared stage.' },
  { id: 'm15-f12', front: 'Bayer vs RGB on the wire', back: 'BayerRG8 = 1 B/px, RGB8 = 3 B/px: transmit Bayer and demosaic on the host.' },
  { id: 'm15-f13', front: 'PCIe Gen3 ×1 usable', back: '8 GT/s × 128/130 ÷ 8 ≈ 985 MB/s per direction before TLP overhead.' },
  { id: 'm15-f14', front: 'Buffer survival time', back: '$t = B / (R_{in} - R_{out})$ — finite for any sustained overload.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm15-e1',
    title: 'Choose an interface for a 12-bit 5 MP camera',
    difficulty: 'intermediate',
    prompt:
      'A 2448 × 2048 camera must run `Mono12p` at 75 fps. Compute the data rate and decide between USB 5Gbps, 5GigE, 10GigE, CXP-6 × 1 and CXP-12 × 1 using the typical usable estimates (380, 590, 1,150, 600, 1,200 MB/s) and a 75 % budget.',
    hints: ['Mono12p = 1.5 B/px.', 'Utilisation = rate / usable.'],
    solution:
      '$R = 5{,}013{,}504 \\times 1.5 \\times 75 = 564{,}019{,}200$ B/s = 564.0 MB/s = 4.512 Gbit/s.\n\n| Interface | Utilisation | Verdict |\n|---|---|---|\n| USB 5Gbps | 148 % | No |\n| 5GigE | 96 % | No headroom |\n| 10GigE | 49 % | Yes |\n| CXP-6 × 1 | 94 % | No (use × 2: 47 %) |\n| CXP-12 × 1 | 47 % | Yes |\n\nIn unpacked `Mono12` the rate would be 752 MB/s — note how packing alone moves the design.',
  },
  {
    id: 'm15-e2',
    title: 'PCIe slot for a dual 10GigE NIC',
    difficulty: 'intermediate',
    prompt: 'A dual-port 10GigE NIC must sustain 1.1 GB/s on each port simultaneously. Which of PCIe Gen2 ×4, Gen3 ×2, Gen3 ×4 and Gen2 ×8 are sufficient?',
    hints: ['Gen2 = 500 MB/s per lane, Gen3 ≈ 985 MB/s per lane, before TLP overhead.'],
    solution:
      'Required ≈ 2.2 GB/s plus TLP overhead (~2.4 GB/s).\n\n- Gen2 ×4 = 2.0 GB/s → insufficient.\n- Gen3 ×2 = 1.97 GB/s → insufficient.\n- Gen3 ×4 = 3.94 GB/s → sufficient (≈ 60 %).\n- Gen2 ×8 = 4.0 GB/s → sufficient.\n\nAlso check that the slot is wired electrically for the lanes it physically accepts (an ×16 slot may be ×4 electrically).',
  },
  {
    id: 'm15-e3',
    title: 'Four GigE cameras through one switch',
    difficulty: 'intermediate',
    prompt:
      'Four 1920 × 1200 `Mono8` GigE cameras run at 40 fps each through a switch to one PC. Compute per-camera and total rates, the utilisation of a 1 GbE and a 10 GbE uplink, and propose a deterministic topology.',
    hints: ['Per camera: 2,304,000 B × 40.', 'Usable GigE ≈ 115 MB/s, 10GigE ≈ 1,150 MB/s (estimates).'],
    solution:
      'Per camera: $2{,}304{,}000 \\times 40 = 92.16$ MB/s (737 Mbit/s) → 80 % of a GigE port.\n\nTotal: $4 \\times 92.16 = 368.64$ MB/s = 2.95 Gbit/s.\n\n1 GbE uplink: 368.64 / 115 = 3.2:1 oversubscribed → fails. 10 GbE uplink: 368.64 / 1,150 = 32 % → works if the switch buffers simultaneous frame bursts (≈ 9.2 MB if all trigger at once) or transmission is staggered with `GevSCFTD`/`GevSCPD`.\n\nMost deterministic: a quad-port GigE NIC, one camera per port, in a PCIe slot with ≥ 0.5 GB/s (Gen2 ×4 gives 2 GB/s).',
  },
  {
    id: 'm15-e4',
    title: 'Maximum frame rate on GigE',
    difficulty: 'foundation',
    prompt: 'What is the maximum frame rate of a 1920 × 1200 camera on GigE at a 75 % budget of 115 MB/s in `Mono8` and in `Mono12p`?',
    hints: ['Budget = 86.25 MB/s.'],
    solution:
      'Budget $= 0.75 \\times 115 = 86.25$ MB/s.\n\nMono8: frame = 2.304 MB → $86.25 / 2.304 = 37.4$ fps.\n\nMono12p: frame = 3.456 MB → $86.25 / 3.456 = 24.96$ fps ≈ 25 fps.',
  },
];
