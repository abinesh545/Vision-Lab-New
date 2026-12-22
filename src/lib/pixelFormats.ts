/**
 * Pixel format catalogue and bit-packing codecs.
 *
 * Naming follows the GenICam Pixel Format Naming Convention (PFNC 2.x) where a
 * PFNC name exists. IMPORTANT: "packed" layouts differ between standards:
 *
 *  - PFNC "p" formats (Mono10p, BayerRG12p, …): bits are packed contiguously,
 *    LSB-first, little-endian — pixel 0 occupies bit 0 upward of byte 0.
 *  - MIPI CSI-2 RAW10 / RAW12: the high bits of each pixel are stored in whole
 *    bytes first, followed by a byte holding the collected low bits.
 *  - GigE Vision legacy "Mono12Packed" / "BayerRG12Packed": 2 pixels in 3 bytes
 *    with the MSBs in bytes 0 and 2 and the two low nibbles in byte 1.
 *
 * These are NOT interchangeable. Always confirm the layout in the camera/SDK
 * documentation before decoding raw buffers.
 */

export type PixelFamily = 'mono' | 'bayer' | 'rgb' | 'bgr' | 'yuv' | 'depth';
export type Packing = 'none' | 'pfnc-lsb' | 'mipi' | 'gige-legacy' | 'subsampled';

export interface PixelFormat {
  id: string;
  family: PixelFamily;
  /** Samples stored per pixel (Bayer = 1, RGB = 3). For YUV, average samples. */
  channels: number;
  /** Meaningful bits per channel sample (ADC / pipeline depth). */
  validBits: number;
  /** Storage bits consumed per pixel, on average (incl. container padding). */
  bitsPerPixel: number;
  packing: Packing;
  description: string;
  /** Common alias names in SDKs / documentation. */
  aliases?: string[];
}

