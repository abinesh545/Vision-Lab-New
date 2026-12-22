import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'isp-pipeline',
  title: 'Camera ISP pipeline',
  description:
    'Follow a RAW Bayer frame through black-level subtraction, defective-pixel correction, lens-shading correction, white balance, demosaicing, colour correction matrix, gamma, noise reduction and sharpening, toggling each stage and viewing every intermediate image.',
  category: 'sensor',
  relatedModules: ['m09', 'm10'],
  limitations: [
    'The scene, sensor crosstalk (inverse of the default CCM), vignetting (1 − k·r²) and noise (Gaussian read noise only, no shot noise or PRNU) are synthetic and deliberately simple.',
    'Lens-shading correction uses the exact model that generated the vignetting; real LSC uses per-channel calibrated gain tables.',
    'Defect correction is a simple same-colour min/max outlier test; white balance is grey-world or manual gains; noise reduction is a plain Gaussian (real ISPs use edge-aware, often temporal filters).',
    'Processing is floating point and in this fixed order; real ISPs are fixed-point hardware with vendor-specific order, tone mapping, and colour pipelines.',
    'PSNR vs the ideal render also includes exposure and remaining shading differences, so it is a relative indicator only.',
  ],
};
export default meta;
