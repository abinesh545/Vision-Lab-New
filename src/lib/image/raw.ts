/**
 * RAW buffer layout helpers built on the codecs in src/lib/pixelFormats.ts
 * (no packing is re-implemented here).
 *
 * Row layout convention used throughout VisionLab simulations:
 *  - row alignment > 1 or a byte-aligned row: every row starts at y·stride;
 *  - alignment 1 and a row that is not a whole number of bytes (e.g. 3 px of
 *    Mono10p = 30 bits): the frame is one continuous bit stream (PFNC style).
 */
import { alignUp, decodeSamples, encodeSamples, getPixelFormat, rowBytes, type PixelFormat } from '../pixelFormats';

export interface Layout {
  format: PixelFormat;
  samplesPerPixel: number;
  bitsPerSample: number;
  rowBytes: number;
  stride: number;
  continuous: boolean;
  totalBytes: number;
}

export function channelNames(f: PixelFormat): string[] {
  if (f.family === 'rgb') return f.channels === 4 ? ['R', 'G', 'B', 'A'] : ['R', 'G', 'B'];
  if (f.family === 'bgr') return ['B', 'G', 'R'];
  return ['V'];
}

/** Width restrictions imposed by packed group sizes. Returns an error message or null. */
export function widthError(formatId: string, width: number): string | null {
  const f = getPixelFormat(formatId);
  if (f.family === 'yuv') return `${formatId} (chroma-subsampled) is not supported by this decoder.`;
  if (f.packing === 'mipi' && f.validBits === 10 && width % 4) return 'MIPI RAW10 packs 4 pixels into 5 bytes: the line width must be a multiple of 4.';
  if (f.packing === 'mipi' && f.validBits === 12 && width % 2) return 'MIPI RAW12 packs 2 pixels into 3 bytes: the line width must be even.';
  if (f.packing === 'gige-legacy' && width % 2) return 'Mono12Packed packs 2 pixels into 3 bytes: the line width must be even.';
  return null;
}

/** stride: explicit bytes per row (0/undefined = derive from `alignment`). */
export function layoutFor(formatId: string, width: number, height: number, opts: { alignment?: number; stride?: number } = {}): Layout {
  const format = getPixelFormat(formatId);
  const spp = format.channels;
  const bps = format.bitsPerPixel / format.channels;
  const rb = rowBytes(width, format.bitsPerPixel);
  const byteAligned = (width * format.bitsPerPixel) % 8 === 0;
  const align = opts.alignment ?? 1;
  let stride: number;
  let continuous = false;
  if (opts.stride && opts.stride > 0) stride = opts.stride;
  else if (align <= 1 && !byteAligned) {
    continuous = true;
    stride = rb;
  } else stride = alignUp(rb, align);
  const totalBytes = continuous ? Math.ceil((width * height * format.bitsPerPixel) / 8) : (height - 1) * stride + (opts.stride ? rb : stride);
  return { format, samplesPerPixel: spp, bitsPerSample: bps, rowBytes: rb, stride, continuous, totalBytes };
}

/** Encode interleaved samples (memory channel order) into a padded frame buffer. */
export function encodeFrame(samples: number[], formatId: string, width: number, height: number, alignment = 1): { bytes: Uint8Array; layout: Layout } {
  const layout = layoutFor(formatId, width, height, { alignment });
  const spp = layout.samplesPerPixel;
  if (layout.continuous) return { bytes: encodeSamples(formatId, samples), layout };
  const bytes = new Uint8Array(layout.stride * height);
  for (let y = 0; y < height; y++) {
    const row = encodeSamples(formatId, samples.slice(y * width * spp, (y + 1) * width * spp));
    bytes.set(row, y * layout.stride);
  }
  return { bytes, layout };
}

export interface DecodeResult {
  samples: number[] | null;
  layout: Layout | null;
  errors: string[];
  warnings: string[];
}

