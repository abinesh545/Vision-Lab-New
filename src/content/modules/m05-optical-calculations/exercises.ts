import type { Exercise } from '@/content/types';

export const exercises: Exercise[] = [
  {
    id: 'm05-e1',
    title: 'Complete optical layout for a 40 × 30 mm field',
    difficulty: 'intermediate',
    prompt:
      'A 2/3″ 5 MP camera (2448 × 2048, 3.45 µm, 8.446 × 7.066 mm) must image a 40 × 30 mm field at about 200 mm. (a) Which axis limits m? (b) Compute the required focal length. (c) A 35 mm lens is available: at what minimum object distance does it cover the full field? (d) What is the object pixel size there?',
    hints: ['Take the smaller of the two magnifications.', String.raw`$u = f(1 + 1/m)$.`],
    solution: String.raw`(a) $m_H = 8.446/40 = 0.2112$, $m_V = 7.066/30 = 0.2355$ → horizontal limits, $m = 0.2112$.

(b) $f = 200 \times 0.2112/1.2112 = 34.87$ mm.

(c) With exactly 35 mm at u = 200 mm: $m = 35/165 = 0.2121$ → FOV$_H$ = 39.8 mm < 40 mm ✗. Required $u = 35 \times (1 + 1/0.2112) = 35 \times 5.736 = 200.8$ mm. Mount at ≥ 201 mm (better ≈ 205 mm for margin: $m = 35/170 = 0.2059$, FOV 41.0 × 34.3 mm).

(d) At u = 205 mm: $p_{obj} = 3.45/0.2059 = 16.8\,\mu\text{m/px}$.`,
  },
  {
    id: 'm05-e2',
    title: 'Build an uncertainty budget',
    difficulty: 'intermediate',
    prompt:
      'A gauging system has an object pixel of 10 µm. Contributors: edge repeatability 0.15 px (σ); calibration residual 1.2 µm (σ); calibration target certificate ±1.5 µm (k = 2); temperature effect bounded by ±1.0 µm (rectangular); fixture repeatability 2.0 µm (σ). Compute u_c, U (k = 2) and the TUR for a ±25 µm tolerance. Which contributor should you improve first?',
    hints: ['Convert each term to a standard uncertainty first.'],
    solution: String.raw`Standard uncertainties: edge $0.15 \times 10 = 1.50$ µm; calibration 1.20 µm; target $1.5/2 = 0.75$ µm; thermal $1.0/\sqrt3 = 0.577$ µm; fixture 2.00 µm.

$u_c = \sqrt{2.25 + 1.44 + 0.5625 + 0.333 + 4.00} = \sqrt{8.586} = 2.93$ µm; $U = 5.86$ µm.

TUR $= 25/5.86 = 4.3$ ✓ (≥ 4). The **fixture** term (4.00 of 8.59 in variance, 47 %) dominates; improving it gives the largest gain. Halving it to 1.0 µm would give $u_c = 2.39$ µm, $U = 4.78$ µm, TUR 5.2.`,
  },
  {
    id: 'm05-e3',
    title: 'Case-study alternative: 25 mm lens at 100 mm',
    difficulty: 'advanced',
    prompt:
      'For the 15 × 15 mm case study (VCXU.2-57C, 2.74 µm, 6.751 × 5.612 mm), evaluate a 25 mm lens at u = 100 mm: (a) v, extension and m; (b) FOV and µm/px; (c) working F-number, Airy diameter (550 nm) and DOF at f/4 with c = 2 px; (d) the perspective error for 0.05 mm height change at 7.5 mm off-axis (assume entrance pupil ≈ 100 mm away). Is this a measurement solution for ±5 µm?',
    solution: String.raw`(a) $1/v = 1/25 - 1/100 = 0.04 - 0.01 = 0.03\ \text{mm}^{-1}$ → $v = 33.33$ mm, $m = 33.33/100 = 0.333$. Extension beyond infinity focus: $v - f = 8.33$ mm.

(b) FOV $= 6.751/0.3333 \times 5.612/0.3333 = 20.25 \times 16.84$ mm ✓ covers 15 × 15. $p_{obj} = 2.74/0.3333 = 8.22\,\mu\text{m/px}$.

(c) $N_w = 4 \times 1.333 = 5.33$; Airy $= 2.44 \times 0.55 \times 5.33 = 7.16\,\mu\text{m} = 2.6$ px. DOF $= 2 \times 4 \times 0.00548 \times 1.333/0.3333^2 = 0.0585/0.1111 = 0.53$ mm.

(d) $\Delta x = 7.5 \times 0.05/100 = 0.00375$ mm $= 3.75\,\mu\text{m}$ — almost the entire tolerance from 50 µm of height change.

Verdict: optically workable as an imaging layout, but with 8.2 µm/px, Bayer sampling and a 3.75 µm perspective term it cannot verify ±5 µm. A telecentric lens and mono camera remain necessary, and even then (Budget A in the chapter) TUR ≈ 1.4.`,
  },
];
