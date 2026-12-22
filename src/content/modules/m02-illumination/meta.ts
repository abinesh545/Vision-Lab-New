import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { flashcards } from './flashcards';
import { exercises } from './exercises';

const meta: ModuleMeta = {
  id: 'm02',
  number: 2,
  slug: 'illumination',
  title: 'Industrial Machine Vision Illumination',
  summary:
    'Lighting geometries (bright field, dark field, backlight, coaxial, dome, ring, bar, structured and laser light), polarisation, filters, wavelength selection, strobing and synchronisation, and a selection matrix by material and task.',
  domain: 'light',
  difficulty: 'intermediate',
  estimatedMinutes: 80,
  prerequisites: ['m01'],
  related: ['m03', 'm14', 'm20', 'm21', 'm22', 'm25'],
  keyFormulas: [
    { label: 'Motion blur (pixels)', latex: String.raw`b_{px} = \frac{v\,t}{p_{obj}}`, calcId: 'motion-blur' },
    { label: 'Maximum pulse width', latex: String.raw`t_{max} = \frac{b\,p_{obj}}{v}`, calcId: 'motion-blur' },
    { label: "Malus's law", latex: String.raw`I = I_0 \cos^2\theta` },
    { label: "Brewster's angle", latex: String.raw`\theta_B = \arctan\frac{n_2}{n_1}` },
    { label: 'ND filter transmission', latex: String.raw`T = 10^{-\mathrm{OD}}` },
    { label: 'Duty cycle', latex: String.raw`D = t_{pulse} \cdot f_{rep}` },
    { label: 'Coaxial throughput (50/50 splitter)', latex: String.raw`\eta_{max} = R_{BS} \cdot T_{BS} = 0.5 \times 0.5 = 0.25` },
  ],
  calculators: ['motion-blur', 'fps-interval'],
  simulations: ['camera-sensor'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'Edmund Optics – Choose the correct illumination (Imaging application notes)', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/choose-the-correct-illumination/', source: 'Edmund Optics' },
    { title: 'A Practical Guide to Machine Vision Lighting (D. Martin)', url: 'https://www.advancedillumination.com/', source: 'Advanced Illumination' },
    { title: 'E. Hecht, Optics, 5th ed. – polarisation, Fresnel equations, Brewster angle', source: 'Pearson' },
    { title: 'IEC 62471 Photobiological safety of lamps and lamp systems', url: 'https://webstore.iec.ch/publication/7076', source: 'IEC' },
    { title: 'Midwest Optical Systems – Machine vision filter guide', url: 'https://midopt.com/', source: 'MidOpt' },
  ],
  tags: ['illumination', 'bright field', 'dark field', 'backlight', 'coaxial', 'dome', 'polarisation', 'filters', 'strobe', 'wavelength', 'structured light'],
};

export default meta;
