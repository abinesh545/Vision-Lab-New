import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'memory-inspector',
  title: 'Image memory inspector',
  description:
    'Edit a tiny image and see exactly how its pixels are laid out in memory for Mono8, unpacked and packed RAW10/RAW12 (PFNC, MIPI CSI-2, GigE legacy), RGB24, BGR24 and RGB48, with stride padding, byte offsets and a bit-level view.',
  category: 'data',
  relatedModules: ['m11', 'm12', 'm13'],
  limitations: [
    'Shows one documented convention per option (PFNC LSB-first, MIPI CSI-2, GigE Vision legacy, little-endian containers). Vendors deviate: MSB-aligned 16-bit containers, big-endian data and proprietary packings exist.',
    'With row alignment 1, packed rows that are not a whole number of bytes are shown as one continuous bit stream; transports may instead pad every line to a byte or to a larger boundary.',
    'No chunk data, image headers, transport packet headers or YUV/subsampled formats are modelled.',
    'Image size is limited to 8 × 8 so every bit stays visible.',
  ],
};
export default meta;
