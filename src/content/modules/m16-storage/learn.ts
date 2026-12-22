import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm16-f1', front: 'Recording capacity formula', back: '$C = N_c \\cdot S \\cdot f \\cdot t \\cdot d / \\text{CR} \\cdot (1 + o)$' },
  { id: 'm16-f2', front: 'Recording time', back: '$t = C_{available} / (R \\cdot d / \\text{CR})$' },
  { id: 'm16-f3', front: 'Seconds per hour / shift / day / 30 days', back: '3,600 / 28,800 / 86,400 / 2,592,000.' },
  { id: 'm16-f4', front: '400 MB/s per hour', back: '1.44 TB (1.31 TiB).' },
  { id: 'm16-f5', front: 'Duty cycle', back: 'Fraction of time actually recorded (schedule × line utilisation × event selection).' },
  { id: 'm16-f6', front: '1 TB in TiB', back: '0.9095 TiB — shown as "931 GB" by Windows.' },
  { id: 'm16-f7', front: 'SLC cache', back: 'Fast pseudo-SLC write region of a TLC/QLC SSD; once full, writes drop to the slower native rate.' },
  { id: 'm16-f8', front: 'TBW and DWPD', back: 'Endurance ratings: total terabytes written, or full drive writes per day over the warranty period.' },
  { id: 'm16-f9', front: 'RAID 6 usable capacity', back: '(N − 2) × D; tolerates two drive failures.' },
  { id: 'm16-f10', front: 'RAID 10 usable capacity', back: 'N × D / 2; fast writes, tolerates one failure per mirror.' },
  { id: 'm16-f11', front: 'SATA III ceiling', back: '6 Gbit/s × 8/10 ÷ 8 = 600 MB/s.' },
  { id: 'm16-f12', front: 'Ring-buffer retention', back: 'Keep N segments; delete the oldest before writing the newest.' },
  { id: 'm16-f13', front: 'Free-space margin', back: 'Keep ≈ 15–20 % free: filesystems, SSDs and RAID rebuilds slow down when nearly full.' },
  { id: 'm16-f14', front: 'Small-file problem', back: 'Per-file metadata operations dominate; use container files, segment folders and large aligned writes.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm16-e1',
    title: 'Two 12 MP cameras for one shift',
    difficulty: 'foundation',
    prompt: 'Two cameras record 12 MP `Mono8` (12,000,000 px) at 10 fps for an 8-hour shift. Compute the data rate, storage per hour and per shift (TB and TiB), and the number of images.',
    hints: ['12 MB per frame.', 'Shift = 28,800 s.'],
    solution:
      'Rate: $2 \\times 12 \\text{ MB} \\times 10 = 240$ MB/s.\n\nPer hour: $240 \\times 3{,}600 = 864{,}000$ MB = 0.864 TB (0.786 TiB).\n\nPer shift: $0.864 \\times 8 = 6.912$ TB ($6.912 \\times 10^{12} / 2^{40} = 6.286$ TiB).\n\nImages: $2 \\times 10 \\times 28{,}800 = 576{,}000$.',
  },
  {
    id: 'm16-e2',
    title: 'Size a 30-day archive with margin',
    difficulty: 'intermediate',
    prompt:
      'For 4 × 5 MP `Mono8` × 20 fps, one 8-hour shift per day, 30-day retention, 1 KB sidecar + 2 KB slack per image and 20 % free-space margin, compute required usable capacity and the number of 20 TB drives in RAID 6.',
    hints: ['Start from 400 MB/s.', 'Images over 30 days = 4 × 20 × 28,800 × 30.'],
    solution:
      'Per shift: $400 \\text{ MB/s} \\times 28{,}800 = 11.52$ TB; 30 days: 345.6 TB (314.32 TiB).\n\nImages: $69{,}120{,}000$; metadata $\\approx 69.12 \\times 10^{6} \\times 3$ KB $= 0.207$ TB → 345.8 TB.\n\nWith 20 % free: $345.8 / 0.8 = 432.3$ TB (393.2 TiB).\n\nRAID 6: $432.3 / 20 = 21.6$ → 22 data + 2 parity = 24 drives, giving 440 TB usable.',
  },
  {
    id: 'm16-e3',
    title: 'Hot-tier SSD selection',
    difficulty: 'advanced',
    prompt:
      'A recorder must absorb 400 MB/s for 8 hours, then copy to an archive during the remaining 16 hours. Candidate A: 4 TB consumer QLC NVMe, 5,000 MB/s peak, ≈ 150 MB/s post-cache, 800 TBW. Candidate B: 15.36 TB enterprise TLC NVMe, 2,000 MB/s steady-state write, 1 DWPD × 5 years. Evaluate capacity, sustained write, copy rate and endurance.',
    hints: ['Shift volume = 11.52 TB.', 'Copy rate = 11.52 TB / 57,600 s.'],
    solution:
      'Shift volume 11.52 TB; required sustained write 400 MB/s; archive copy needs $11.52 \\times 10^{12} / 57{,}600 = 200$ MB/s read concurrently with no recording.\n\n**A:** capacity 4 TB < 11.52 TB (holds at most $4 \\times 10^{12} / 4 \\times 10^{8} = 10{,}000$ s ≈ 2.8 h even if empty); post-cache 150 MB/s < 400 MB/s; endurance $800 / 11.52 = 69$ days. Fails on all three.\n\n**B:** capacity 15.36 TB (90 % usable = 13.82 TB ≥ 11.52 TB ✓); 2,000 MB/s steady state = 20 % utilisation ✓; endurance $15.36 \\times 365 \\times 5 = 28{,}032$ TBW → $2{,}433$ days ≈ 6.7 years ✓. Choose B.',
  },
];
