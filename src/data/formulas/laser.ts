import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'Laser triangulation';

export const LASER_FORMULAS: FormulaDef[] = [
  {
    id: 'laser-profile-pitch',
    category: C,
    name: 'Profile pitch',
    latex: String.raw`\Delta y = \frac{v}{f_p}`,
    variables: [v('Δy', 'Profile spacing along motion', 'mm', String.raw`\Delta y`), v('v', 'Scan speed', 'mm/s'), v('f_p', 'Profile rate', 'Hz', 'f_p')],
    assumptions: ['Constant speed, time-triggered profiles.'],
    workedExample: String.raw`Robot at 2500 mm/s with a 4 kHz profiler: $\Delta y = 2500/4000 = 0.625$ mm. At 10 kHz: 0.25 mm.`,
    useCase: 'Checking whether the scan resolves the smallest feature in the motion direction.',
    commonMistakes: ['Forgetting robot acceleration phases, where the pitch changes with time triggering.'],
    calcId: 'laser-profile-pitch',
    moduleId: 'm21',
  },
  {
    id: 'profile-rate',
    category: C,
    name: 'Required profile rate',
    latex: String.raw`f_p = \frac{v}{\Delta y}`,
    variables: [v('f_p', 'Profile rate', 'Hz', 'f_p'), v('Δy', 'Target pitch', 'mm', String.raw`\Delta y`)],
    assumptions: ['Profiler sustains f_p with the chosen ROI and exposure.'],
    workedExample: String.raw`2500 mm/s with 0.1 mm pitch: $f_p = 25\,000$ Hz — beyond most profilers at full height ROI; reduce speed or ROI.`,
    useCase: 'Profiler selection and ROI configuration.',
    commonMistakes: ['Using the datasheet maximum rate, which is specified for a small ROI.'],
    calcId: 'profile-sampling-frequency',
    moduleId: 'm21',
  },
  {
    id: 'encoder-divider',
    category: C,
    name: 'Encoder trigger divider',
    latex: String.raw`D = \operatorname{round}(\Delta y \cdot n_{enc} \cdot e), \qquad \Delta y_{act} = \frac{D}{n_{enc}\, e}`,
    variables: [v('n_enc', 'Encoder periods per mm', '1/mm', 'n_{enc}'), v('e', 'Edge multiplier (1, 2, 4)', '–'), v('D', 'Counts per profile', '–')],
    assumptions: ['No slip between encoder and part.'],
    workedExample: String.raw`10 periods/mm, quadrature ×4, target 0.3 mm: $D = 0.3 \times 40 = 12$ counts → exactly 0.3 mm. Target 0.31 mm → D = 12, achieved 0.300 mm.`,
    useCase: 'Speed-independent profile spacing on conveyors.',
    commonMistakes: ['Ignoring the integer quantisation of the divider.'],
    calcId: 'profile-sampling-frequency',
    moduleId: 'm21',
  },
];
