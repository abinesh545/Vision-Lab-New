import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learning';

const meta: ModuleMeta = {
  id: 'm22',
  number: 22,
  slug: '3d-technologies',
  title: 'Other 3D Measurement Technologies',
  summary:
    'Passive and active stereo, structured light (Gray code + phase shifting), direct and indirect Time-of-Flight, LiDAR, point laser and confocal chromatic sensors, and measuring light curtains — principles, error sources and a large comparison table.',
  domain: '3d',
  difficulty: 'intermediate',
  estimatedMinutes: 75,
  prerequisites: ['m20', 'm21'],
  related: ['m21', 'm25', 'm02'],
  keyFormulas: [
    { label: 'Triangulation depth error', latex: String.raw`\delta Z \approx \frac{Z^2}{f B}\,\delta d`, calcId: 'stereo-depth-uncertainty' },
    { label: 'Stereo depth', latex: String.raw`Z = \frac{f B}{d}`, calcId: 'stereo-depth' },
    { label: 'Direct ToF', latex: String.raw`d = \frac{c\,t}{2}` },
    { label: 'Indirect ToF', latex: String.raw`d = \frac{c\,\varphi}{4\pi f_{mod}},\quad d_{max} = \frac{c}{2 f_{mod}}` },
    { label: 'N-step phase shift', latex: String.raw`\varphi = \operatorname{atan2}\Big(\sum I_n \sin\delta_n,\ \sum I_n\cos\delta_n\Big)` },
  ],
  calculators: ['stereo-depth', 'stereo-depth-uncertainty'],
  simulations: ['stereo-vision', 'laser-profile'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'J. Geng — Structured-light 3D surface imaging: a tutorial (Advances in Optics and Photonics, 2011)', url: 'https://doi.org/10.1364/AOP.3.000128', source: 'Optica' },
    { title: 'C. Zuo et al. — Phase shifting algorithms for fringe projection profilometry: A review (Optics and Lasers in Engineering, 2018)', url: 'https://doi.org/10.1016/j.optlaseng.2018.04.019', source: 'Elsevier' },
    { title: 'H. Hirschmüller — Stereo Processing by Semiglobal Matching and Mutual Information (IEEE TPAMI, 2008)', url: 'https://doi.org/10.1109/TPAMI.2007.1166', source: 'IEEE' },
    { title: 'M. Hansard et al. — Time-of-Flight Cameras: Principles, Methods and Applications (Springer, 2012)', url: 'https://doi.org/10.1007/978-1-4471-4658-2', source: 'Springer' },
    { title: 'Intel RealSense D400 Series Product Family Datasheet', url: 'https://www.realsenseai.com/wp-content/uploads/2023/07/Intel-RealSense-D400-Series-Datasheet-July-2023.pdf', source: 'Intel / RealSense' },
    { title: 'IEC 61496 Safety of machinery — Electro-sensitive protective equipment', url: 'https://webstore.iec.ch/en/publication/26927', source: 'IEC' },
  ],
  tags: ['3D', 'stereo', 'active stereo', 'structured light', 'Gray code', 'phase shifting', 'time of flight', 'iToF', 'dToF', 'LiDAR', 'confocal', 'light curtain'],
};

export default meta;
