import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learning';

const meta: ModuleMeta = {
  id: 'm25',
  number: 25,
  slug: 'case-studies',
  title: 'Practical Industrial Case Studies',
  summary:
    'Seven worked projects — precision gauging, conveyor measurement, bandwidth planning, multi-camera systems, a 2500 mm/s robot scanner, interface troubleshooting and airport baggage dimensioning — each from requirements through calculations, risks and validation.',
  domain: 'cases',
  difficulty: 'advanced',
  estimatedMinutes: 150,
  prerequisites: ['m05', 'm15', 'm21', 'm22', 'm23', 'm24'],
  related: ['m14', 'm16', 'm19', 'm20'],
  keyFormulas: [
    { label: 'Camera data rate', latex: String.raw`R = W\,H\,\tfrac{b}{8}\,f_{fps}`, calcId: 'camera-bandwidth' },
    { label: 'Multi-camera load', latex: String.raw`R_{tot} = \sum_i R_i`, calcId: 'multi-camera-bandwidth' },
    { label: 'Storage per period', latex: String.raw`S = R_{tot}\cdot t`, calcId: 'storage-capacity' },
    { label: 'Combined standard uncertainty', latex: String.raw`u_c = \sqrt{\sum u_i^2},\ U = k\,u_c`, calcId: 'uncertainty-budget' },
    { label: 'Motion-blur exposure limit', latex: String.raw`t_{exp} \le \frac{b_{px}\,s}{v}`, calcId: 'motion-blur' },
    { label: 'Height above belt plane', latex: String.raw`h(p) = n^\top p + d,\ \lVert n\rVert = 1` },
  ],
  calculators: ['camera-bandwidth', 'multi-camera-bandwidth', 'storage-capacity', 'uncertainty-budget', 'motion-blur', 'laser-profile-pitch'],
  simulations: ['bandwidth-pipeline', 'laser-profile', 'stereo-vision'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'Intel RealSense D405 product page', url: 'https://www.realsenseai.com/products/stereo-depth-camera-d405/', source: 'RealSense' },
    { title: 'Intel RealSense D400 Series Product Family Datasheet (July 2023)', url: 'https://www.realsenseai.com/wp-content/uploads/2023/07/Intel-RealSense-D400-Series-Datasheet-July-2023.pdf', source: 'Intel / RealSense' },
    { title: 'PCL — Removing outliers using a StatisticalOutlierRemoval filter', url: 'https://pointclouds.org/documentation/tutorials/statistical_outlier.html', source: 'Point Cloud Library' },
    { title: 'PCL — Plane model segmentation (RANSAC)', url: 'https://pointclouds.org/documentation/tutorials/planar_segmentation.html', source: 'Point Cloud Library' },
    { title: 'PCL — Euclidean cluster extraction', url: 'https://pointclouds.org/documentation/tutorials/cluster_extraction.html', source: 'Point Cloud Library' },
    { title: 'H. Freeman, R. Shapira — Determining the minimum-area encasing rectangle for an arbitrary closed curve (CACM, 1975)', url: 'https://doi.org/10.1145/360881.360919', source: 'ACM' },
    { title: 'JCGM 100:2008 — Guide to the Expression of Uncertainty in Measurement (GUM)', url: 'https://www.bipm.org/en/committees/jc/jcgm/publications', source: 'BIPM' },
    { title: 'OIML R 129 Multi-dimensional measuring instruments', url: 'https://www.oiml.org/en/publications/recommendations', source: 'OIML' },
    { title: 'SinceVision SR71600 product page', url: 'https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sr-series/sr7000/sr71600', source: 'SinceVision' },
  ],
  tags: ['case study', 'dimensional inspection', 'conveyor', 'bandwidth', 'multi-camera', 'PTP', 'robot scanner', 'troubleshooting', 'baggage', 'RealSense D405', 'RANSAC', 'OBB', 'point cloud'],
};

export default meta;
