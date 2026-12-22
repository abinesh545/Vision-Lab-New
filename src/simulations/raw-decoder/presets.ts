import { encodeSamples, packMipiRaw10 } from '@/lib/pixelFormats';
import { formatHex } from '@/lib/image/raw';

export const DECODER_FORMATS = [
  'Mono8', 'Mono10', 'Mono10p', 'Mono12', 'Mono12p', 'Mono12Packed', 'Mono16',
  'BayerRG8', 'BayerRG10', 'BayerRG10p', 'BayerRG12', 'BayerRG12p', 'BayerRG16',
  'RAW10 (MIPI)', 'RAW12 (MIPI)', 'RGB8', 'BGR8', 'RGB16',
];

export interface Preset {
  id: string;
  label: string;
  note: string;
  hex: string;
  width: number;
  height: number;
  format: string;
  stride: number;
}

const gradient = (w: number, h: number, stride: number) => {
  const b = new Uint8Array(stride * h).fill(0xee);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b[y * stride + x] = Math.round((x / (w - 1)) * 255 * (0.4 + (0.6 * y) / (h - 1)));
  return b;
};

const bayerPatches = () => {
  const w = 8, h = 8;
  const rgb = (x: number, y: number) => (x < 4 ? (y < 4 ? [220, 40, 30] : [30, 60, 220]) : y < 4 ? [40, 200, 60] : [230, 220, 40]);
  const v: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v.push(rgb(x, y)[y % 2 === 0 ? (x % 2 === 0 ? 0 : 1) : x % 2 === 0 ? 1 : 2]);
  return encodeSamples('BayerRG8', v);
};

export const PRESETS: Preset[] = [
  {
    id: '12bit', label: 'Same 3 bytes, three 12-bit packings', format: 'Mono12p', width: 2, height: 1, stride: 0,
    hex: formatHex(encodeSamples('Mono12p', [0xabc, 0x123])),
    note: 'Encoded as PFNC Mono12p from pixels 0xABC, 0x123. Switch to RAW12 (MIPI) or Mono12Packed: the identical bytes give different values.',
  },
  {
    id: '10bit', label: 'MIPI RAW10 vs PFNC Mono10p', format: 'RAW10 (MIPI)', width: 4, height: 1, stride: 0,
    hex: formatHex(packMipiRaw10([1023, 512, 256, 3])),
    note: 'MIPI RAW10 of 1023, 512, 256, 3. Decode as Mono10p / BayerRG10p to see the PFNC interpretation of the same 5 bytes.',
  },
  {
    id: 'stride', label: 'Mono8 gradient with row padding', format: 'Mono8', width: 16, height: 8, stride: 20,
    hex: formatHex(gradient(16, 8, 20), 20),
    note: '16 px rows stored with a 20-byte stride; padding bytes are 0xEE. Set stride to 0 (= tight) to see the image shear.',
  },
  {
    id: 'bayer', label: 'BayerRG8 colour patches', format: 'BayerRG8', width: 8, height: 8, stride: 0,
    hex: formatHex(bayerPatches(), 8),
    note: 'An RGGB mosaic of four colour patches. Toggle “demosaic” and try another CFA pattern to see the wrong-pattern colours.',
  },
  {
    id: 'endian', label: 'Mono16 byte order', format: 'Mono16', width: 2, height: 1, stride: 0,
    hex: '01 02 FF 00',
    note: 'Little-endian: 01 02 → 0x0201 = 513 and FF 00 → 255. A big-endian reader would get 258 and 65280.',
  },
  {
    id: 'rgb', label: 'RGB8 vs BGR8', format: 'RGB8', width: 2, height: 1, stride: 0,
    hex: 'FF 00 00 00 00 FF',
    note: 'Pixel 0 is red and pixel 1 blue as RGB8. Decode as BGR8 and the colours swap.',
  },
  {
    id: 'short', label: 'Too-short buffer', format: 'Mono16', width: 4, height: 2, stride: 0,
    hex: '00 01 00 02 00 03 00 04 00 05',
    note: '4×2 Mono16 needs 16 bytes; only 10 are given, so decoding is refused.',
  },
];
