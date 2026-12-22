import type { Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm04-f1', front: '1:1.8 on a lens', back: 'Maximum aperture f/1.8: D = f/1.8 (6.67 mm for 12 mm).' },
  { id: 'm04-f2', front: 'C-mount', back: '1″-32 UN thread, flange focal distance 17.526 mm.' },
  { id: 'm04-f3', front: 'CS-mount', back: 'Same thread as C, FFD 12.526 mm. C lens on CS camera: add 5 mm spacer. CS lens on C camera: will not focus.' },
  { id: 'm04-f4', front: 'Sensor "inch" format', back: 'From vidicon tube diameter. Diagonal ≈ inch × 16 mm: 2/3″ ≈ 11 mm, 1″ ≈ 16 mm.' },
  { id: 'm04-f5', front: 'Image circle rule', back: 'Sensor diagonal must be ≤ lens image circle, otherwise corners vignette and blur.' },
  { id: 'm04-f6', front: 'What "5 MP lens" means', back: 'A marketing resolution class: designed for ~3.45 µm pixels on 2/3″ (≈ 145 lp/mm). Not a standardised MTF guarantee.' },
  { id: 'm04-f7', front: 'Pixel pitch matched to a lens resolving ν lp/mm', back: String.raw`$p = 1/(2\nu)$; 140 lp/mm ↔ 3.57 µm.` },
  { id: 'm04-f8', front: 'Baumer VCXU.2-57C sensor', back: 'Sony IMX548, 1/1.8″, 2464 × 2048, 2.74 µm, global shutter, USB3, up to 75 fps (verify current datasheet).' },
  { id: 'm04-f9', front: 'OPT-C1218-5M published data', back: '12 mm, F1.8–F16, 2/3″, up to 140 lp/mm, distortion < 0.55 %, WD 150 mm – ∞ (distributor), M30.5 × 0.5 filter.' },
  { id: 'm04-f10', front: 'Angle of view', back: String.raw`$\text{AOV} = 2\arctan(s/2f)$.` },
  { id: 'm04-f11', front: 'MOD', back: 'Minimum object distance: closest focus with built-in focus travel. Closer needs extension tubes or another lens.' },
  { id: 'm04-f12', front: 'Working distance vs u', back: 'WD is from the lens front; u (thin lens) is from the front principal plane. Approximate u ≈ WD only when WD ≫ lens length.' },
  { id: 'm04-f13', front: 'Filter in front of sensor', back: String.raw`Shifts focus by $\approx t(1 - 1/n)$, ≈ 0.33 mm per mm of n = 1.5 glass.` },
];
