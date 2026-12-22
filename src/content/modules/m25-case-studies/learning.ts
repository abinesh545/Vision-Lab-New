import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm25-f1', front: 'Expanded uncertainty', back: String.raw`$U = k\,u_c$, $u_c = \sqrt{\sum u_i^2}$ (uncorrelated), usually k = 2.` },
  { id: 'm25-f2', front: 'Motion-blur exposure limit', back: String.raw`$t_{exp} \le b_{px}\,s / v$ (b = allowed blur in px, s = mm/px).` },
  { id: 'm25-f3', front: 'Encoder trigger delay', back: 'Delay counts = distance / (mm per count) — independent of speed.' },
  { id: 'm25-f4', front: '5 MP Mono8 data per frame', back: '2448 × 2048 = 5,013,504 B ≈ 5.0 MB.' },
  { id: 'm25-f5', front: 'GigE usable payload (planning)', back: '≈ 115 MB/s (ESTIMATE) → ≈ 23 fps of 5 MP Mono8.' },
  { id: 'm25-f6', front: 'PTP in GigE Vision', back: 'IEEE 1588 clock sync (GigE Vision 2.0+) for comparable timestamps and scheduled action commands.' },
  { id: 'm25-f7', front: 'RealSense D405 key specs (verified)', back: 'Ideal range 7–50 cm; ±2 % at 50 cm; 18 mm baseline; no IR projector; depth FOV ~84–87° × 58°.' },
  { id: 'm25-f8', front: 'Belt plane calibration', back: 'RANSAC plane on empty belt → LSQ refine → height h = nᵀp + d with n pointing up.' },
  { id: 'm25-f9', front: 'Statistical outlier removal', back: 'Remove points whose mean k-NN distance exceeds μ + α·σ of all points (PCL).' },
  { id: 'm25-f10', front: 'AABB vs OBB', back: 'AABB is axis-aligned (overestimates rotated objects); OBB/min-area rectangle follows the object orientation.' },
  { id: 'm25-f11', front: 'Rotating calipers', back: 'Finds the minimum-area rectangle by testing orientations of convex-hull edges.' },
  { id: 'm25-f12', front: 'Height percentile', back: 'P99/P95 of cluster heights: robust to ≤ 1 %/5 % outliers; introduces a small, calibratable bias.' },
  { id: 'm25-f13', front: 'Box vs integrated volume', back: 'L·W·H of the oriented box vs Σ h·A_cell of the height map; soft bags differ strongly.' },
  { id: 'm25-f14', front: 'Link utilisation rule of thumb', back: 'Keep sustained camera link load below ≈ 80 % to leave headroom for resends and bursts.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm25-e1',
    title: 'Multi-camera storage and network plan',
    difficulty: 'intermediate',
    prompt:
      'Six 5 MP Mono8 cameras (2448 × 2048) run at 15 fps for a 10-hour day. Compute per-camera and total data rates (MB/s, Gbit/s), whether a switch with a 1G or 10G uplink is needed, and the storage per day uncompressed and with 2:1 lossless compression.',
    hints: ['5,013,504 B per frame.', 'Storage = rate × 36,000 s.'],
    solution: String.raw`Per camera: $5\,013\,504 \times 15 = 75\,202\,560$ B/s = 75.2 MB/s = 0.602 Gbit/s (60 % of a GigE link — acceptable but little headroom).

Total: $6 \times 75.2 = 451.2$ MB/s = 3.61 Gbit/s → 10G uplink (or direct NIC ports); 1G uplink impossible.

Storage: $451\,215\,360 \times 36\,000 = 1.624\times10^{13}$ B ≈ 16.2 TB/day uncompressed; ≈ 8.1 TB with 2:1 compression. Sustained write ≥ 451 MB/s → NVMe/RAID.`,
  },
  {
    id: 'm25-e2',
    title: 'Baggage box from a rotated footprint',
    difficulty: 'intermediate',
    prompt:
      'A hard-shell case is 700 × 450 mm and lies rotated 20° on the belt; P99 height = 280 mm. Compute AABB dimensions, the overestimate of footprint area, the true box volume and the AABB-based volume.',
    hints: ['cos 20° = 0.9397, sin 20° = 0.3420.'],
    solution: String.raw`Along travel: $700(0.9397) + 450(0.3420) = 657.8 + 153.9 = 811.7$ mm.
Across: $700(0.3420) + 450(0.9397) = 239.4 + 422.9 = 662.3$ mm.

AABB area $= 811.7 \times 662.3 = 537\,589$ mm² vs true $315\,000$ mm² → +70.7 %.

True box volume $= 0.700 \times 0.450 \times 0.280 = 0.0882$ m³. AABB volume $= 0.8117 \times 0.6623 \times 0.280 = 0.1505$ m³ (+70.7 %). Use the minimum-area rectangle.`,
  },
  {
    id: 'm25-e3',
    title: 'Is the D405 good enough?',
    difficulty: 'advanced',
    prompt:
      'A colleague proposes a RealSense D405 at 0.45 m above a 1.0 m belt for bags up to 0.6 m tall. Using the datasheet FOV (H 84°) and the published ideal range/accuracy, list the geometric and accuracy problems and propose an alternative path.',
    hints: ['Width covered at 0.45 m: 2·0.45·tan 42°.', 'Top of a 0.6 m bag vs camera height.'],
    solution: String.raw`Width covered at the belt: $2 \times 0.45 \times 0.9004 = 0.81$ m < 1.0 m → belt edges not seen.

A 0.6 m bag is taller than the 0.45 m mounting height → collision; even 0.4 m bags put their top at 5 cm (< 7 cm min-Z) with a tiny FOV.

To see a 0.7 m wide top of a 0.6 m bag, the camera must be ≈ 0.99 m high → belt at ≈ 2× the 50 cm ideal range; extrapolated error ≈ ±39 mm (ESTIMATE) vs ±10 mm requirement. No projector → holes on uniform dark bags.

Alternative: keep the D405 for a scaled bench prototype of the software pipeline; for production evaluate a wide-range laser profiler, an industrial ToF/active-stereo camera designed for 1–2.5 m, and/or light curtains, validated with reference boxes.`,
  },
];
