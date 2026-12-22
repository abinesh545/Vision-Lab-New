import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'laser-profile',
  title: 'Laser Line Profiling (3D Scan)',
  description:
    'A part moves on a conveyor under a laser line; set speed and profile rate (or pitch), watch profiles being collected and a 3D point cloud build up, and see how pitch, points per profile and data rate trade off — including optional triangulation shadows.',
  category: '3d',
  relatedModules: ['m21'],
  limitations: [
    'Ideal triangulation: every visible laser point is measured exactly — no speckle, laser line width, sub-pixel peak detection error, multiple reflections or surface-dependent intensity.',
    'Occlusion model is geometric only: the camera views from downstream at the chosen triangulation angle; laser-side shadowing (laser not perpendicular) is not modelled.',
    'Profiles are instantaneous (no motion blur during exposure) and equally spaced (no encoder jitter or speed variation).',
    'Fixed test objects (60 × 40 mm footprint) on a flat belt; the field of view across the belt is fixed at 80 mm.',
    'Rendering decimates very large clouds (> 80 000 points) and caps the display at 2000 profiles; statistics still use the full numbers.',
  ],
};

export default meta;
