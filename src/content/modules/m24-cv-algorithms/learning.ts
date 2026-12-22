import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm24-f1', front: 'Gaussian kernel', back: String.raw`$G = \frac{1}{2\pi\sigma^2}e^{-(x^2+y^2)/2\sigma^2}$; separable; size ≈ 2⌈3σ⌉+1.` },
  { id: 'm24-f2', front: 'Otsu criterion', back: String.raw`$\max_t\ \omega_0\omega_1(\mu_0-\mu_1)^2$` },
  { id: 'm24-f3', front: 'Adaptive threshold', back: 'T(x,y) = local (Gaussian) mean over blockSize − C.' },
  { id: 'm24-f4', front: 'Canny stages', back: 'Gaussian smoothing → Sobel gradient → non-maximum suppression → double threshold → hysteresis.' },
  { id: 'm24-f5', front: 'Erosion / dilation (sets)', back: String.raw`$A\ominus B = \{z \mid B_z \subseteq A\}$; $A\oplus B = \{z \mid \hat B_z \cap A \ne \emptyset\}$` },
  { id: 'm24-f6', front: 'Opening vs closing', back: 'Opening = erode then dilate (removes specks). Closing = dilate then erode (fills holes/gaps).' },
  { id: 'm24-f7', front: 'Suzuki–Abe', back: 'Border-following algorithm behind findContours; produces contours and their hierarchy.' },
  { id: 'm24-f8', front: 'Circularity', back: String.raw`$4\pi A/P^2$ — 1 for an ideal circle; digital perimeters bias it below 1.` },
  { id: 'm24-f9', front: 'NCC (TM_CCOEFF_NORMED)', back: 'Correlation of mean-subtracted template and window divided by the product of their norms; range −1…1.' },
  { id: 'm24-f10', front: 'Hu moments', back: 'Seven invariants of normalised central moments; invariant to translation, scale, rotation.' },
  { id: 'm24-f11', front: 'Parabolic sub-pixel offset', back: String.raw`$\delta = \frac{g_{-1}-g_{+1}}{2(g_{-1}-2g_0+g_{+1})}$` },
  { id: 'm24-f12', front: 'RANSAC iterations', back: String.raw`$N = \log(1-p)/\log(1-w^s)$` },
  { id: 'm24-f13', front: 'Kåsa circle fit', back: 'x² + y² + Dx + Ey + F = 0 solved linearly; centre (−D/2, −E/2); biased on short arcs.' },
  { id: 'm24-f14', front: 'Zhang calibration', back: 'Planar target, ≥3 views; homographies → closed-form K → LM refinement incl. distortion; report RMS reprojection error.' },
  { id: 'm24-f15', front: 'Cg / Cgk', back: String.raw`$C_g = 0.2T/(6s)$, $C_{gk} = (0.1T - |\bar x - x_{ref}|)/(3s)$; ≥ 1.33.` },
];

export const exercises: Exercise[] = [
  {
    id: 'm24-e1',
    title: 'Sub-pixel edge and scale',
    difficulty: 'intermediate',
    prompt:
      'Gradient magnitudes across a left edge at x = 119, 120, 121 are 55, 120, 95; across the right edge at x = 1119, 1120, 1121 they are 90, 130, 60. FOV 100 mm over 2448 px. Compute both sub-pixel edge positions, the width in px and in mm.',
    hints: [String.raw`$\delta = (g_{-1}-g_{+1})/(2(g_{-1}-2g_0+g_{+1}))$`, 's = 100/2448 mm/px'],
    solution: String.raw`Left: δ = (55 − 95)/(2(55 − 240 + 95)) = −40/−180 = +0.222 → x = 120.222.

Right: δ = (90 − 60)/(2(90 − 260 + 60)) = 30/−220 = −0.136 → x = 1119.864.

Width = 1119.864 − 120.222 = 999.642 px.

s = 100/2448 = 0.040850 mm/px → 999.642 × 0.040850 = 40.835 mm.`,
  },
  {
    id: 'm24-e2',
    title: 'RANSAC budget',
    difficulty: 'intermediate',
    prompt:
      'Edge points on a circular bore contain 40 % inliers (burrs and a neighbouring edge are outliers). How many RANSAC iterations are needed for 99 % and 99.9 % confidence? How does it change for a line fit with the same data?',
    hints: ['Circle s = 3, line s = 2.'],
    solution: String.raw`Circle: $w^3 = 0.064$, $\ln(0.936) = -0.06614$.
99 %: N = 4.605/0.06614 = 69.6 → 70. 99.9 %: N = 6.908/0.06614 = 104.4 → 105.

Line: $w^2 = 0.16$, $\ln(0.84) = -0.17435$.
99 %: 4.605/0.17435 = 26.4 → 27. 99.9 %: 6.908/0.17435 = 39.6 → 40.`,
  },
  {
    id: 'm24-e3',
    title: 'Type-1 capability study',
    difficulty: 'advanced',
    prompt:
      'A bore diameter has tolerance 12.00 ± 0.05 mm. A reference ring of 12.000 mm measured 50 times gives mean 12.004 mm and s = 0.0025 mm. Compute Cg and Cgk and decide. What repeatability s would be needed for Cg = 1.33 if the bias stayed?',
    hints: ['T = 0.1 mm.', 'Cgk ≥ 1.33 also required.'],
    solution: String.raw`T = 0.10 mm. Cg = 0.2·0.10/(6·0.0025) = 0.02/0.015 = 1.33.
Cgk = (0.01 − 0.004)/(3·0.0025) = 0.006/0.0075 = 0.80 → **not capable** (bias too large).

For Cg = 1.33 the current s already suffices (s = 0.02/(6·1.33) = 0.0025 mm), but Cgk = 1.33 with bias 0.004 requires s = 0.006/(3·1.33) = 0.0015 mm — or, better, remove the bias by recalibrating the scale.`,
  },
];
