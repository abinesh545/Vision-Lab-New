import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learn';

const meta: ModuleMeta = {
  id: 'm12',
  number: 12,
  slug: 'formats-compression',
  title: 'Image Formats & Compression',
  summary:
    'Pixel formats (Mono, Bayer, RGB, YCbCr, depth) versus file formats (BMP, PNG, TIFF, JPEG, WebP), packing versus compression, and the internals of JPEG, PNG and TIFF — with guidance for inspection, metrology and archiving.',
  domain: 'data',
  difficulty: 'intermediate',
  estimatedMinutes: 90,
  prerequisites: ['m11'],
  related: ['m13', 'm16', 'm09', 'm10', 'm24'],
  keyFormulas: [
    {
      label: '2D DCT (8 × 8)',
      latex: String.raw`F(u,v) = \tfrac14 C(u)C(v)\sum_{x=0}^{7}\sum_{y=0}^{7} f(x,y)\cos\frac{(2x+1)u\pi}{16}\cos\frac{(2y+1)v\pi}{16}`,
    },
    { label: 'Quantisation', latex: String.raw`F_q(u,v) = \operatorname{round}\left(F(u,v)/Q(u,v)\right)` },
    { label: 'Paeth estimate', latex: String.raw`p = a + b - c` },
    { label: 'Compression ratio', latex: String.raw`\text{CR} = S_{\text{uncompressed}} / S_{\text{compressed}}`, calcId: 'compression-ratio' },
    { label: 'Space saving', latex: String.raw`(1 - S_c/S_u) \times 100\,\%`, calcId: 'compression-percentage' },
  ],
  calculators: ['compression-ratio', 'compression-percentage', 'jpeg-size-estimate', 'packed-vs-unpacked'],
  simulations: ['jpeg-dct', 'raw-decoder'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'ITU-T T.81 | ISO/IEC 10918-1 — JPEG baseline', url: 'https://www.w3.org/Graphics/JPEG/itu-t81.pdf', source: 'ITU-T (W3C mirror)' },
    { title: 'Portable Network Graphics (PNG) Specification (Third Edition)', url: 'https://www.w3.org/TR/png-3/', source: 'W3C' },
    { title: 'RFC 1951 — DEFLATE Compressed Data Format', url: 'https://www.rfc-editor.org/rfc/rfc1951', source: 'IETF' },
    { title: 'TIFF Revision 6.0', url: 'https://www.itu.int/itudoc/itu-t/com16/tiff-fx/docs/tiff6.pdf', source: 'Adobe (ITU mirror)' },
    { title: 'GenICam Pixel Format Naming Convention (PFNC)', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' },
    { title: 'WebP container and compression overview', url: 'https://developers.google.com/speed/webp', source: 'Google' },
  ],
  tags: ['pixel format', 'file format', 'JPEG', 'DCT', 'quantization', 'PNG', 'DEFLATE', 'Paeth', 'TIFF', 'WebP', 'lossless', 'lossy', 'bit packing'],
};

export default meta;
