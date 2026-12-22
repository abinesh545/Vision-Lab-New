import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm12-f1', front: 'Pixel format vs file format', back: 'Sample encoding in a buffer (no header) vs a container with header, metadata and optional compression.' },
  { id: 'm12-f2', front: 'Bit packing vs compression', back: 'Packing removes unused container bits, fixed size, lossless. Compression removes statistical redundancy, variable size, may be lossy.' },
  { id: 'm12-f3', front: 'Lossless vs lossy', back: 'Lossless: decoded data bit-identical. Lossy: an approximation (JPEG, lossy WebP).' },
  { id: 'm12-f4', front: 'JPEG pipeline', back: 'RGB→YCbCr → chroma subsampling → 8×8 blocks, level shift → DCT → quantisation → zig-zag → RLE + Huffman.' },
  { id: 'm12-f5', front: '2D DCT (8×8)', back: '$F(u,v) = \\tfrac14 C(u)C(v)\\sum_{x,y} f(x,y)\\cos\\frac{(2x+1)u\\pi}{16}\\cos\\frac{(2y+1)v\\pi}{16}$, $C(0)=1/\\sqrt2$.' },
  { id: 'm12-f6', front: 'libjpeg quality scaling', back: 'Q < 50: scale = 5000/Q; Q ≥ 50: scale = 200 − 2Q (%). Table entry = (base·scale + 50)/100, clamped to 1…255.' },
  { id: 'm12-f7', front: 'JPEG artefacts', back: 'Blocking (8×8 grid), ringing near edges, colour bleeding from chroma subsampling.' },
  { id: 'm12-f8', front: 'PNG filter types', back: '0 None, 1 Sub, 2 Up, 3 Average, 4 Paeth — chosen per row.' },
  { id: 'm12-f9', front: 'Paeth predictor', back: 'p = a + b − c; return the neighbour (a, b, c, ties in that order) with the smallest |p − neighbour|.' },
  { id: 'm12-f10', front: 'DEFLATE', back: 'LZ77 (distance, length back-references) + Huffman coding (RFC 1951).' },
  { id: 'm12-f11', front: 'TIFF strengths', back: 'Tags, 1–32-bit integer and float samples, multi-page (IFDs), LZW/Deflate/PackBits/JPEG compression, BigTIFF > 4 GiB.' },
  { id: 'm12-f12', front: 'Format for metrology archives', back: 'Raw buffers with a descriptor, 16-bit PNG or TIFF — never JPEG.' },
  { id: 'm12-f13', front: 'BayerRG12p vs BayerRG12', back: '1.5 B/px packed vs 2 B/px in a 16-bit container; same information.' },
  { id: 'm12-f14', front: 'Depth Z16 / Coord3D_C16', back: '16-bit unsigned range per pixel, scaled by a depth unit (e.g. 1 mm); 0 often means invalid.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm12-e1',
    title: 'DC coefficient and quantisation',
    difficulty: 'intermediate',
    prompt:
      'An 8 × 8 luminance block is uniform at value 140. Compute F(0,0) after the level shift, the quantised value at quality 50 (Q = 16) and at quality 75 (Q = 8), and the reconstructed pixel value.',
    hints: ['Level shift subtracts 128.', 'F(0,0) = 8 × mean of the shifted block.'],
    solution:
      'Shifted value = 12. $F(0,0) = \\tfrac14 \\cdot \\tfrac12 \\cdot 64 \\cdot 12 = 96$.\n\nQuality 50: $96/16 = 6$ → stored 6 → $\\hat F = 96$. Quality 75: $96/8 = 12$ → $\\hat F = 96$. Both reconstruct exactly: pixel = 96/8 + 128 = 140. A uniform block loses nothing; loss appears when AC coefficients are rounded, e.g. a DC of 100 at Q = 16 gives 6.25 → 6 → 96, i.e. a mean error of 0.5 grey level.',
  },
  {
    id: 'm12-e2',
    title: 'PNG filtering by hand',
    difficulty: 'intermediate',
    prompt: 'A row of a greyscale PNG reads 100, 102, 104, 106; the previous row reads 100, 101, 103, 105. Compute the Sub, Up and Paeth residuals for pixels 2–4 (use a = 0, c = 0 for the first pixel).',
    hints: ['Sub: x − a. Up: x − b. Paeth: x − PaethPredictor(a, b, c).'],
    solution:
      'Sub: 100, 2, 2, 2. Up: 0, 1, 1, 1.\n\nPaeth: pixel 1 (a=0,b=100,c=0): p=100 → b → residual 0. Pixel 2 (a=100,b=101,c=100): p=101, pa=1, pb=0 → b → 1. Pixel 3 (a=102,b=103,c=101): p=104, pa=2, pb=1, pc=3 → b → 1. Pixel 4 (a=104,b=105,c=103): p=106, pa=2, pb=1 → b → 1.\n\nResiduals cluster around small values, which DEFLATE codes compactly.',
  },
  {
    id: 'm12-e3',
    title: 'Select formats for a production cell',
    difficulty: 'foundation',
    prompt:
      'A cell measures gap widths to ±0.1 px, archives NG images for operators, and streams a live view to a remote HMI. Choose a pixel format and a file/stream format for each purpose and justify.',
    solution:
      'Measurement: `Mono12p` (or `Mono8` if 8 bits suffice) processed in memory, archived as 16-bit PNG/TIFF or raw + descriptor — lossless, no edge shifts.\n\nNG archive for humans: JPEG quality ≈ 90 (or WebP) of the full frame plus a lossless crop of the defect region for re-analysis.\n\nLive view: downscaled JPEG/MJPEG or H.264 — latency and bandwidth matter, not fidelity.\n\nNever feed the JPEG back into the measurement algorithm.',
  },
];
