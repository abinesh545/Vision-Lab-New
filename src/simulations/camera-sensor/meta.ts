import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'camera-sensor',
  title: 'Camera Sensor Signal Chain',
  description:
    'Follow light through a pixel: photons → photo-electrons → charge in the well → voltage → ADC → digital number, with shot, dark and read noise, saturation and a histogram of 2000 simulated pixels.',
  category: 'sensor',
  relatedModules: ['m06', 'm07'],
  limitations: [
    'Linear EMVA-1288-style model of one pixel type; no non-linearity near full well, no gain/offset non-uniformity (PRNU/DSNU), no fixed-pattern noise, no column/row noise.',
    'Monochromatic light at a single quantum efficiency; no spectral response, microlenses, fill factor or angular response.',
    'Dark current is constant (no temperature doubling every ~6–8 °C) and black-level offset is zero.',
    'Ideal ADC (floor quantisation, LSB = Vref/2^N); no DNL/INL, no dithering, no digital gain or black-level clamp.',
    'Large-mean Poisson samples use a Gaussian approximation (λ ≥ 30), which is statistically indistinguishable at histogram resolution.',
  ],
};

export default meta;