export function decodeFrame(bytes: Uint8Array, formatId: string, width: number, height: number, stride = 0): DecodeResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!(width > 0 && height > 0)) return { samples: null, layout: null, errors: ['Width and height must be ≥ 1.'], warnings };
  const we = widthError(formatId, width);
  if (we) return { samples: null, layout: null, errors: [we], warnings };
  const layout = layoutFor(formatId, width, height, { stride });
  if (stride > 0 && stride < layout.rowBytes) errors.push(`Stride ${stride} B is smaller than one row of pixel data (${layout.rowBytes} B).`);
  if (bytes.length < layout.totalBytes) errors.push(`Buffer too short: ${bytes.length} B given, ${layout.totalBytes} B required for ${width}×${height} ${formatId}${layout.continuous ? ' (continuous bit stream)' : ` with stride ${layout.stride} B`}.`);
  if (errors.length) return { samples: null, layout, errors, warnings };
  if (bytes.length > layout.totalBytes) warnings.push(`${bytes.length - layout.totalBytes} trailing byte(s) ignored.`);
  const spp = layout.samplesPerPixel;
  let samples: number[];
  if (layout.continuous) samples = decodeSamples(formatId, bytes, width * height * spp);
  else {
    samples = [];
    for (let y = 0; y < height; y++) samples.push(...decodeSamples(formatId, bytes.subarray(y * layout.stride, y * layout.stride + layout.rowBytes), width * spp));
  }
  return { samples, layout, errors, warnings };
}

/** Parse "0A ff 0x12, 7f" style hex text into bytes. */
export function parseHex(text: string): { bytes: Uint8Array; error: string | null } {
  const tokens = text.replace(/0x/gi, ' ').split(/[\s,;:]+/).filter(Boolean);
  const out: number[] = [];
  for (const t of tokens) {
    if (!/^[0-9a-f]+$/i.test(t)) return { bytes: new Uint8Array(out), error: `Invalid hex token "${t}".` };
    if (t.length % 2) return { bytes: new Uint8Array(out), error: `Token "${t}" has an odd number of hex digits.` };
    for (let i = 0; i < t.length; i += 2) out.push(parseInt(t.slice(i, i + 2), 16));
  }
  return { bytes: Uint8Array.from(out), error: null };
}

export function formatHex(bytes: Uint8Array, perLine = 16): string {
  const lines: string[] = [];
  for (let i = 0; i < bytes.length; i += perLine)
    lines.push(Array.from(bytes.subarray(i, i + perLine), (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' '));
  return lines.join('\n');
}

/** Owner of one bit: sample index s (−1 = padding) and its bit b (−1 = unused container bit of s). */
export interface BitOwner {
  s: number;
  b: number;
}

/**
 * For every bit of the encoded frame, which sample bit it stores. Found by
 * probing the real codec with one bit set at a time, so it always matches
 * encodeFrame / pixelFormats exactly. Result: bytes × 8 bits (bit 0 = LSB).
 */
export function bitOwnership(formatId: string, width: number, height: number, alignment = 1): BitOwner[][] {
  const { layout } = encodeFrame(new Array(width * height * getPixelFormat(formatId).channels).fill(0), formatId, width, height, alignment);
  const nSamples = width * height * layout.samplesPerPixel;
  const total = layout.continuous ? layout.totalBytes : layout.stride * height;
  const map: BitOwner[][] = Array.from({ length: total }, () => Array.from({ length: 8 }, () => ({ s: -1, b: -1 })));
  const zero = new Array(nSamples).fill(0);
  const valid = layout.format.validBits;
  for (let s = 0; s < nSamples; s++) {
    for (let b = 0; b < valid; b++) {
      zero[s] = 1 << b;
      const { bytes } = encodeFrame(zero, formatId, width, height, alignment);
      for (let i = 0; i < bytes.length; i++) {
        if (!bytes[i]) continue;
        for (let k = 0; k < 8; k++) if ((bytes[i] >> k) & 1) map[i][k] = { s, b };
      }
    }
    zero[s] = 0;
  }
  // In unpacked containers (e.g. 12 bits in 16) the spare high bits still belong to the sample.
  if (layout.format.packing === 'none') {
    for (const byte of map) {
      const owner = byte.find((o) => o.s >= 0);
      if (owner) for (const o of byte) if (o.s < 0) o.s = owner.s;
    }
  }
  return map;
}
