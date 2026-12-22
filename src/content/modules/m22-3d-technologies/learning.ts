import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm22-f1', front: 'Triangulation depth error', back: String.raw`$\delta Z \approx Z^2\,\delta d/(f B)$ — grows with Z².` },
  { id: 'm22-f2', front: 'Direct ToF distance', back: String.raw`$d = c t / 2$; 1 ns ↔ 0.15 m.` },
  { id: 'm22-f3', front: 'Indirect ToF distance and ambiguity', back: String.raw`$d = c\varphi/(4\pi f)$; unambiguous range $c/(2f)$ (100 MHz → 1.5 m).` },
  { id: 'm22-f4', front: 'Multipath', back: 'Light arrives via indirect bounces and mixes delays; biases ToF depth, especially in concave corners.' },
  { id: 'm22-f5', front: 'Flying pixels', back: 'Edge pixels mixing foreground and background, placed between the surfaces; remove with discontinuity/confidence filters.' },
  { id: 'm22-f6', front: 'Gray code', back: 'Binary pattern code where adjacent stripes differ by one bit; n patterns label 2ⁿ stripes; robust at stripe edges.' },
  { id: 'm22-f7', front: 'N-step phase shift', back: String.raw`$\varphi = \operatorname{atan2}(\sum I_n\sin\delta_n, \sum I_n\cos\delta_n)$, $\delta_n = 2\pi n/N$.` },
  { id: 'm22-f8', front: 'Fringe modulation B', back: 'Amplitude of the sinusoid per pixel; a quality map for masking shadows, dark and saturated pixels.' },
  { id: 'm22-f9', front: 'Active stereo', back: 'Stereo pair + uncalibrated IR dot projector adding texture; single-shot; projector weak in sunlight.' },
  { id: 'm22-f10', front: 'Confocal chromatic principle', back: 'Axial chromatic aberration maps wavelength to focus distance; spectrometer peak behind a pinhole gives the distance.' },
  { id: 'm22-f11', front: 'Measuring light curtain resolution', back: 'Height ≈ one beam pitch; travel direction ≈ v × scan time (scan time = beams × time per beam).' },
  { id: 'm22-f12', front: 'LiDAR variants', back: 'Rotating mechanical, 2D scanner, MEMS mirror, flash (SPAD array), OPA/FMCW.' },
  { id: 'm22-f13', front: 'Dual-frequency iToF unwrapping', back: 'Combined unambiguous range = c / (2·gcd(f₁, f₂)); e.g. 80 & 100 MHz → 7.5 m.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm22-e1',
    title: 'Stereo or ToF for a 2 m working distance?',
    difficulty: 'intermediate',
    prompt:
      'A stereo camera has f = 640 px, B = 50 mm and matching precision 0.1 px. A ToF camera has a distance-independent noise of ±8 mm (1σ, ESTIMATE). At which distance are they equal? Which is better at 0.5 m and at 2 m?',
    hints: [String.raw`Set $Z^2 \cdot 0.1/(640\cdot 50) = 8$ mm and solve for Z.`],
    solution: String.raw`Stereo: $\delta Z = Z^2 \times 0.1/32\,000 = Z^2/320\,000$ (Z in mm).

Equal when $Z^2 = 8 \times 320\,000 = 2\,560\,000 \Rightarrow Z = 1600$ mm.

At 0.5 m: stereo $= 250\,000/320\,000 = 0.78$ mm → stereo better (if the surface has texture or a projector).

At 2 m: stereo $= 4\,000\,000/320\,000 = 12.5$ mm → ToF (8 mm) better.`,
  },
  {
    id: 'm22-e2',
    title: 'Phase-shift decoding',
    difficulty: 'intermediate',
    prompt:
      'Four phase-shifted images (δ = 0°, 90°, 180°, 270°) give I = 150, 180, 110, 80 at a pixel. Compute φ, B and A. The Gray code says the fringe order is k = 12 and the fringe period is 16 projector pixels. Which projector column illuminated this pixel?',
    hints: ['Absolute phase Φ = φ + 2πk.', String.raw`Column $u_p = \Phi P / (2\pi)$.`],
    solution: String.raw`Σ I sin δ = 180 − 80 = 100; Σ I cos δ = 150 − 110 = 40.

φ = atan2(100, 40) = 1.190 rad (68.2°). B = 0.5·√(100² + 40²) = 53.9. A = 520/4 = 130.

Φ = 1.190 + 2π·12 = 1.190 + 75.398 = 76.588 rad.

$u_p = 76.588 \times 16/(2\pi) = 76.588 \times 2.5465 = 195.0$ projector columns (12 × 16 = 192 plus 68.2/360 × 16 = 3.03).`,
  },
  {
    id: 'm22-e3',
    title: 'iToF unwrapping',
    difficulty: 'advanced',
    prompt:
      'An iToF camera uses 100 MHz. (a) What is its unambiguous range? (b) A target at 2.3 m — what depth is reported without unwrapping? (c) With a second frequency of 80 MHz, what is the combined unambiguous range? (d) How large is 1° of phase noise in mm at 100 MHz?',
    hints: [String.raw`$d_{max} = c/(2f)$`, 'gcd(80, 100) MHz = 20 MHz.'],
    solution: String.raw`(a) $3\times10^8/(2\times10^8) = 1.5$ m.

(b) $2.3 - 1.5 = 0.8$ m.

(c) $c/(2\times 20\text{ MHz}) = 3\times10^8/(4\times10^7) = 7.5$ m.

(d) $c/(4\pi f) = 0.2387$ m/rad; 1° = 0.017453 rad → 4.17 mm.`,
  },
];
