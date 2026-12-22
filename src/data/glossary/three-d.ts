import { g } from './helpers';

const D = '3D measurement';

export const THREE_D_TERMS = [
  g('Stereo vision', 'Depth recovery from two views separated by a baseline by finding corresponding points and triangulating.', 'm20', D, ['stereo']),
  g('Baseline', 'Distance between the optical centres of two stereo cameras (or camera and projector/laser).', 'm20', D, ['B']),
  g('Disparity', 'Horizontal shift of a scene point between rectified stereo images; depth Z = f·B / d.', 'm20', D, ['d']),
  g('Rectification', 'Warping stereo images so epipolar lines become horizontal rows, reducing matching to a 1-D search.', 'm20', D),
  g('Epipolar geometry', 'Geometric relation in which a point in one view lies on a known line (epipolar line) in the other.', 'm20', D, ['epipolar line']),
  g('Depth uncertainty', 'Stereo depth error δZ ≈ Z² δd / (f B), growing quadratically with distance.', 'm20', D),
  g('Correspondence problem', 'Finding which pixels in two images show the same scene point; fails on low-texture or repetitive surfaces.', 'm20', D, ['stereo matching']),
  g('Laser triangulation', '3D profiling where a camera views a laser line at an angle; line displacement encodes height.', 'm21', D, ['sheet of light']),
  g('Laser profile', 'One height profile extracted from a single camera frame of the laser line.', 'm21', D, ['profile']),
  g('Profile pitch', 'Distance between successive profiles in the scan direction = speed / profile rate.', 'm21', D, ['scan pitch']),
  g('Scheimpflug principle', 'Tilting lens and sensor so the plane of focus coincides with the laser plane.', 'm21', D),
  g('Peak detection', 'Sub-pixel location of the laser line centre in each column (centre of gravity, Gaussian fit).', 'm21', D, ['centre of gravity']),
  g('Encoder', 'Rotary/linear sensor producing quadrature pulses (A/B) proportional to motion; used to trigger per distance.', 'm21', D, ['quadrature encoder']),
  g('Occlusion', 'Region visible to one viewpoint (camera or light) but hidden from the other, producing missing 3D data.', 'm21', D, ['shadowing']),
  g('Time of flight', 'Depth measurement from the travel time of light, either pulsed (direct) or by phase shift of modulated light (indirect).', 'm22', D, ['ToF', 'iToF', 'dToF']),
  g('Multipath interference', 'ToF error when light reaches a pixel via several reflection paths, biasing depth.', 'm22', D, ['MPI']),
  g('Unambiguous range', 'Maximum ToF distance before phase wraps: c / (2 f_mod).', 'm22', D),
  g('Structured light', 'Projecting known patterns (Gray code, phase shift) and triangulating their deformation to measure 3D shape.', 'm22', D, ['fringe projection']),
  g('Phase shifting', 'Structured-light technique using several shifted sinusoidal patterns to compute a sub-pixel phase per pixel.', 'm22', D),
  g('Point cloud', 'Set of 3D points (x, y, z), optionally with intensity or colour.', 'm22', D),
  g('Depth map', 'Image whose pixel values are distances (Z) instead of intensities.', 'm22', D, ['range image']),
  g('Flying pixels', 'Spurious points between foreground and background at depth edges due to mixed signals.', 'm22', D),
];
