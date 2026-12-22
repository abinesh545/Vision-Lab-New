import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { flashcards } from './flashcards';
import { exercises } from './exercises';

const meta: ModuleMeta = {
  id: 'm04',
  number: 4,
  slug: 'lens-specifications',
  title: 'Industrial Lens Specification Decoding',
  summary:
    'Case study "OPT 12 mm 1:1.8 C 2/3-inch 5 MP": focal length, aperture, C/CS mount and flange distance, sensor format and image circle, resolution class vs pixel pitch, working distance, FOV, a lens-selection method, and why megapixel ratings are not enough for measurement.',
  domain: 'optics',
  difficulty: 'intermediate',
  estimatedMinutes: 70,
  prerequisites: ['m03'],
  related: ['m05', 'm06', 'm17', 'm25'],
  keyFormulas: [
    { label: 'Angle of view', latex: String.raw`\mathrm{AOV} = 2\arctan\frac{s}{2f}` },
    { label: 'Entrance-pupil diameter', latex: String.raw`D = \frac{f}{N}` },
    { label: 'Magnification (thin lens)', latex: String.raw`m = \frac{s}{\mathrm{FOV}} \approx \frac{f}{u - f}`, calcId: 'magnification' },
    { label: 'Field of view', latex: String.raw`\mathrm{FOV} = \frac{s}{m}`, calcId: 'field-of-view' },
    { label: 'Sensor Nyquist', latex: String.raw`\nu_{Ny} = \frac{1}{2p}`, calcId: 'spatial-sampling' },
    { label: 'Pixel pitch matched to lens resolution', latex: String.raw`p_{matched} = \frac{1}{2\nu_{lens}}` },
    { label: 'Focus shift from a plane filter', latex: String.raw`\Delta z \approx t\left(1 - \frac{1}{n}\right)` },
  ],
  calculators: ['field-of-view', 'focal-length', 'working-distance', 'magnification', 'spatial-sampling'],
  simulations: ['optical-bench'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'OPT Machine Vision – OPT-C1218-5M product page', url: 'https://en.optmv.com/content/details75_981.html', source: 'OPT Machine Vision' },
    { title: 'Eureca – OPT 5 MP fixed focal length lenses (OPT-C1218-5M, article 06.23.0022)', url: 'https://www.eureca.de/651-1-OPT_5MP_Fixed_Focal_Length_Lenses_06230022.html', source: 'Eureca (distributor)' },
    { title: 'Baumer VCXU.2-57C product page', url: 'https://www.baumer.com/int/en/product-overview/industrial-cameras-image-processing/industrial-cameras/cx-series/vcxg-vcxu-cameras/global-shutter-cameras/vcxu/vcxu-2-57c/p/47305', source: 'Baumer' },
    { title: 'Baumer VCXU.2-57C datasheet (EN, 2025-07-22)', url: 'https://media.baumer.com/Baumer_VCXU.2-57C_EN_20250722_DS.pdf', source: 'Baumer' },
    { title: 'Edmund Optics – Understanding camera sensors / lens mounts / imaging resolution', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/', source: 'Edmund Optics' },
    { title: 'W. J. Smith, Modern Optical Engineering, 4th ed.', source: 'McGraw-Hill' },
  ],
  tags: ['lens specification', 'C-mount', 'CS-mount', 'flange focal distance', 'sensor format', 'image circle', 'megapixel lens', 'OPT-C1218-5M', 'Baumer VCXU.2-57C', 'lens selection'],
};

export default meta;
