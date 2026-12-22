import { diffMapRGBA, psnrRGBA } from '@/lib/image/metrics';
import { canvasToBlob, decodeBlob, imageToCanvas, type RGBAImage } from './canvasUtils';

export type Codec = 'image/jpeg' | 'image/png' | 'image/webp';
export const CODEC_LABEL: Record<Codec, string> = { 'image/jpeg': 'JPEG', 'image/png': 'PNG', 'image/webp': 'WebP' };

export interface EncodeResult {
  codec: Codec;
  quality: number | null;
  bytes: number;
  decoded: RGBAImage;
  psnr: number;
  maxAbs: number;
  /** Actual MIME type produced (browsers silently fall back to PNG). */
  actualType: string;
}

/** Encode with the browser codec, decode it back and measure the error vs the source. */
export async function encodeAndMeasure(src: RGBAImage, codec: Codec, quality: number, canvas?: HTMLCanvasElement): Promise<EncodeResult> {
  const c = canvas ?? imageToCanvas(src);
  const lossy = codec !== 'image/png';
  const blob = await canvasToBlob(c, codec, lossy ? quality / 100 : undefined);
  if (!blob) throw new Error(`Encoding to ${codec} failed`);
  const dec = await decodeBlob(blob);
  const decoded = { width: dec.width, height: dec.height, data: dec.data };
  const { maxAbs } = diffMapRGBA(src.data, decoded.data, 1);
  return { codec, quality: lossy ? quality : null, bytes: blob.size, decoded, psnr: psnrRGBA(src.data, decoded.data), maxAbs, actualType: blob.type };
}
