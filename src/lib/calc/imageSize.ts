import { frameSize, getPixelFormat } from '@/lib/pixelFormats';

export interface RawImageSizeInput {
  width: number;
  height: number;
  /** Pixel format id from the catalogue, or 'custom' with bitsPerPixel. */
  formatId: string;
  bitsPerPixel?: number;
  rowAlignment?: number;
  metadataBytes?: number;
}

export interface RawImageSizeResult {
  pixels: number;
  megapixels: number;
  bitsPerPixel: number;
  rowBytes: number;
  stride: number;
  paddingPerRow: number;
  payloadBytes: number;
  totalBytes: number;
}

/** Uncompressed frame size for a given pixel format, stride alignment and metadata. */
export function rawImageSize(i: RawImageSizeInput): RawImageSizeResult {
  if (!(i.width > 0 && i.height > 0)) throw new Error('Width and height must be > 0');
  const bpp = i.formatId === 'custom' ? i.bitsPerPixel ?? 0 : getPixelFormat(i.formatId).bitsPerPixel;
  if (!(bpp > 0)) throw new Error('Bits per pixel must be > 0');
  const f = frameSize(i.width, i.height, bpp, { rowAlignment: i.rowAlignment, metadataBytes: i.metadataBytes });
  const pixels = i.width * i.height;
  return { pixels, megapixels: pixels / 1e6, bitsPerPixel: bpp, ...f };
}
