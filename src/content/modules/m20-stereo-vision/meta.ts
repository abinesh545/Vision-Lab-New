import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learn';

const meta: ModuleMeta = {
  id: 'm20',
  number: 20,
  slug: 'stereo-vision',
  title: 'Stereo Vision & Triangulation',
  summary:
    'Binocular geometry, disparity and triangulation (Z = f·B/d), intrinsics/extrinsics/distortion, epipolar geometry and rectification, SAD/Census/SGM matching, XYZ point clouds, the Z² depth-uncertainty law, active vs passive stereo, failure modes — and a verified Intel RealSense D405 case study.',
  domain: '3d',
  difficulty: 'advanced',
  estimatedMinutes: 110,
  prerequisites: ['m03', 'm05', 'm06'],
  related: ['m21', 'm22', 'm24', 'm17', 'm25'],
  keyFormulas: [
    { label: 'Stereo depth', latex: String.raw`Z = \frac{f_{px}\,B}{d}`, calcId: 'stereo-depth' },
    { label: 'Depth uncertainty', latex: String.raw`\Delta Z \approx \frac{Z^2}{f_{px}\,B}\,\Delta d`, calcId: 'stereo-depth-uncertainty' },
    { label: 'Back-projection', latex: String.raw`X = \frac{(u-c_x)Z}{f_x},\quad Y = \frac{(v-c_y)Z}{f_y}` },
    { label: 'Focal length in pixels', latex: String.raw`f_{px} = \frac{W/2}{\tan(\mathrm{HFOV}/2)} = \frac{f_{mm}}{p}` },
    { label: 'Minimum depth', latex: String.raw`Z_{min} = \frac{f_{px} B}{d_{max}}` },
    { label: 'Epipolar constraint', latex: String.raw`x_2^{\top} F\, x_1 = 0` },
  ],
  calculators: ['stereo-depth', 'stereo-depth-uncertainty', 'focal-length', 'field-of-view'],
  simulations: ['stereo-vision'],
  quiz,
  flashcards,
  exercises,
  references: [
    {
      title: 'Intel RealSense D400 Series Product Family Datasheet, doc. 337029-017',
      url: 'https://www.realsenseai.com/wp-content/uploads/2023/10/Intel-RealSense-D400-Series-Datasheet-September-2023.pdf',
      source: 'Intel / RealSense',
      note: 'Tables 3-15, 3-20, 3-49, 4-4, 4-11, 4-14',
    },
    { title: 'RealSense D405 product page', url: 'https://www.realsenseai.com/products/stereo-depth-camera-d405/', source: 'RealSense' },
    {
      title: 'Keselman et al. — Intel RealSense Stereoscopic Depth Cameras (CVPRW 2017)',
      url: 'https://arxiv.org/abs/1705.05548',
      source: 'arXiv / Intel',
    },
    {
      title: 'BKMs for Tuning Intel RealSense D4xx Cameras (webinar slides, 2018)',
      url: 'https://www.realsenseai.com/wp-content/uploads/2020/03/BKM-For-Tuning-D435-and-D415-Cameras-Webinar_Rev3.pdf',
      source: 'Intel / RealSense',
    },
    {
      title: 'Hirschmüller — Stereo Processing by Semiglobal Matching and Mutual Information (IEEE TPAMI 2008)',
      url: 'https://doi.org/10.1109/TPAMI.2007.1166',
      source: 'IEEE',
    },
    { title: 'OpenCV: Camera calibration and 3D reconstruction (calib3d)', url: 'https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html', source: 'OpenCV' },
  ],
  tags: ['stereo', 'disparity', 'triangulation', 'baseline', 'epipolar', 'rectification', 'census', 'sgm', 'block matching', 'point cloud', 'depth uncertainty', 'intrinsics', 'distortion', 'active stereo', 'realsense', 'd405'],
};

export default meta;
