import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'Sensor';
const EMVA = [{ title: 'EMVA 1288 Release 4.0', url: 'https://www.emva.org/standards-technology/emva-1288/', source: 'EMVA' }];

export const SENSOR_FORMULAS: FormulaDef[] = [
  {
    id: 'quantum-efficiency',
    category: C,
    name: 'Photo-electrons from photons',
    latex: String.raw`\mu_e = \eta(\lambda)\,\mu_p`,
    variables: [v('μe', 'Mean photo-electrons', 'e⁻', String.raw`\mu_e`), v('η', 'Quantum efficiency at λ', '–', String.raw`\eta`), v('μp', 'Mean photons on the pixel', 'photons', String.raw`\mu_p`)],
    assumptions: ['Linear sensor below saturation.'],
    workedExample: String.raw`QE 65 % at 550 nm, 10 000 photons per pixel: $\mu_e = 0.65 \times 10\,000 = 6\,500$ e⁻.`,
    useCase: 'Converting an illumination budget into signal level.',
    commonMistakes: ['Using peak QE for a light source far from the peak wavelength.'],
    moduleId: 'm06',
    references: EMVA,
  },
  {
    id: 'shot-noise-snr',
    category: C,
    name: 'Signal-to-noise ratio (shot + read noise)',
    latex: String.raw`\mathrm{SNR} = \frac{\mu_e}{\sqrt{\mu_e + \sigma_d^{2}}}`,
    variables: [v('μe', 'Signal', 'e⁻', String.raw`\mu_e`), v('σd', 'Dark (read) noise', 'e⁻', String.raw`\sigma_d`)],
    assumptions: ['Poisson photon shot noise; quantisation and fixed-pattern noise neglected (full EMVA 1288 model adds σq²/K²).'],
    workedExample: String.raw`$\mu_e = 6500$ e⁻, $\sigma_d = 2.5$ e⁻:

$$\mathrm{SNR} = \frac{6500}{\sqrt{6500 + 6.25}} = 80.6 = 38.1\ \text{dB}$$

Shot noise dominates: the ideal limit is $\sqrt{6500} = 80.6$.`,
    useCase: 'Deciding whether more light or a better sensor improves image quality.',
    commonMistakes: ['Expecting low read noise to help in bright scenes, where shot noise dominates.'],
    moduleId: 'm06',
    references: EMVA,
  },
  {
    id: 'dynamic-range',
    category: C,
    name: 'Sensor dynamic range',
    latex: String.raw`\mathrm{DR} = 20\log_{10}\frac{\mu_{e,sat}}{\sigma_d}\ \text{dB}`,
    variables: [v('μe,sat', 'Saturation capacity (full well)', 'e⁻', String.raw`\mu_{e,sat}`), v('σd', 'Temporal dark noise', 'e⁻', String.raw`\sigma_d`)],
    assumptions: ['EMVA 1288 definition (saturation / dark noise).'],
    workedExample: String.raw`Full well 10 500 e⁻, read noise 2.4 e⁻:

$$\mathrm{DR} = 20\log_{10}\frac{10\,500}{2.4} = 20\log_{10}4375 = 72.8\ \text{dB} \approx 12.1\ \text{bit}$$`,
    useCase: 'Matching sensor capability to ADC bit depth and to high-contrast scenes.',
    commonMistakes: ['Equating ADC bit depth with dynamic range — a 12-bit ADC does not make a 72 dB sensor.'],
    moduleId: 'm06',
    references: EMVA,
  },
  {
    id: 'sensor-size-from-pixels',
    category: C,
    name: 'Sensor active area',
    latex: String.raw`s_W = N_W\,p, \quad s_H = N_H\,p, \quad s_D = \sqrt{s_W^2 + s_H^2}`,
    variables: [v('s', 'Sensor dimension', 'mm'), v('N', 'Pixel count along the axis', 'px'), v('p', 'Pixel pitch', 'µm')],
    assumptions: ['Square pixels, active pixels only.'],
    workedExample: String.raw`2448 × 2048 at 3.45 µm: $s_W = 8.446$ mm, $s_H = 7.066$ mm, diagonal $11.01$ mm — a "2/3-inch" format.`,
    useCase: 'Lens image-circle and FOV calculations.',
    commonMistakes: ['Taking the "inch" format literally (2/3" ≠ 16.9 mm diagonal).'],
    calcId: 'field-of-view',
    moduleId: 'm06',
  },
  {
    id: 'sensor-nyquist',
    category: C,
    name: 'Sensor Nyquist frequency',
    latex: String.raw`f_N = \frac{1}{2p}`,
    variables: [v('f_N', 'Nyquist frequency on the sensor', 'lp/mm', 'f_N'), v('p', 'Pixel pitch', 'mm')],
    assumptions: ['Monochrome sensor; Bayer sensors resolve less per colour channel.'],
    workedExample: String.raw`$p = 3.45$ µm: $f_N = \dfrac{1}{2 \times 0.00345} = 145$ lp/mm. The lens MTF should still be useful (e.g. > 20–30 %) there.`,
    useCase: 'Matching lens resolution (MTF) to pixel size.',
    commonMistakes: ['Pairing a 5 µm-class lens with 2 µm pixels.'],
    moduleId: 'm04',
  },
];
