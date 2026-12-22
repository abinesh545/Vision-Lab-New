import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'Compression';

export const COMPRESSION_FORMULAS: FormulaDef[] = [
  {
    id: 'compression-ratio',
    category: C,
    name: 'Compression ratio',
    latex: String.raw`CR = \frac{S_u}{S_c}`,
    variables: [v('S_u', 'Uncompressed size', 'B', 'S_u'), v('S_c', 'Compressed size', 'B', 'S_c'), v('CR', 'Ratio (CR : 1)', '–')],
    assumptions: ['S_u is the raw pixel payload for the same image.'],
    workedExample: String.raw`1000 × 444 RGB24 = 1 332 000 B saved as a 64.1 KB JPEG:

$$CR = \frac{1\,332\,000}{64\,100} = 20.8 : 1$$`,
    useCase: 'Comparing codecs and estimating bandwidth/storage savings.',
    commonMistakes: ['Quoting the ratio against a 16-bit container or a different resolution.'],
    calcId: 'compression-ratio',
    moduleId: 'm12',
  },
  {
    id: 'compression-percentage',
    category: C,
    name: 'Size reduction percentage',
    latex: String.raw`p = \left(1 - \frac{S_c}{S_u}\right)\times 100\,\%, \qquad CR = \frac{1}{1 - p/100}`,
    variables: [v('p', 'Size reduction', '%'), v('CR', 'Equivalent ratio', '–')],
    assumptions: ['Same unit for both sizes.'],
    workedExample: String.raw`$1 - 64.1/1332 = 95.19\,\%$. Note how compressed the percentage scale is: 95 % = 20:1, but 99 % = 100:1.`,
    useCase: 'Reporting; converting vendor "% smaller" claims into ratios.',
    commonMistakes: ['Treating 95 % vs 99 % as a small difference (it is 5× in size).'],
    calcId: 'compression-percentage',
    moduleId: 'm12',
  },
  {
    id: 'compressed-bpp',
    category: C,
    name: 'Compressed bits per pixel',
    latex: String.raw`\text{bpp} = \frac{8\,S_c}{W H}`,
    variables: [v('bpp', 'Bits per pixel', 'bit/px', String.raw`\text{bpp}`), v('S_c', 'File size', 'B', 'S_c')],
    assumptions: ['File size includes headers (small on large images).'],
    workedExample: String.raw`$\dfrac{8 \times 64\,100}{1000 \times 444} = 1.155$ bit/px, versus 24 bit/px raw.`,
    useCase: 'Resolution-independent comparison of compression quality settings.',
    commonMistakes: ['Using KiB file sizes as KB.'],
    calcId: 'compression-ratio',
    moduleId: 'm12',
  },
  {
    id: 'kb-per-mp',
    category: C,
    name: 'KB per megapixel',
    latex: String.raw`\rho = \frac{S_{KB}}{W H / 10^{6}}`,
    variables: [v('ρ', 'Compressed density', 'KB/MP', String.raw`\rho`), v('S_KB', 'File size', 'KB', 'S_{KB}')],
    assumptions: ['KB = 1000 B.'],
    workedExample: String.raw`$\rho = \dfrac{64.1}{0.444} = 144.37$ KB/MP (125 KB/MP ≡ 1 bit/px).`,
    useCase: 'Normalising measured JPEG sizes for prediction.',
    commonMistakes: ['Deriving density from a tiny thumbnail dominated by header bytes.'],
    calcId: 'kb-per-mp',
    moduleId: 'm12',
  },
  {
    id: 'jpeg-size-estimate',
    category: C,
    name: 'JPEG size estimate by scaling',
    latex: String.raw`\hat S_{target} \approx \rho_{ref}\cdot \text{MP}_{target}`,
    variables: [v('Ŝ', 'Estimated size', 'KB', String.raw`\hat S_{target}`), v('ρ_ref', 'Reference density', 'KB/MP', String.raw`\rho_{ref}`)],
    assumptions: ['ESTIMATE: same encoder, quality and similar content; linear scaling with pixel count.'],
    workedExample: String.raw`$144.37 \times 20 = 2887$ KB ≈ 2.9 MB for a 20 MP image. Treat as ±50 % until verified with real images.`,
    useCase: 'Early storage and bandwidth planning before sample images exist.',
    commonMistakes: ['Presenting the estimate as a specification; higher resolutions of the same scene usually compress better.'],
    calcId: 'jpeg-size-estimate',
    moduleId: 'm12',
  },
];
