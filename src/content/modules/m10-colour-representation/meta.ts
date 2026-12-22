import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';

const meta: ModuleMeta = {
  id: 'm10',
  number: 10,
  slug: 'colour-representation',
  title: 'Digital Colour Representation',
  summary:
    'RGB vs BGR, grayscale and binary images, luma vs luminance, BT.601/BT.709 conversions, YCbCr ranges, chroma subsampling, planar vs interleaved layouts (NV12, I420, YUYV), and why a colour camera’s Mono8 is not a monochrome sensor.',
  domain: 'sensor',
  difficulty: 'intermediate',
  estimatedMinutes: 60,
  prerequisites: ['m08', 'm09'],
  related: ['m11', 'm12', 'm13', 'm23', 'm24'],
  keyFormulas: [
    { label: 'BT.601 luma', latex: String.raw`Y' = 0.299R' + 0.587G' + 0.114B'` },
    { label: 'BT.709 luma/luminance weights', latex: String.raw`Y = 0.2126R + 0.7152G + 0.0722B` },
    { label: 'BT.601 limited-range Y′', latex: String.raw`Y' = 16 + 219\,E'_Y` },
    { label: 'BT.601 limited-range Cb', latex: String.raw`C_b = 128 + 224\,\frac{B' - E'_Y}{1.772}` },
    { label: 'BT.601 limited-range Cr', latex: String.raw`C_r = 128 + 224\,\frac{R' - E'_Y}{1.402}` },
  ],
  calculators: ['raw-image-size', 'mp-to-mb'],
  simulations: ['isp-pipeline', 'memory-inspector'],
  quiz,
  flashcards: [
    { id: 'm10-f1', front: 'RGB24 vs BGR24', back: 'Both 3 B/px; byte order R,G,B vs B,G,R. OpenCV uses BGR.' },
    { id: 'm10-f2', front: 'Luma vs luminance', back: 'Luma Y′ from gamma-encoded R′G′B′; luminance Y from linear RGB.' },
    { id: 'm10-f3', front: 'BT.601 gray weights', back: '0.299, 0.587, 0.114 (OpenCV BGR2GRAY, JPEG).' },
    { id: 'm10-f4', front: 'BT.709 weights', back: '0.2126, 0.7152, 0.0722 (HD, sRGB primaries).' },
    { id: 'm10-f5', front: 'Limited (studio) range 8-bit', back: 'Y′ 16–235, Cb/Cr 16–240, neutral chroma 128.' },
    { id: 'm10-f6', front: 'Full range', back: 'All components 0–255 (JFIF, many webcams, OpenCV YCrCb).' },
    { id: 'm10-f7', front: '4:2:2 bytes/pixel (8-bit)', back: '2 B/px — Cb/Cr shared by horizontal pixel pairs.' },
    { id: 'm10-f8', front: '4:2:0 bytes/pixel (8-bit)', back: '1.5 B/px — Cb/Cr shared by 2×2 blocks.' },
    { id: 'm10-f9', front: 'NV12', back: 'Semi-planar 4:2:0: Y plane, then interleaved U,V plane (NV21: V,U).' },
    { id: 'm10-f10', front: 'I420 vs YV12', back: 'Both planar 4:2:0: I420 = Y,U,V planes; YV12 = Y,V,U planes.' },
    { id: 'm10-f11', front: 'YUYV vs UYVY', back: 'Interleaved 4:2:2: Y0 U0 Y1 V0 vs U0 Y0 V0 Y1.' },
    { id: 'm10-f12', front: 'Washed-out video', back: 'Limited-range data shown as full range.' },
    { id: 'm10-f13', front: 'Colour camera Mono8', back: 'Computed from interpolated RGB (or binned) — fewer photons, lower true resolution, no NIR vs native mono.' },
    { id: 'm10-f14', front: 'RGB48', back: '16 bits per channel, 6 B/px; used for linear, high-precision colour.' },
  ],
  exercises: [
    {
      id: 'm10-e1',
      title: 'Full-range YCbCr round trip',
      difficulty: 'intermediate',
      prompt:
        'Convert (R, G, B) = (50, 200, 100) to full-range (JFIF) BT.601 Y′CbCr, rounding to integers. Then convert back with R = Y′ + 1.402(Cr − 128), G = Y′ − 0.344136(Cb − 128) − 0.714136(Cr − 128), B = Y′ + 1.772(Cb − 128) and report the round-trip error.',
      hints: ['Y′ = 0.299R + 0.587G + 0.114B.'],
      solution: String.raw`$Y' = 0.299(50) + 0.587(200) + 0.114(100) = 14.95 + 117.4 + 11.4 = 143.75$ → **144**.
$C_b = 128 + (100 - 143.75)/1.772 = 128 - 24.69 = 103.31$ → **103**.
$C_r = 128 + (50 - 143.75)/1.402 = 128 - 66.87 = 61.13$ → **61**.

Back: $R = 144 + 1.402(-67) = 144 - 93.93 = 50.07$ → 50. $G = 144 - 0.344136(-25) - 0.714136(-67) = 144 + 8.60 + 47.85 = 200.45$ → 200. $B = 144 + 1.772(-25) = 144 - 44.30 = 99.70$ → 100.

Round-trip error 0 after rounding here; in general ±1 code errors occur from integer rounding of Y′CbCr.`,
    },
    {
      id: 'm10-e2',
      title: 'Sizing and indexing NV12 and YUYV buffers',
      difficulty: 'intermediate',
      prompt:
        'A 1280 × 720 camera streams NV12 and, in another mode, YUYV. (a) Frame sizes? (b) At 30 fps, data rates? (c) In NV12, at which byte offset is the V sample for pixel (x = 101, y = 51), assuming no row padding?',
      hints: ['NV12 = 1.5 B/px; YUYV = 2 B/px.', 'UV plane starts after W·H bytes; each UV row has W bytes.'],
      solution: String.raw`(a) Pixels $1280 \times 720 = 921{,}600$. NV12: $\times 1.5 = 1{,}382{,}400$ B. YUYV: $\times 2 = 1{,}843{,}200$ B.

(b) NV12: $1{,}382{,}400 \times 30 = 41.47$ MB/s. YUYV: $55.30$ MB/s.

(c) UV plane offset = 921,600. Chroma row $\lfloor 51/2 \rfloor = 25$, chroma column pair $\lfloor 101/2 \rfloor = 50$ → U at $921{,}600 + 25 \times 1280 + 2 \times 50 = 921{,}600 + 32{,}000 + 100 = 953{,}700$; **V at 953,701**.`,
    },
    {
      id: 'm10-e3',
      title: 'Choosing a grey conversion for an inspection threshold',
      difficulty: 'advanced',
      prompt:
        'A threshold of 120 was tuned in a prototype using OpenCV COLOR_BGR2GRAY on sRGB images. The production software uses BT.709 weights. A critical feature pixel has (R, G, B) = (200, 100, 50). Will it be classified the same way? Propose a robust fix.',
      hints: ['Compute BT.601 and BT.709 gray values.'],
      solution: String.raw`BT.601 (prototype): $0.299(200) + 0.587(100) + 0.114(50) = 124.2$ → above 120 → "bright".
BT.709 (production): $0.2126(200) + 0.7152(100) + 0.0722(50) = 117.65$ → below 120 → "dark". **Classification flips.**

Fixes: (1) use the identical conversion everywhere (document it as part of the algorithm spec); (2) better, threshold on a quantity tied to physics — e.g. linear data from the camera (gamma 1.0) and a single channel or calibrated luminance; (3) best for a grey-level task, use a monochrome camera with controlled illumination. Re-validate the threshold with production data.`,
    },
  ],
  references: [
    { title: 'ITU-R BT.601 — Studio encoding parameters of digital television', url: 'https://www.itu.int/rec/R-REC-BT.601', source: 'ITU-R' },
    { title: 'ITU-R BT.709 — Parameter values for the HDTV standards', url: 'https://www.itu.int/rec/R-REC-BT.709', source: 'ITU-R' },
    { title: 'IEC 61966-2-1 — Default RGB colour space sRGB', url: 'https://webstore.iec.ch/en/publication/6169', source: 'IEC' },
    { title: 'OpenCV: Color conversions (RGB↔GRAY, RGB↔YCrCb)', url: 'https://docs.opencv.org/4.9.0/de/d25/imgproc_color_conversions.html', source: 'OpenCV' },
    { title: 'GenICam Pixel Format Naming Convention (PFNC) — downloads', url: 'https://www.emva.org/standards-technology/genicam/genicam-downloads/', source: 'EMVA / GenICam' },
  ],
  tags: ['rgb', 'bgr', 'grayscale', 'yuv', 'ycbcr', 'bt.601', 'bt.709', 'chroma subsampling', 'nv12', 'i420', 'yuyv', 'luma'],
};

export default meta;
