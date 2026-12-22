import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { flashcards } from './flashcards';
import { exercises } from './exercises';

const meta: ModuleMeta = {
  id: 'm05',
  number: 5,
  slug: 'optical-calculations',
  title: 'Camera & Lens Engineering Calculations',
  summary:
    'Sensor size, FOV, magnification, focal length and working distance, px/mm and µm/px, sub-pixel limits, GUM uncertainty budgets, calibration and tolerances — with a full case study (15 × 15 mm, ±5 µm, Baumer VCXU.2-57C, OPT 12 mm lens).',
  domain: 'optics',
  difficulty: 'advanced',
  estimatedMinutes: 100,
  prerequisites: ['m03', 'm04'],
  related: ['m06', 'm13', 'm24', 'm25'],
  keyFormulas: [
    { label: 'Sensor dimension', latex: String.raw`s = N_{px}\,p` },
    { label: 'Magnification from FOV', latex: String.raw`m = \frac{s}{\mathrm{FOV}}`, calcId: 'magnification' },
    { label: 'Field of view', latex: String.raw`\mathrm{FOV} = \frac{s}{m}`, calcId: 'field-of-view' },
    { label: 'Focal length estimate', latex: String.raw`f = \frac{u\,s}{\mathrm{FOV} + s} \approx \frac{\mathrm{WD}\,s}{\mathrm{FOV} + s}`, calcId: 'focal-length' },
    { label: 'Object distance from magnification', latex: String.raw`u = f\left(1 + \frac{1}{m}\right)`, calcId: 'working-distance' },
    { label: 'Object pixel size', latex: String.raw`p_{obj} = \frac{p}{m} = \frac{\mathrm{FOV}}{N_{px}}`, calcId: 'pixel-to-mm' },
    { label: 'Combined standard uncertainty', latex: String.raw`u_c = \sqrt{\sum_i u_i^2}`, calcId: 'uncertainty-budget' },
    { label: 'Expanded uncertainty', latex: String.raw`U = k\,u_c \quad (k = 2)`, calcId: 'uncertainty-budget' },
    { label: 'Perspective error (entocentric)', latex: String.raw`\Delta x \approx x\,\frac{\Delta z}{u_{EP}}` },
    { label: 'Edge-location noise', latex: String.raw`\sigma_x \approx \frac{\sigma_I}{\lvert dI/dx \rvert}` },
  ],
  calculators: ['field-of-view', 'focal-length', 'working-distance', 'magnification', 'pixel-to-mm', 'spatial-sampling', 'uncertainty-budget'],
  simulations: ['optical-bench'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'JCGM 100:2008 – Evaluation of measurement data – Guide to the expression of uncertainty in measurement (GUM)', url: 'https://www.bipm.org/en/committees/jc/jcgm/publications', source: 'BIPM / JCGM' },
    { title: 'ISO 14253-1:2017 – Decision rules for verifying conformity or nonconformity with specifications', url: 'https://www.iso.org/standard/70137.html', source: 'ISO' },
    { title: 'Baumer VCXU.2-57C product page', url: 'https://www.baumer.com/int/en/product-overview/industrial-cameras-image-processing/industrial-cameras/cx-series/vcxg-vcxu-cameras/global-shutter-cameras/vcxu/vcxu-2-57c/p/47305', source: 'Baumer' },
    { title: 'Baumer VCXU.2-57C datasheet (EN, 2025-07-22)', url: 'https://media.baumer.com/Baumer_VCXU.2-57C_EN_20250722_DS.pdf', source: 'Baumer' },
    { title: 'OPT Machine Vision – OPT-C1218-5M', url: 'https://en.optmv.com/content/details75_981.html', source: 'OPT Machine Vision' },
    { title: 'Eureca – OPT 5 MP fixed focal length lenses', url: 'https://www.eureca.de/651-1-OPT_5MP_Fixed_Focal_Length_Lenses_06230022.html', source: 'Eureca (distributor)' },
    { title: 'Edmund Optics – Imaging application notes (FOV, working distance, telecentricity)', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/', source: 'Edmund Optics' },
    { title: 'C. Steger, M. Ulrich, C. Wiedemann, Machine Vision Algorithms and Applications, 2nd ed., Wiley-VCH, 2018', source: 'Wiley-VCH', note: 'Sub-pixel edge extraction and camera calibration.' },
  ],
  tags: ['field of view', 'magnification', 'focal length', 'working distance', 'pixel size', 'sub-pixel', 'measurement uncertainty', 'GUM', 'calibration', 'telecentric', 'case study'],
};

export default meta;
