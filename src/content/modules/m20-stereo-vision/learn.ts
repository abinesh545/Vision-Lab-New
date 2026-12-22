import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm20-f1', front: 'Disparity', back: 'Horizontal pixel shift d = u_L − u_R of the same point in a rectified stereo pair.' },
  { id: 'm20-f2', front: 'Triangulation law', back: String.raw`$Z = f_{px} B / d$` },
  { id: 'm20-f3', front: 'Depth uncertainty', back: String.raw`$\Delta Z \approx Z^2 \Delta d / (f B)$ — quadratic in Z.` },
  { id: 'm20-f4', front: 'K matrix', back: 'Intrinsics: fx, fy (pixels), cx, cy (principal point), skew s.' },
  { id: 'm20-f5', front: 'Extrinsics', back: 'Rotation R and translation t between cameras; |t| = baseline.' },
  { id: 'm20-f6', front: 'k1, k2, k3 / p1, p2', back: 'Radial / tangential lens distortion coefficients (Brown–Conrady).' },
  { id: 'm20-f7', front: 'Fundamental matrix', back: String.raw`3×3 rank-2 matrix with $x_2^\top F x_1 = 0$ for pixel correspondences; $F = K_2^{-\top} E K_1^{-1}$.` },
  { id: 'm20-f8', front: 'Rectification', back: 'Undistort + rotate both views so epipolar lines are image rows; implemented as a remap LUT.' },
  { id: 'm20-f9', front: 'Census cost', back: 'Hamming distance between bit strings of "neighbour < centre" comparisons; robust and hardware-friendly.' },
  { id: 'm20-f10', front: 'SGM', back: 'Semi-global matching: aggregates costs along several 1D paths with smoothness penalties P1, P2.' },
  { id: 'm20-f11', front: 'Back-projection', back: String.raw`$X = (u-c_x)Z/f_x$, $Y = (v-c_y)Z/f_y$.` },
  { id: 'm20-f12', front: 'Min-Z', back: String.raw`$Z_{min} = fB/d_{max}$; RealSense searches 126 disparities.` },
  { id: 'm20-f13', front: 'D405 key facts (datasheet)', back: '18 mm baseline, OV9782 global shutter, 1280×720 depth up to 90 fps, no projector (passive), RGB from left imager, Min-Z 70 mm at 848×480.' },
  { id: 'm20-f14', front: 'Active vs structured light', back: 'Active stereo: projector only adds texture. Structured light: calibrated coded pattern decoded by one camera.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm20-e1',
    title: 'Depth and XYZ from disparity',
    difficulty: 'intermediate',
    prompt:
      'A rectified stereo pair has fx = fy = 1200 px, cx = 640, cy = 480 and B = 75 mm. A pixel at (u, v) = (900, 300) has disparity 45.0 px. Compute Z, X, Y and the Euclidean range.',
    hints: ['Z = fB/d first.', 'Then X = (u − cx)Z/fx.'],
    solution: String.raw`$Z = 1200 \times 75 / 45 = 2000$ mm.

$X = (900 - 640) \times 2000/1200 = 433.3$ mm.

$Y = (300 - 480)\times 2000/1200 = -300.0$ mm.

$R = \sqrt{433.3^2 + 300^2 + 2000^2} = \sqrt{187{,}778 + 90{,}000 + 4{,}000{,}000} \approx 2068.3$ mm.`,
  },
  {
    id: 'm20-e2',
    title: 'Derive and apply the uncertainty law',
    difficulty: 'intermediate',
    prompt:
      'Derive ΔZ ≈ Z²Δd/(fB) from Z = fB/d. Then, for f = 900 px, B = 50 mm and Δd = 0.1 px, compute ΔZ at 0.5 m, 1 m and 2 m. What baseline is needed to get ΔZ = 2 mm at 2 m?',
    hints: [String.raw`$dZ/dd = -fB/d^2$ and $d = fB/Z$.`],
    solution: String.raw`$\frac{dZ}{dd} = -\frac{fB}{d^2} = -\frac{fB}{(fB/Z)^2} = -\frac{Z^2}{fB}$, so $|\Delta Z| \approx \frac{Z^2}{fB}\Delta d$.

$fB = 45{,}000$ px·mm. At 500 mm: $250{,}000 \times 0.1/45{,}000 = 0.56$ mm. At 1000 mm: $2.22$ mm. At 2000 mm: $8.89$ mm.

For 2 mm at 2 m: $B = Z^2\Delta d/(f\,\Delta Z) = 4\times10^6 \times 0.1/(900 \times 2) = 222$ mm.`,
  },
  {
    id: 'm20-e3',
    title: 'RealSense D405 noise floor and range check',
    difficulty: 'advanced',
    prompt:
      'Using B = 18 mm, Δd = 0.08 px (assumption), f = 640 px at 1280 × 720 and f = 424 px at 848 × 480, and a 126-px disparity range: (a) Can 1280 × 720 measure an object at 80 mm? (b) Compute ΔZ at 80 mm with a valid mode. (c) Compute ΔZ at 300 mm at 1280 × 720 and compare it with the ±2 % datasheet accuracy envelope.',
    hints: ['Check d = fB/Z against 126 px.', 'ΔZ = Z²Δd/(fB).'],
    solution: String.raw`(a) $d = 640 \times 18/80 = 144$ px > 126 px, so **no**: the object is below Min-Z (the datasheet gives 100 mm for this mode).

(b) At 848 × 480: $d = 424 \times 18/80 = 95.4$ px, which is valid. $\Delta Z = 80^2 \times 0.08/(424 \times 18) = 512/7632 = 0.067$ mm.

(c) $\Delta Z = 300^2 \times 0.08/11{,}520 = 7200/11{,}520 = 0.63$ mm RMS (0.21 %). The ±2 % envelope at 300 mm is ±6 mm. The ideal-model noise is far smaller than the guaranteed accuracy, because accuracy also includes calibration bias, texture- and lighting-dependent effects, and margin.`,
  },
  {
    id: 'm20-e4',
    title: 'Census transform by hand',
    difficulty: 'foundation',
    prompt:
      'Compute the 8-bit Census code (bit = 1 if neighbour < centre, row-major, skipping the centre) for the 3×3 windows L = [10 20 30 / 40 25 10 / 50 5 26] and R = [12 22 33 / 41 27 11 / 55 6 30], and their Hamming distance.',
    hints: ['Compare each neighbour with the centre value of its own window.'],
    solution: String.raw`L (centre 25): 10→1, 20→1, 30→0, 40→0, 10→1, 50→0, 5→1, 26→0 → **11001010**.

R (centre 27): 12→1, 22→1, 33→0, 41→0, 11→1, 55→0, 6→1, 30→0 → **11001010**.

Hamming distance = **0**. The windows differ by a small brightness offset, but Census is unaffected, which illustrates its radiometric robustness.`,
  },
];
