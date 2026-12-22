import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'jpeg-dct',
  title: 'JPEG DCT & quantisation',
  description:
    'Take one 8×8 luma block through baseline JPEG: level shift, 2-D DCT-II, quality-scaled quantisation, zig-zag scan, run-length symbols, dequantisation and inverse DCT, with the error block and the 64 DCT basis functions.',
  category: 'data',
  relatedModules: ['m12'],
  limitations: [
    'Luma only: no RGB → YCbCr conversion and no chroma subsampling, so colour artefacts of real JPEG are not shown.',
    'Uses the exact floating-point DCT; real encoders use fast integer approximations that differ by a level or so.',
    'Huffman / arithmetic entropy coding, DC prediction between blocks and file headers are described but not computed, so no bit counts are given.',
    'Quality scaling follows the IJG libjpeg formula; other encoders (cameras, Photoshop, browsers) map “quality” to tables differently.',
  ],
};
export default meta;
