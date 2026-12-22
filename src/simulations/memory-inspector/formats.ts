import { getPixelFormat } from '@/lib/pixelFormats';

export interface MemFormat {
  id: string;
  label: string;
  convention: string;
}

export const MEM_FORMATS: MemFormat[] = [
  { id: 'Mono8', label: 'RAW8 / Mono8', convention: 'One byte per sample. Identical in PFNC, MIPI RAW8 and most SDKs.' },
  { id: 'Mono10', label: 'RAW10 unpacked (Mono10, 16-bit LE)', convention: 'PFNC Mono10: value in the low 10 bits of a little-endian 16-bit word; the 6 high bits are zero.' },
  { id: 'Mono10p', label: 'RAW10 packed: PFNC Mono10p / BayerRG10p', convention: 'GenICam PFNC "p": a contiguous LSB-first bit stream, 4 px in 5 bytes. Pixel 0 starts at bit 0 of byte 0.' },
  { id: 'RAW10 (MIPI)', label: 'RAW10 packed: MIPI CSI-2', convention: 'MIPI CSI-2 RAW10: four bytes holding bits 9…2 of pixels 0-3, then one byte collecting the 2 LSBs of each (pixel 0 in bits 1:0).' },
  { id: 'Mono12', label: 'RAW12 unpacked (Mono12, 16-bit LE)', convention: 'PFNC Mono12: value in the low 12 bits of a little-endian 16-bit word (some SDKs MSB-align instead: check!).' },
  { id: 'Mono12p', label: 'RAW12 packed: PFNC Mono12p', convention: 'PFNC LSB-first bit stream: byte 0 = P0[7:0], byte 1 = P1[3:0]·P0[11:8], byte 2 = P1[11:4].' },
  { id: 'RAW12 (MIPI)', label: 'RAW12 packed: MIPI CSI-2', convention: 'MIPI CSI-2 RAW12: byte 0 = P0[11:4], byte 1 = P1[11:4], byte 2 = P1[3:0]·P0[3:0].' },
  { id: 'Mono12Packed', label: 'RAW12 packed: GigE Vision legacy Mono12Packed', convention: 'GigE Vision 1.x legacy: byte 0 = P0[11:4], byte 1 = P1[3:0]·P0[3:0], byte 2 = P1[11:4].' },
  { id: 'Mono16', label: 'Mono16 (16-bit LE)', convention: 'Full 16-bit samples, little-endian (low byte first).' },
  { id: 'RGB8', label: 'RGB24 (RGB8)', convention: 'Interleaved R, G, B bytes per pixel (PFNC RGB8).' },
  { id: 'BGR8', label: 'BGR24 (BGR8)', convention: 'Interleaved B, G, R bytes per pixel: the OpenCV / Windows DIB order.' },
  { id: 'RGB16', label: 'RGB48 (RGB16, 16-bit LE)', convention: 'Interleaved 16-bit R, G, B samples, each little-endian.' },
];

export function bytesPerPixel(id: string): number | null {
  const f = getPixelFormat(id);
  return f.bitsPerPixel % 8 === 0 ? f.bitsPerPixel / 8 : null;
}

/** Default sample values: a smooth pattern spread over the bit range. */
export function defaultSamples(id: string, w: number, h: number): number[] {
  const f = getPixelFormat(id);
  const max = 2 ** f.validBits - 1;
  const out: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let c = 0; c < f.channels; c++) {
        const t = ((x + 1) * 37 + (y + 1) * 71 + c * 53) % 97;
        out.push(Math.round((t / 96) * max));
      }
  return out;
}

/** Rescale existing samples when the bit depth changes. */
export function rescale(values: number[], fromBits: number, toBits: number): number[] {
  if (fromBits === toBits) return values;
  return values.map((v) => Math.round((v / (2 ** fromBits - 1)) * (2 ** toBits - 1)));
}

export const ownerColor = (pixel: number, alpha = 0.28) => `hsl(${(pixel * 137.508) % 360} 70% 50% / ${alpha})`;
