import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'bayer-demosaic',
  title: 'Bayer mosaic & demosaicing',
  description:
    'Sample a colour scene through an RGGB/BGGR/GBRG/GRBG colour filter array, inspect what each photosite really measured, and reconstruct full RGB with nearest-neighbour, bilinear and Malvar-He-Cutler demosaicing, including the wrong-pattern failure.',
  category: 'sensor',
  relatedModules: ['m08', 'm09'],
  limitations: [
    'The scene is treated as linear RGB sampled exactly at photosite centres: no optics blur, optical low-pass filter, pixel crosstalk or spectral overlap of real colour filters.',
    'No noise, black level or white balance is applied; values are scaled straight to the chosen bit depth. See the ISP pipeline simulation for those stages.',
    'Only three classic demosaicing algorithms are shown; camera and SDK implementations use proprietary edge-adaptive methods.',
    'Image borders are handled by mirroring (reflect-101), which preserves CFA colours; real pipelines may crop or treat borders differently.',
    'Images are displayed without gamma encoding, so they look darker than an sRGB rendering would.',
  ],
};
export default meta;
