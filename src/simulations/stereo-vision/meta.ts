import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'stereo-vision',
  title: 'Stereo Triangulation',
  description:
    'Top-down geometry of a rectified stereo pair: drag the object point and see the rays, image-plane positions and disparity, depth from disparity, how depth error grows with Z², and the closest depth a disparity search range allows.',
  category: '3d',
  relatedModules: ['m20'],
  limitations: [
    'Ideal rectified pinhole pair: parallel optical axes, identical intrinsics, no lens distortion, perfect calibration and synchronisation.',
    'Shown in the X–Z plane only (no vertical disparity or epipolar search).',
    'Depth error uses the first-order ΔZ ≈ Z²·Δd/(f·B) plus the exact interval for d ± Δd; Δd is a user-chosen matching uncertainty, not computed from texture, noise or the matching algorithm.',
    'Occlusions, textureless regions, specular surfaces and matching failures are not modelled.',
    'The drawing uses different horizontal and vertical scales and enlarged image planes so the geometry stays visible.',
  ],
};

export default meta;
