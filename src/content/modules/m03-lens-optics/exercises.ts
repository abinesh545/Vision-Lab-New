import type { Exercise } from '@/content/types';

export const exercises: Exercise[] = [
  {
    id: 'm03-e1',
    title: 'Close-up imaging with an extension tube',
    difficulty: 'intermediate',
    prompt:
      'You need magnification m = 0.5 with a 25 mm lens whose helicoid allows 2 mm of focus travel. (a) Compute u, v and the required extension beyond the infinity-focus position. (b) What extension tube length is needed? (c) At f/4, what is the working F-number and the Airy disk diameter at 550 nm?',
    hints: ['v = f(1 + m), u = f(1 + 1/m).', 'Extension beyond infinity focus = v − f.'],
    solution: String.raw`(a) $v = 25(1 + 0.5) = 37.5$ mm; $u = 25(1 + 1/0.5) = 75$ mm. Extension $= v - f = 12.5$ mm.

(b) The helicoid supplies up to 2 mm, so a tube of at least $12.5 - 2 = 10.5$ mm is needed (e.g. 10 mm + 1 mm tubes, then fine-focus with the helicoid). Infinity focus is then impossible.

(c) $N_w = 4 \times 1.5 = 6$. $d_{Airy} = 2.44 \times 0.55\,\mu\text{m} \times 6 = 8.05\,\mu\text{m}$ — about 2.3 pixels of 3.45 µm. Also check that the lens is corrected for close range: many standard lenses lose MTF and gain field curvature at m = 0.5, so a macro lens may be better.`,
  },
  {
    id: 'm03-e2',
    title: 'Trading depth of field against diffraction',
    difficulty: 'advanced',
    prompt:
      'A camera with 3.45 µm pixels images at m = 0.2. The part height varies by 2 mm, and you accept a blur circle c = 2 px. (a) What F-number gives DOF ≥ 2 mm? (b) Compute the working F-number, the Airy diameter at 550 nm and the diffraction-limited MTF at Nyquist. (c) Is this acceptable, and what alternatives exist?',
    hints: [String.raw`Rearrange DOF ≈ $2Nc(1+m)/m^2$ for N.`, String.raw`MTF $= \frac{2}{\pi}(\varphi - \cos\varphi \sin\varphi)$, $\varphi = \arccos(\nu/\nu_c)$.`],
    solution: String.raw`(a) $c = 6.9\,\mu\text{m} = 0.0069$ mm. $N = \text{DOF}\,m^2 / (2c(1+m)) = 2 \times 0.04 / (2 \times 0.0069 \times 1.2) = 0.08/0.01656 = 4.83$ → choose **f/5.6** (next full stop).

(b) $N_w = 5.6 \times 1.2 = 6.72$. Airy $= 2.44 \times 0.55 \times 6.72 = 9.02\,\mu\text{m} = 2.6$ px. Cut-off $\nu_c = 1/(0.00055 \times 6.72) = 270.6$ lp/mm. Nyquist 144.9 lp/mm → $\nu/\nu_c = 0.536$, $\varphi = 1.005$ rad, MTF $= 0.6366 \times (1.005 - 0.536 \times 0.844) = 0.35$.

(c) MTF 0.35 at Nyquist from diffraction alone (real lens lower) is usable for edge detection but sub-pixel precision will suffer at the DOF limits where defocus adds blur. Alternatives: blue light (450 nm shrinks Airy by 18 %), larger pixels with c scaled accordingly, a lower magnification with a higher-resolution sensor, a telecentric lens (constant scale, though DOF physics is the same), or a mechanical fixture that reduces the height variation.`,
  },
  {
    id: 'm03-e3',
    title: 'Distortion and perspective in a measurement',
    difficulty: 'intermediate',
    prompt:
      'A 2448 × 2048 sensor (3.45 µm) uses a lens with −0.4 % distortion at the image corner. (a) How many pixels is a corner point displaced? (b) The entrance pupil is 300 mm from the object; a feature 50 mm off-axis changes height by 0.5 mm. What is the apparent lateral shift? (c) What would a telecentric lens with 0.08° slope give?',
    solution: String.raw`(a) Half-diagonal $= \tfrac12\sqrt{(2448 \times 3.45)^2 + (2048 \times 3.45)^2}\,\mu\text{m} = 5506\,\mu\text{m}$. Displacement $= 0.004 \times 5506 = 22.0\,\mu\text{m} = 6.4$ px inward (barrel). Calibrate it out with a Brown–Conrady model.

(b) $\Delta x = 50 \times 0.5/300 = 0.0833$ mm = **83 µm** — not removable by a 2D calibration, because it depends on the unknown height.

(c) $\Delta x = 0.5 \times \tan 0.08° = 0.5 \times 0.001396 = 0.00070$ mm = **0.7 µm**, about 120× smaller.`,
  },
];
