import type { Exercise } from '@/content/types';

export const exercises: Exercise[] = [
  {
    id: 'm04-e1',
    title: 'Is this lens compatible?',
    difficulty: 'foundation',
    prompt:
      'A colleague proposes a lens labelled "16 mm 1:1.4 CS 1/2-inch 3 MP" for a C-mount camera with a 2/3″ 5 MP sensor (2448 × 2048, 3.45 µm). Check each compatibility criterion and give a verdict.',
    hints: ['Check mount type, image circle vs sensor diagonal, and pixel-pitch class.'],
    solution: String.raw`* **Mount**: CS lens (FFD 12.526 mm) on a C camera (17.526 mm) sits 5 mm too far from the sensor; it can never focus. ✗
* **Image circle**: 1/2″ ≈ 8 mm diagonal; the sensor diagonal is $\sqrt{8.446^2 + 7.066^2} = 11.0$ mm. Corners would be dark. ✗
* **Resolution class**: "3 MP" on 1/2″ suggests the lens targets larger pixels (≈ 3.45–3.75 µm on a smaller format); without MTF data at 145 lp/mm it is unproven. ?

Verdict: **not compatible**. Use a C-mount lens rated for at least 2/3″ and 5 MP (3.45 µm).`,
  },
  {
    id: 'm04-e2',
    title: 'Choosing a focal length from a series',
    difficulty: 'intermediate',
    prompt:
      'A 2/3″ 5 MP camera (8.446 × 7.066 mm) must image a 200 × 160 mm field at about 400 mm object distance. Lenses are available in 8, 12, 16, 25 and 35 mm. (a) Which axis limits the magnification? (b) What focal length is needed? (c) Choose a lens and compute the actual FOV and object pixel size.',
    hints: ['Compute m for each axis; the smaller m fits both.', String.raw`$f = u\,m/(1+m)$.`],
    solution: String.raw`(a) $m_H = 8.446/200 = 0.04223$; $m_V = 7.066/160 = 0.04416$. The smaller value (horizontal) ensures both dimensions fit: $m = 0.04223$.

(b) $f = 400 \times 0.04223/1.04223 = 16.2$ mm.

(c) Choose **16 mm** (slightly shorter gives slightly larger FOV, which is safe). $m = 16/(400-16) = 0.04167$. FOV $= 8.446/0.04167 \times 7.066/0.04167 = 202.7 \times 169.6$ mm ✓. Object pixel $= 3.45/0.04167 = 82.8\,\mu\text{m}$. Check the lens MOD (< 400 mm) and image circle (≥ 11 mm).`,
  },
  {
    id: 'm04-e3',
    title: 'Megapixels versus distortion',
    difficulty: 'advanced',
    prompt:
      'For a 1/1.8″ camera with 2.74 µm pixels (half-diagonal 4.39 mm), you compare Lens A: "12 MP", distortion −1.2 %; Lens B: "5 MP", distortion −0.05 %, rated 140 lp/mm. The task measures hole positions across the field to ±20 µm with an object pixel of 30 µm. Which lens do you prefer and why?',
    solution: String.raw`Corner displacement: Lens A $0.012 \times 4.39 = 52.7\,\mu\text{m}$ = 19.2 px in the image = $19.2 \times 30 = 577\,\mu\text{m}$ in object space. Lens B $0.0005 \times 4.39 = 2.2\,\mu\text{m}$ = 0.8 px = 24 µm in object space.

Both must be calibrated (Lens B's 24 µm already exceeds ±20 µm). After calibration, residuals scale roughly with the size and complexity of the distortion: Lens A's strong distortion needs a higher-order model and a dense target, and small focus/temperature changes alter it by more µm. Lens B's residual will be much smaller and more stable.

The task needs position accuracy, not finest detail: object pixel 30 µm with ±20 µm tolerance relies on sub-pixel edge location of hole centres (fitting many edge points averages noise). Lens B's resolution is adequate (lens-limited at 2.74 µm, but hole-centre fitting is robust). **Prefer Lens B**, calibrate it, and verify with a certified grid target.`,
  },
];
