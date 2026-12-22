import type { Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm05-f1', front: 'Sensor size', back: String.raw`$s = N_{px} \times p$; diagonal $\sqrt{s_H^2 + s_V^2}$.` },
  { id: 'm05-f2', front: 'Magnification from FOV', back: String.raw`$m = s/\text{FOV}$ — use the axis giving the smaller m so the whole field fits.` },
  { id: 'm05-f3', front: 'Focal length estimate', back: String.raw`$f = u\,s/(\text{FOV} + s) \approx \text{WD}\cdot s/(\text{FOV}+s)$.` },
  { id: 'm05-f4', front: 'Object and image distance from m', back: String.raw`$u = f(1 + 1/m)$, $v = f(1 + m)$.` },
  { id: 'm05-f5', front: 'Object pixel size', back: String.raw`$p_{obj} = p/m = \text{FOV}/N_{px}$; reciprocal = px/mm.` },
  { id: 'm05-f6', front: 'Rule of ten', back: 'Measuring resolution ≈ 1/10 of the tolerance band (±5 µm → 1 µm).' },
  { id: 'm05-f7', front: 'Realistic sub-pixel performance', back: '≈ 1/5–1/10 px under good conditions (SNR, contrast, mono, calibrated). Systematic errors do not average out.' },
  { id: 'm05-f8', front: 'Edge-location noise', back: String.raw`$\sigma_x \approx \sigma_I / \lvert dI/dx \rvert$ — noise over edge slope.` },
  { id: 'm05-f9', front: 'GUM combined uncertainty', back: String.raw`$u_c = \sqrt{\sum u_i^2}$ (uncorrelated); $U = k u_c$, k = 2 ≈ 95 %.` },
  { id: 'm05-f10', front: 'Rectangular distribution', back: String.raw`Bound ±a with no other information: $u = a/\sqrt{3}$.` },
  { id: 'm05-f11', front: 'TUR', back: 'Test-uncertainty ratio = tolerance half-width / U. Target ≥ 4 (10 preferred).' },
  { id: 'm05-f12', front: 'Perspective error (entocentric)', back: String.raw`$\Delta x \approx x\,\Delta z / u_{EP}$; 17 µm for x = 7.5 mm, Δz = 0.1 mm, u = 44 mm.` },
  { id: 'm05-f13', front: 'Thermal expansion', back: String.raw`$\Delta L = \alpha L \Delta T$; steel α ≈ 11.5 ppm/K.` },
  { id: 'm05-f14', front: 'Case study result', back: 'VCXU.2-57C + 12 mm: m = 0.374, u = 44 mm, 7.32 µm/px, needs extension tubes; ±5 µm not verifiable (TUR < 1.4 even with telecentric mono).' },
];
