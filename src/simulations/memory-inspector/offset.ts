import type { PixelFormat } from '@/lib/pixelFormats';
import type { Layout } from '@/lib/image/raw';

/** LaTeX string explaining the byte / bit address of pixel (x, y). */
export function offsetFormula(f: PixelFormat, l: Layout, x: number, y: number, w: number): string {
  const S = l.stride;
  if (f.bitsPerPixel % 8 === 0 && !l.continuous) {
    const B = f.bitsPerPixel / 8;
    const off = y * S + x * B;
    return `\\text{offset} = y\\cdot\\text{stride} + x\\cdot\\text{Bpp} = ${y}\\cdot${S} + ${x}\\cdot${B} = ${off}\\;\\;(\\text{bytes } ${off}\\ldots${off + B - 1})`;
  }
  const bits = f.validBits;
  if (f.packing === 'pfnc-lsb') {
    if (l.continuous) {
      const bit = (y * w + x) * bits;
      return `\\text{bit offset} = (y\\cdot W + x)\\cdot ${bits} = (${y}\\cdot${w} + ${x})\\cdot${bits} = ${bit} \\Rightarrow \\text{byte } ${Math.floor(bit / 8)},\\ \\text{bit } ${bit % 8}`;
    }
    const bit = x * bits;
    return `\\text{byte} = y\\cdot\\text{stride} + \\lfloor x\\cdot ${bits}/8 \\rfloor = ${y}\\cdot${S} + ${Math.floor(bit / 8)} = ${y * S + Math.floor(bit / 8)},\\ \\text{start bit } ${bit % 8}`;
  }
  if (f.packing === 'mipi' && bits === 10) {
    const g = y * S + 5 * Math.floor(x / 4);
    return `\\text{MSB byte} = y\\cdot\\text{stride} + 5\\lfloor x/4\\rfloor + (x \\bmod 4) = ${g + (x % 4)},\\quad \\text{LSB byte} = y\\cdot\\text{stride} + 5\\lfloor x/4\\rfloor + 4 = ${g + 4}\\ (\\text{bits } ${2 * (x % 4) + 1}{:}${2 * (x % 4)})`;
  }
  if (f.packing === 'mipi' && bits === 12) {
    const g = y * S + 3 * Math.floor(x / 2);
    return `\\text{MSB byte} = y\\cdot\\text{stride} + 3\\lfloor x/2\\rfloor + (x \\bmod 2) = ${g + (x % 2)},\\quad \\text{LSB nibble in byte } ${g + 2}\\ (\\text{bits } ${x % 2 ? '7{:}4' : '3{:}0'})`;
  }
  if (f.packing === 'gige-legacy') {
    const g = y * S + 3 * Math.floor(x / 2);
    return `\\text{MSB byte} = y\\cdot\\text{stride} + 3\\lfloor x/2\\rfloor + ${x % 2 ? 2 : 0} = ${g + (x % 2 ? 2 : 0)},\\quad \\text{LSB nibble in byte } ${g + 1}\\ (\\text{bits } ${x % 2 ? '7{:}4' : '3{:}0'})`;
  }
  return `\\text{bit offset} = (y\\cdot W + x)\\cdot ${f.bitsPerPixel}`;
}
