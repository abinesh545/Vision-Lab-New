import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'optical-bench',
  title: 'Optical Bench (Thin Lens)',
  description:
    'Move the object, lens focal length, aperture and sensor and watch the principal and marginal rays, the conjugate image plane, defocus blur versus pixel pitch and the resulting depth of field.',
  category: 'optics',
  relatedModules: ['m03'],
  limitations: [
    'Paraxial (first-order) thin-lens model: principal planes H and H′ coincide at the lens; real lenses are thick, with separated principal planes and a different mechanical length.',
    'No aberrations (spherical, coma, astigmatism, field curvature, distortion, chromatic), no vignetting and no pupil magnification.',
    'Geometric blur only: diffraction (Airy disk ≈ 2.44·λ·N) is ignored, so very small apertures look unrealistically sharp.',
    'Depth of field uses a single acceptable circle of confusion; sensor pixel response, MTF and demosaicing are not modelled.',
    'Object and image space may be drawn at different horizontal scales so both fit on screen (indicated on the drawing).',
  ],
};

export default meta;
