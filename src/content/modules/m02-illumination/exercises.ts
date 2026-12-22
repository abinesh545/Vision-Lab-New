import type { Exercise } from '@/content/types';

export const exercises: Exercise[] = [
  {
    id: 'm02-e1',
    title: 'Designing a dark-field angle',
    difficulty: 'intermediate',
    prompt:
      'A camera looks perpendicularly down at a polished steel disc. The lens entrance pupil is 8 mm in diameter and 120 mm from the disc. Parts may be tilted by up to ±2°. (a) What is the half-angle of the lens acceptance cone? (b) What is the minimum incidence angle (from the normal) of a low-angle ring light such that the specular reflection of a tilted flat disc never enters the lens? (c) Express this as elevation above the surface and suggest a practical value.',
    hints: ['A part tilt γ rotates the reflected ray by 2γ.', 'Elevation = 90° − incidence angle.'],
    solution: String.raw`(a) $\alpha = \arctan(4/120) = 1.91°$.

(b) For an untilted disc the reflection enters the lens if $\theta_i \le \alpha$. A tilt of $\gamma = 2°$ rotates the reflected ray by $2\gamma = 4°$, so the worst case requires $\theta_i > \alpha + 2\gamma = 1.91° + 4° = 5.91°$. Strictly, any incidence angle above about 6° gives dark field on a flat mirror.

(c) Elevation $< 90° - 5.91° = 84.1°$. That bound is only valid for a perfect mirror; real polished steel has a specular lobe several degrees wide, and a ring light has finite size. A practical dark-field ring uses **10–30° elevation** (60–80° incidence), leaving a large margin while still grazing enough to make shallow scratches scatter strongly.`,
  },
  {
    id: 'm02-e2',
    title: 'Strobe design for a bottle line',
    difficulty: 'advanced',
    prompt:
      'Bottles move at 1.2 m/s. The camera images a 120 mm wide FOV onto 2448 pixels. The current set-up uses continuous light, 2 ms exposure at f/8, and gives the correct image brightness on stationary bottles. (a) What pulse width keeps motion blur ≤ 1 px? (b) By what factor does the light dose drop? (c) Propose a combination of overdrive and aperture change to restore brightness, and comment on its side effects. (d) At 10 bottles/s, what is the duty cycle?',
    hints: ['Object pixel = FOV / pixels.', 'Light through the lens scales with 1/N².'],
    solution: String.raw`(a) Object pixel $p = 120\,\text{mm}/2448 = 0.04902$ mm. $t = 1 \times 0.04902\,\text{mm} / 1200\,\text{mm/s} = 4.085\times10^{-5}$ s ≈ **40 µs**.

(b) $2000\,\mu s / 40\,\mu s = 50\times$ less exposure dose.

(c) Example: overdrive the light 5× (check the datasheet allows 40 µs pulses at that current) → remaining factor 10. Open the aperture from f/8 to f/2.8: $(8/2.8)^2 = 8.16\times$ → remaining factor $10/8.16 = 1.23$, covered by 1.25× analogue gain (≈ +1.9 dB). Side effects: depth of field shrinks roughly in proportion to N (≈ 2.9× less), lens aberrations at f/2.8 may lower edge MTF, and gain slightly amplifies read noise. An alternative is a stronger light or moving it closer (irradiance from a small source ∝ 1/d²).

(d) $D = 40\times10^{-6}\,\text{s} \times 10\,\text{s}^{-1} = 4\times10^{-4} = 0.04\ \%$, far below typical overdrive duty limits.`,
  },
  {
    id: 'm02-e3',
    title: 'Choose the lighting',
    difficulty: 'foundation',
    prompt:
      'For each task choose a lighting technique and justify it in one sentence: (1) presence of a clear silicone gasket inside a black housing; (2) reading a laser-etched DataMatrix on a flat polished stainless steel plate; (3) checking print on a glossy, curved shampoo bottle; (4) measuring the diameter of a drilled hole through a 2 mm sheet; (5) detecting a glue bead containing an optical brightener.',
    solution:
      '(1) **Blue or UV low-angle dark field** (or UV fluorescence if the silicone fluoresces): the clear gasket edges scatter light while the black housing absorbs. (2) **Coaxial**: the flat polished plate returns light straight into the lens while the etched, roughened cells scatter it away and appear dark. (3) **Dome / cloudy-day** (optionally cross-polarised): uniform light from all directions removes glints on the curved glossy surface. (4) **Collimated backlight** (telecentric lens if accuracy matters): the hole is a bright disc on a black sheet, with no grazing reflections from the bore wall. (5) **UV-A (365 nm) light with a longpass filter** blocking the UV: only the fluorescent glue appears bright.',
  },
];
