import type { Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm02-f1', front: 'Bright field', back: 'Light placed so the specular reflection of the flat surface enters the lens. Background bright, absorbing/scattering defects dark.' },
  { id: 'm02-f2', front: 'Dark field', back: 'Low-angle light whose specular reflection misses the lens. Background dark; scratches, edges and particles scatter light in and appear bright.' },
  { id: 'm02-f3', front: 'Coaxial illumination', back: 'Light sent along the optical axis by a beam splitter. Flat mirror areas bright, tilted features dark. ≤ 25 % throughput with 50/50 splitter.' },
  { id: 'm02-f4', front: 'Dome (cloudy-day) light', back: 'Diffuse hemisphere of light: eliminates glints on curved shiny parts. Cloudy-day adds coaxial light to fill the camera hole.' },
  { id: 'm02-f5', front: 'Backlight', back: 'Light from behind the part into the lens: silhouettes. Collimated backlight + telecentric lens for precision gauging.' },
  { id: 'm02-f6', front: 'Cross-polarisation', back: 'Polariser on light, analyser at 90° on lens: removes polarisation-preserving specular glare; keeps ≈ 25 % of the diffuse signal.' },
  { id: 'm02-f7', front: 'Brewster angle', back: String.raw`$\theta_B = \arctan(n_2/n_1)$; 56.3° for glass, 53.1° for water. Reflected light is purely s-polarised.` },
  { id: 'm02-f8', front: 'ND filter transmission', back: String.raw`$T = 10^{-\text{OD}}$. OD 0.3 ≈ 50 %, OD 1 = 10 %, OD 2 = 1 %. ODs add when stacked.` },
  { id: 'm02-f9', front: 'Colour complement rule', back: 'Light of the object’s colour makes it bright; light of the complementary colour makes it dark (with a mono camera).' },
  { id: 'm02-f10', front: 'Motion-blur pulse limit', back: String.raw`$t_{max} = b\,p_{obj}/v$ (allowed blur in px × object pixel size ÷ speed).` },
  { id: 'm02-f11', front: 'Duty cycle', back: 'Pulse width × repetition rate. Low duty cycle allows overdrive above continuous current within the light’s pulse rating.' },
  { id: 'm02-f12', front: 'Interference filter angle shift', back: 'Passband moves to shorter wavelengths as incidence angle increases; matters with wide-angle lenses and narrow filters.' },
  { id: 'm02-f13', front: 'Why blue for precision edges?', back: 'Less diffraction blur (Airy ∝ λ), less volume scattering in translucent materials, shows fine surface texture.' },
  { id: 'm02-f14', front: 'UV fluorescence inspection', back: 'UV-A excitation + longpass filter that blocks UV: only fluorescing material (glue, grease, brighteners) appears.' },
];