export const PIXEL_FORMATS: PixelFormat[] = [
  { id: 'Mono8', family: 'mono', channels: 1, validBits: 8, bitsPerPixel: 8, packing: 'none', description: '8-bit monochrome, one byte per pixel.', aliases: ['GRAY8', 'Y800'] },
  { id: 'Mono10', family: 'mono', channels: 1, validBits: 10, bitsPerPixel: 16, packing: 'none', description: '10 valid bits stored LSB-aligned in a 16-bit little-endian container (6 unused high bits = 0).' },
  { id: 'Mono10p', family: 'mono', channels: 1, validBits: 10, bitsPerPixel: 10, packing: 'pfnc-lsb', description: 'PFNC packed: 4 pixels in 5 bytes, contiguous LSB-first bit stream.' },
  { id: 'Mono12', family: 'mono', channels: 1, validBits: 12, bitsPerPixel: 16, packing: 'none', description: '12 valid bits LSB-aligned in a 16-bit little-endian container.' },
  { id: 'Mono12p', family: 'mono', channels: 1, validBits: 12, bitsPerPixel: 12, packing: 'pfnc-lsb', description: 'PFNC packed: 2 pixels in 3 bytes, contiguous LSB-first bit stream.' },
  { id: 'Mono12Packed', family: 'mono', channels: 1, validBits: 12, bitsPerPixel: 12, packing: 'gige-legacy', description: 'GigE Vision legacy packing: 2 pixels in 3 bytes, MSBs in bytes 0 and 2.' },
  { id: 'Mono16', family: 'mono', channels: 1, validBits: 16, bitsPerPixel: 16, packing: 'none', description: '16-bit monochrome, little-endian.' },
  { id: 'BayerRG8', family: 'bayer', channels: 1, validBits: 8, bitsPerPixel: 8, packing: 'none', description: 'RGGB colour-filter mosaic, one 8-bit sample per photosite.', aliases: ['RAW8'] },
  { id: 'BayerRG10', family: 'bayer', channels: 1, validBits: 10, bitsPerPixel: 16, packing: 'none', description: 'RGGB mosaic, 10 valid bits in a 16-bit container.' },
  { id: 'BayerRG10p', family: 'bayer', channels: 1, validBits: 10, bitsPerPixel: 10, packing: 'pfnc-lsb', description: 'RGGB mosaic, PFNC 10-bit packed (4 px / 5 bytes).' },
  { id: 'BayerRG12', family: 'bayer', channels: 1, validBits: 12, bitsPerPixel: 16, packing: 'none', description: 'RGGB mosaic, 12 valid bits in a 16-bit container.' },
  { id: 'BayerRG12p', family: 'bayer', channels: 1, validBits: 12, bitsPerPixel: 12, packing: 'pfnc-lsb', description: 'RGGB mosaic, PFNC 12-bit packed (2 px / 3 bytes).' },
  { id: 'BayerRG16', family: 'bayer', channels: 1, validBits: 16, bitsPerPixel: 16, packing: 'none', description: 'RGGB mosaic, 16-bit samples.' },
  { id: 'RAW10 (MIPI)', family: 'bayer', channels: 1, validBits: 10, bitsPerPixel: 10, packing: 'mipi', description: 'MIPI CSI-2 RAW10: 4 MSB bytes then 1 byte of 2-bit LSBs (4 px / 5 bytes).' },
  { id: 'RAW12 (MIPI)', family: 'bayer', channels: 1, validBits: 12, bitsPerPixel: 12, packing: 'mipi', description: 'MIPI CSI-2 RAW12: 2 MSB bytes then 1 byte of two 4-bit LSB nibbles.' },
  { id: 'RGB8', family: 'rgb', channels: 3, validBits: 8, bitsPerPixel: 24, packing: 'none', description: 'Interleaved R,G,B bytes ("RGB24").', aliases: ['RGB24'] },
  { id: 'BGR8', family: 'bgr', channels: 3, validBits: 8, bitsPerPixel: 24, packing: 'none', description: 'Interleaved B,G,R bytes ("BGR24", OpenCV default order).', aliases: ['BGR24'] },
  { id: 'RGBa8', family: 'rgb', channels: 4, validBits: 8, bitsPerPixel: 32, packing: 'none', description: 'R,G,B,A bytes (browser ImageData layout).', aliases: ['RGBA32'] },
  { id: 'RGB16', family: 'rgb', channels: 3, validBits: 16, bitsPerPixel: 48, packing: 'none', description: 'Interleaved 16-bit R,G,B ("RGB48").', aliases: ['RGB48'] },
  { id: 'YCbCr422_8', family: 'yuv', channels: 2, validBits: 8, bitsPerPixel: 16, packing: 'subsampled', description: '4:2:2 — full-res Y, Cb/Cr shared by horizontal pixel pairs (16 bpp average).', aliases: ['YUV422', 'YUYV', 'UYVY'] },
  { id: 'YCbCr420_8', family: 'yuv', channels: 1.5, validBits: 8, bitsPerPixel: 12, packing: 'subsampled', description: '4:2:0 — Cb/Cr shared by 2×2 blocks (12 bpp average), e.g. NV12 / I420.', aliases: ['NV12', 'I420'] },
  { id: 'Coord3D_C16', family: 'depth', channels: 1, validBits: 16, bitsPerPixel: 16, packing: 'none', description: '16-bit depth/range value per pixel (e.g. RealSense "Z16", scaled by a depth unit).', aliases: ['Z16'] },
];

export function getPixelFormat(id: string): PixelFormat {
  const f = PIXEL_FORMATS.find((p) => p.id === id || p.aliases?.includes(id));
  if (!f) throw new Error(`Unknown pixel format: ${id}`);
  return f;
}

export interface FrameSizeOptions {
  /** Align each row (stride) up to a multiple of this many bytes. 1 = no padding. */
  rowAlignment?: number;
  /** Additional bytes per frame (chunk data, headers). */
  metadataBytes?: number;
}

export interface FrameSize {
  /** Bytes of actual pixel payload per row, rounded up to whole bytes. */
  rowBytes: number;
  /** Bytes between the starts of consecutive rows. */
  stride: number;
  paddingPerRow: number;
  /** Total bytes incl. padding and metadata. */
  totalBytes: number;
  /** Bytes with no padding/metadata: width × height × bpp / 8. */
  payloadBytes: number;
}

