import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'raw-decoder',
  title: 'RAW buffer decoder',
  description:
    'Type or paste raw bytes, choose width, height, pixel format and stride, and see the decoded samples and image. Presets show the same bytes decoding differently under PFNC, MIPI CSI-2 and GigE legacy packing, endianness and stride mistakes.',
  category: 'data',
  relatedModules: ['m11', 'm12'],
  limitations: [
    'Implements the conventions documented in VisionLab’s pixel-format catalogue (PFNC LSB-first, MIPI CSI-2 RAW10/12, GigE Vision legacy Mono12Packed, little-endian LSB-aligned 16-bit containers). Vendor-specific layouts (MSB-aligned, big-endian, proprietary packing) are not covered.',
    'Bayer formats are fixed RGGB in the catalogue; other CFA orders are only a display option here.',
    'With stride 0, rows that are not a whole number of bytes are decoded as one continuous bit stream.',
    'Image size is limited to 256 × 256 and the sample table shows at most 16 × 16 values.',
  ],
};
export default meta;
