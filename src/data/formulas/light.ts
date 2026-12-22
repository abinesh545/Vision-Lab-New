import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'Physics of light';

export const LIGHT_FORMULAS: FormulaDef[] = [
  {
    id: 'photon-energy',
    category: C,
    name: 'Photon energy',
    latex: String.raw`E = h\nu = \frac{hc}{\lambda}`,
    variables: [v('E', 'Photon energy', 'J'), v('h', 'Planck constant 6.62607015 × 10⁻³⁴', 'J·s'), v('c', 'Speed of light 2.99792458 × 10⁸', 'm/s'), v('λ', 'Wavelength (in vacuum)', 'm', String.raw`\lambda`)],
    assumptions: ['Single photon in vacuum; h and c are exact SI constants.'],
    workedExample: String.raw`Green LED, $\lambda = 550$ nm:

$$E = \frac{6.626\times10^{-34} \times 2.998\times10^{8}}{550\times10^{-9}} = 3.61\times10^{-19}\ \text{J} = 2.25\ \text{eV}$$`,
    useCase: 'Explains why silicon responds weakly in the NIR (photon energy approaches the 1.12 eV band gap) and why UV photons can damage optics.',
    commonMistakes: ['Using nm without converting to metres.', 'Confusing photon energy with optical power — power is energy per second summed over all photons.'],
    moduleId: 'm01',
  },
  {
    id: 'wavelength-frequency',
    category: C,
    name: 'Wavelength–frequency relation',
    latex: String.raw`c = \lambda \nu`,
    variables: [v('c', 'Speed of light in vacuum', 'm/s'), v('λ', 'Wavelength', 'm', String.raw`\lambda`), v('ν', 'Frequency', 'Hz', String.raw`\nu`)],
    assumptions: ['In a medium of index n the speed is c/n and the wavelength shortens; frequency is unchanged.'],
    workedExample: String.raw`NIR illumination at $\lambda = 850$ nm:

$$\nu = \frac{2.998\times10^{8}}{850\times10^{-9}} = 3.53\times10^{14}\ \text{Hz} = 353\ \text{THz}$$`,
    useCase: 'Converting between spectral units when comparing LED, laser and filter datasheets.',
    commonMistakes: ['Assuming the frequency changes when light enters glass — it is the wavelength that changes.'],
    moduleId: 'm01',
  },
  {
    id: 'photon-count',
    category: C,
    name: 'Photon count from optical energy',
    latex: String.raw`N_p = \frac{P\,t}{E_{ph}} = \frac{P\,t\,\lambda}{h c}`,
    variables: [v('N_p', 'Number of photons', '–', 'N_p'), v('P', 'Optical power reaching the pixel', 'W'), v('t', 'Exposure time', 's'), v('λ', 'Wavelength', 'm', String.raw`\lambda`)],
    assumptions: ['Monochromatic light; for broadband sources integrate over the spectrum.'],
    workedExample: String.raw`$P = 1$ nW on a pixel for $t = 1$ ms at 550 nm:

$$N_p = \frac{10^{-9} \times 10^{-3}}{3.61\times10^{-19}} = 2.77\times10^{6}\ \text{photons}$$

With 65 % QE this is $1.8\times10^{6}$ e⁻ — far above a typical 10 ke⁻ full well, so the pixel saturates.`,
    useCase: 'Estimating whether the illumination and exposure fill the pixel full well or leave the image shot-noise limited.',
    commonMistakes: ['Forgetting that the sensor counts electrons (photons × QE), not photons.'],
    moduleId: 'm01',
  },
  {
    id: 'inverse-square-law',
    category: C,
    name: 'Inverse-square law',
    latex: String.raw`E_2 = E_1 \left(\frac{d_1}{d_2}\right)^{2}`,
    variables: [v('E', 'Irradiance / illuminance', 'W/m² or lx'), v('d', 'Distance from the source', 'm')],
    assumptions: ['Point source (distance ≫ source size), no optics, no absorption.'],
    workedExample: String.raw`A spot light gives 1000 lx at 0.5 m. At 1 m:

$$E_2 = 1000 \times \left(\frac{0.5}{1}\right)^2 = 250\ \text{lx}$$`,
    useCase: 'Predicting the brightness loss when a light is moved further from the part.',
    commonMistakes: ['Applying it to collimated, line or large-area lights, which fall off much more slowly at short distances.'],
    moduleId: 'm02',
  },
  {
    id: 'snells-law',
    category: C,
    name: "Snell's law of refraction",
    latex: String.raw`n_1 \sin\theta_1 = n_2 \sin\theta_2`,
    variables: [v('n', 'Refractive index', '–'), v('θ', 'Angle to the surface normal', '°', String.raw`\theta`)],
    assumptions: ['Isotropic media, smooth interface.'],
    workedExample: String.raw`Ray from air ($n_1=1$) into glass ($n_2=1.5$) at $30^\circ$:

$$\sin\theta_2 = \frac{1 \times 0.5}{1.5} = 0.333 \Rightarrow \theta_2 = 19.5^\circ$$`,
    useCase: 'Understanding refraction through protective windows, lens elements and the cause of total internal reflection.',
    commonMistakes: ['Measuring angles from the surface instead of the normal.'],
    moduleId: 'm01',
  },
];