/** Bytes needed for one image row of `width` pixels at `bitsPerPixel`. */
export function rowBytes(width: number, bitsPerPixel: number): number {
  return Math.ceil((width * bitsPerPixel) / 8);
}

export function alignUp(value: number, alignment: number): number {
  if (alignment <= 1) return value;
  return Math.ceil(value / alignment) * alignment;
}

export function frameSize(width: number, height: number, bitsPerPixel: number, opts: FrameSizeOptions = {}): FrameSize {
  if (!(width > 0 && height > 0 && bitsPerPixel > 0)) throw new Error('width, height and bitsPerPixel must be > 0');
  const align = opts.rowAlignment ?? 1;
  const rb = rowBytes(width, bitsPerPixel);
  const stride = alignUp(rb, align);
  const payloadBytes = (width * height * bitsPerPixel) / 8;
  const totalBytes = (align > 1 ? stride * height : Math.ceil(payloadBytes)) + (opts.metadataBytes ?? 0);
  return { rowBytes: rb, stride, paddingPerRow: stride - rb, totalBytes, payloadBytes };
}

// ---------------------------------------------------------------------------
// Bit-packing codecs. All operate on plain sample arrays and Uint8Array bytes.
// ---------------------------------------------------------------------------

function checkRange(values: ArrayLike<number>, bits: number) {
  const max = 2 ** bits - 1;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (!Number.isInteger(v) || v < 0 || v > max) throw new Error(`Sample ${i} = ${v} out of range for ${bits}-bit`);
  }
}

/** Unpacked little-endian 16-bit container (Mono10/Mono12/Mono16/BayerRGxx). */
export function packLE16(values: ArrayLike<number>, bits = 16): Uint8Array {
  checkRange(values, bits);
  const out = new Uint8Array(values.length * 2);
  for (let i = 0; i < values.length; i++) {
    out[2 * i] = values[i] & 0xff;
    out[2 * i + 1] = (values[i] >> 8) & 0xff;
  }
  return out;
}

export function unpackLE16(bytes: Uint8Array, count: number, bits = 16): number[] {
  const mask = 2 ** bits - 1;
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push((bytes[2 * i] | (bytes[2 * i + 1] << 8)) & mask);
  return out;
}

/** PFNC "p" packing: contiguous LSB-first bit stream. */
export function packPfncLsb(values: ArrayLike<number>, bits: number): Uint8Array {
  checkRange(values, bits);
  const out = new Uint8Array(Math.ceil((values.length * bits) / 8));
  let bitPos = 0;
  for (let i = 0; i < values.length; i++) {
    for (let b = 0; b < bits; b++) {
      if ((values[i] >> b) & 1) out[bitPos >> 3] |= 1 << (bitPos & 7);
      bitPos++;
    }
  }
  return out;
}

export function unpackPfncLsb(bytes: Uint8Array, count: number, bits: number): number[] {
  const out: number[] = [];
  let bitPos = 0;
  for (let i = 0; i < count; i++) {
    let v = 0;
    for (let b = 0; b < bits; b++) {
      if ((bytes[bitPos >> 3] >> (bitPos & 7)) & 1) v |= 1 << b;
      bitPos++;
    }
    out.push(v);
  }
  return out;
}

/** MIPI CSI-2 RAW10: [P0>>2][P1>>2][P2>>2][P3>>2][P3lo P2lo P1lo P0lo]. Count must be a multiple of 4. */
export function packMipiRaw10(values: ArrayLike<number>): Uint8Array {
  checkRange(values, 10);
  if (values.length % 4) throw new Error('MIPI RAW10 requires a multiple of 4 pixels');
  const out = new Uint8Array((values.length / 4) * 5);
  for (let g = 0, o = 0; g < values.length; g += 4, o += 5) {
    let lsb = 0;
    for (let k = 0; k < 4; k++) {
      out[o + k] = values[g + k] >> 2;
      lsb |= (values[g + k] & 0x3) << (2 * k);
    }
    out[o + 4] = lsb;
  }
  return out;
}

export function unpackMipiRaw10(bytes: Uint8Array, count: number): number[] {
  const out: number[] = [];
  for (let g = 0, o = 0; g < count; g += 4, o += 5) {
    for (let k = 0; k < 4 && g + k < count; k++) out.push((bytes[o + k] << 2) | ((bytes[o + 4] >> (2 * k)) & 0x3));
  }
  return out;
}

