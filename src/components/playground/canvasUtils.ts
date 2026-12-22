/** Browser-only helpers (canvas / blobs). Pure maths lives in src/lib/image. */

export interface RGBAImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function imageToCanvas(img: RGBAImage): HTMLCanvasElement {
  const c = makeCanvas(img.width, img.height);
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
  return c;
}

export function drawToCanvas(canvas: HTMLCanvasElement | null, img: RGBAImage | null) {
  if (!canvas || !img) return;
  if (canvas.width !== img.width) canvas.width = img.width;
  if (canvas.height !== img.height) canvas.height = img.height;
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
}

/** Decode a File/Blob to RGBA, optionally downscaling to fit maxPixels (canvas smoothing). */
export async function decodeBlob(blob: Blob, maxPixels = Infinity): Promise<RGBAImage & { naturalWidth: number; naturalHeight: number }> {
  const bmp = await createImageBitmap(blob);
  const nw = bmp.width, nh = bmp.height;
  let w = nw, h = nh;
  if (nw * nh > maxPixels) {
    const s = Math.sqrt(maxPixels / (nw * nh));
    w = Math.max(1, Math.floor(nw * s));
    h = Math.max(1, Math.floor(nh * s));
  }
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const data = ctx.getImageData(0, 0, w, h).data;
  return { width: w, height: h, data, naturalWidth: nw, naturalHeight: nh };
}

/** Read only the natural size of an image file. */
export async function probeSize(blob: Blob): Promise<{ width: number; height: number }> {
  const bmp = await createImageBitmap(blob);
  const r = { width: bmp.width, height: bmp.height };
  bmp.close?.();
  return r;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
}

/** Encoding support: the browser falls back to PNG for unsupported types. */
export function supportsEncode(type: string): boolean {
  try {
    return makeCanvas(1, 1).toDataURL(type).startsWith(`data:${type}`);
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Convert mouse position over a CSS-scaled canvas to image pixel coordinates. */
export function eventToPixel(e: { clientX: number; clientY: number }, el: HTMLElement, w: number, h: number): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  const x = Math.floor(((e.clientX - r.left) / r.width) * w);
  const y = Math.floor(((e.clientY - r.top) / r.height) * h);
  return { x: Math.min(w - 1, Math.max(0, x)), y: Math.min(h - 1, Math.max(0, y)) };
}