/** MIPI CSI-2 RAW12: [P0>>4][P1>>4][P1lo<<4 | P0lo]. Count must be even. */
export function packMipiRaw12(values: ArrayLike<number>): Uint8Array {
  checkRange(values, 12);
  if (values.length % 2) throw new Error('MIPI RAW12 requires an even number of pixels');
  const out = new Uint8Array((values.length / 2) * 3);
  for (let g = 0, o = 0; g < values.length; g += 2, o += 3) {
    out[o] = values[g] >> 4;
    out[o + 1] = values[g + 1] >> 4;
    out[o + 2] = ((values[g + 1] & 0xf) << 4) | (values[g] & 0xf);
  }
  return out;
}

export function unpackMipiRaw12(bytes: Uint8Array, count: number): number[] {
  const out: number[] = [];
  for (let g = 0, o = 0; g < count; g += 2, o += 3) {
    out.push((bytes[o] << 4) | (bytes[o + 2] & 0xf));
    if (g + 1 < count) out.push((bytes[o + 1] << 4) | (bytes[o + 2] >> 4));
  }
  return out;
}

/** GigE Vision legacy Mono12Packed: [P0>>4][P1lo<<4 | P0lo][P1>>4]. */
export function packGigEMono12Packed(values: ArrayLike<number>): Uint8Array {
  checkRange(values, 12);
  if (values.length % 2) throw new Error('Mono12Packed requires an even number of pixels');
  const out = new Uint8Array((values.length / 2) * 3);
  for (let g = 0, o = 0; g < values.length; g += 2, o += 3) {
    out[o] = values[g] >> 4;
    out[o + 1] = ((values[g + 1] & 0xf) << 4) | (values[g] & 0xf);
    out[o + 2] = values[g + 1] >> 4;
  }
  return out;
}

export function unpackGigEMono12Packed(bytes: Uint8Array, count: number): number[] {
  const out: number[] = [];
  for (let g = 0, o = 0; g < count; g += 2, o += 3) {
    out.push((bytes[o] << 4) | (bytes[o + 1] & 0xf));
    if (g + 1 < count) out.push((bytes[o + 2] << 4) | (bytes[o + 1] >> 4));
  }
  return out;
}

/** Encode samples according to a catalogue format (single-sample-per-pixel formats). */
export function encodeSamples(formatId: string, values: number[]): Uint8Array {
  const f = getPixelFormat(formatId);
  if (f.packing === 'pfnc-lsb') return packPfncLsb(values, f.validBits);
  if (f.packing === 'mipi') return f.validBits === 10 ? packMipiRaw10(values) : packMipiRaw12(values);
  if (f.packing === 'gige-legacy') return packGigEMono12Packed(values);
  if (f.bitsPerPixel / f.channels === 16) return packLE16(values, f.validBits);
  if (f.bitsPerPixel / f.channels === 8) {
    checkRange(values, 8);
    return Uint8Array.from(values);
  }
  throw new Error(`encodeSamples does not support ${formatId}`);
}

export function decodeSamples(formatId: string, bytes: Uint8Array, count: number): number[] {
  const f = getPixelFormat(formatId);
  if (f.packing === 'pfnc-lsb') return unpackPfncLsb(bytes, count, f.validBits);
  if (f.packing === 'mipi') return f.validBits === 10 ? unpackMipiRaw10(bytes, count) : unpackMipiRaw12(bytes, count);
  if (f.packing === 'gige-legacy') return unpackGigEMono12Packed(bytes, count);
  if (f.bitsPerPixel / f.channels === 16) return unpackLE16(bytes, count, f.validBits);
  if (f.bitsPerPixel / f.channels === 8) return Array.from(bytes.slice(0, count));
  throw new Error(`decodeSamples does not support ${formatId}`);
}

export const toHex = (v: number, width = 2) => '0x' + v.toString(16).toUpperCase().padStart(width, '0');
export const toBin = (v: number, width = 8) => v.toString(2).padStart(width, '0');
