import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';

const meta: ModuleMeta = {
  id: 'm08',
  number: 8,
  slug: 'bayer-cfa',
  title: 'Colour Filter Arrays & Bayer Image Formation',
  summary:
    'How a colour-blind silicon sensor becomes a colour camera: the Bayer CFA, its four phases, why each photosite measures only one colour, RAW Bayer formats in memory (packed and unpacked), and mono vs colour trade-offs for measurement.',
  domain: 'sensor',
  difficulty: 'intermediate',
  estimatedMinutes: 60,
  prerequisites: ['m06', 'm07'],
  related: ['m09', 'm10', 'm11', 'm13'],
  keyFormulas: [
    { label: 'Channel signal', latex: String.raw`S_c = \int \Phi(\lambda)\,T_c(\lambda)\,\eta(\lambda)\,d\lambda` },
    { label: 'Packed frame size', latex: String.raw`\text{bytes} = W \cdot H \cdot \frac{b}{8}`, calcId: 'packed-vs-unpacked' },
    { label: 'RGB24 after demosaic', latex: String.raw`\text{bytes}_{RGB8} = 3\,W H` },
  ],
  calculators: ['packed-vs-unpacked', 'raw-image-size'],
  simulations: ['bayer-demosaic'],
  quiz,
  flashcards: [
    { id: 'm08-f1', front: 'CFA', back: 'Colour filter array: one colour filter per photosite, above the photodiode and below the microlens.' },
    { id: 'm08-f2', front: 'Does a Bayer photosite measure RGB?', back: 'No. It measures one value through one filter. The other two colours are interpolated.' },
    { id: 'm08-f3', front: 'Bayer sample fractions', back: 'G 50 %, R 25 %, B 25 %.' },
    { id: 'm08-f4', front: 'Why two greens?', back: 'Green best approximates luminance, which human vision resolves most finely (Bayer, US 3,971,065).' },
    { id: 'm08-f5', front: 'PFNC BayerRG', back: 'First row starts R G → pattern RGGB.' },
    { id: 'm08-f6', front: 'Odd OffsetX on RGGB', back: 'Becomes GRBG.' },
    { id: 'm08-f7', front: 'Odd OffsetY on RGGB', back: 'Becomes GBRG.' },
    { id: 'm08-f8', front: 'BayerRG12p', back: 'PFNC packed, 2 px in 3 bytes, contiguous LSB-first bit stream (1.5 B/px).' },
    { id: 'm08-f9', front: 'MIPI RAW10', back: '4 bytes of 8 MSBs, then 1 byte with the four 2-bit LSB pairs. Not the same as BayerRG10p.' },
    { id: 'm08-f10', front: 'Bayer → RGB24 size', back: '×3 (1 B/px → 3 B/px) with no new measured information.' },
    { id: 'm08-f11', front: 'OpenCV classic Bayer naming', back: 'Named by the second row, second and third columns: PFNC BayerRG ↔ OpenCV COLOR_BayerBG2BGR.' },
    { id: 'm08-f12', front: 'Wrong Bayer phase symptom', back: 'Green/magenta cast with maze texture (one-pixel shift) or red/blue swap (diagonal shift).' },
    { id: 'm08-f13', front: 'Colour filters and NIR', back: 'R, G, B dyes are largely transparent in NIR → colour cameras use an IR-cut filter.' },
  ],
  exercises: [
    {
      id: 'm08-e1',
      title: 'Counting samples and bytes',
      difficulty: 'foundation',
      prompt:
        'A 1920 × 1200 RGGB sensor outputs BayerRG10p. (a) How many R, G and B samples per frame? (b) Frame size in bytes for BayerRG10p, BayerRG10 and after demosaicing to RGB8. (c) At 60 fps, what is the data rate for BayerRG10p vs RGB8?',
      hints: ['Total px = 2,304,000.', 'BayerRG10p = 1.25 B/px.'],
      solution: String.raw`(a) Total $1920 \times 1200 = 2{,}304{,}000$. G = 1,152,000; R = 576,000; B = 576,000.

(b) BayerRG10p: $2{,}304{,}000 \times 1.25 = 2{,}880{,}000$ B. BayerRG10 (16-bit containers): $\times 2 = 4{,}608{,}000$ B. RGB8: $\times 3 = 6{,}912{,}000$ B.

(c) BayerRG10p: $2{,}880{,}000 \times 60 = 172.8$ MB/s. RGB8: $6{,}912{,}000 \times 60 = 414.7$ MB/s (2.4× more, and 8-bit precision instead of 10-bit).`,
    },
    {
      id: 'm08-e2',
      title: 'Find the Bayer phase',
      difficulty: 'intermediate',
      prompt:
        'Looking at a saturated red object, a 2×2 RAW tile reads [[40, 180], [12, 38]] (row 0 then row 1). The camera reports BayerRG8. (a) What is the actual phase? (b) What ROI setting could explain the mismatch? (c) What colour cast would a demosaic with RGGB produce?',
      hints: ['The largest value under red light is the R site.', 'The two greens are on a diagonal.'],
      solution: String.raw`(a) Largest value 180 at (0,1) → R is at row 0, column 1. The diagonal partner of R is B at (1,0) = 12 (lowest, as expected under red light); greens at (0,0) = 40 and (1,1) = 38. Pattern: G R / B G = **GRBG**.

(b) An odd **OffsetX** (or a horizontal mirror) on an RGGB sensor gives GRBG while the camera still reports BayerRG8.

(c) Decoding GRBG as RGGB treats green sites as red/blue and the real R/B sites as green → a strong **green/magenta** error: the red object would appear largely green-tinted, with maze-like zipper texture at edges.`,
    },
    {
      id: 'm08-e3',
      title: 'Mono or colour for a gauging task',
      difficulty: 'intermediate',
      prompt:
        'A 5 MP camera must measure hole diameters on a black anodised part to ±0.02 mm under white LED light; a colour code on the part must also be read. Argue for a sensor choice and an illumination strategy.',
      hints: ['Consider sampling density, light efficiency and whether colour can be obtained by other means.'],
      solution: String.raw`For the gauging, a **mono** sensor is preferable: every pixel samples the edge (no interpolation bias), and it collects roughly 2–3× more electrons per pixel under white light (estimate), improving edge repeatability. Black anodised parts already return little light.

The colour code can often be read with the mono camera by **sequential coloured illumination** (e.g. red, green, blue LED flashes in three frames) or by a narrow-band light that maximises contrast of the specific colours. If true colour classification under arbitrary colours is required, use a second (colour) camera with a lower resolution, or accept the colour camera and perform gauging on the raw green sites with an explicit uncertainty evaluation.`,
    },
  ],
  references: [
    { title: 'US Patent 3,971,065 — Color imaging array (B. E. Bayer, Eastman Kodak, 1976)', url: 'https://patents.google.com/patent/US3971065A/en', source: 'USPTO / Google Patents' },
    { title: 'GenICam Pixel Format Naming Convention (PFNC) — downloads', url: 'https://www.emva.org/standards-technology/genicam/genicam-downloads/', source: 'EMVA / GenICam' },
    { title: 'OpenCV: Color conversions (Bayer naming)', url: 'https://docs.opencv.org/4.9.0/de/d25/imgproc_color_conversions.html', source: 'OpenCV' },
    { title: 'Baumer GAPI and OpenCV (Bayer pattern naming differences)', url: 'https://www.baumer.com/ca/en/service-support/technical-information-industrial-cameras/baumer-gapi-and-opencv/a/baumer-gapi-and-opencv', source: 'Baumer' },
    { title: 'MIPI CSI-2 specification overview', url: 'https://www.mipi.org/specifications/csi-2', source: 'MIPI Alliance' },
  ],
  tags: ['bayer', 'cfa', 'rggb', 'colour filter', 'raw', 'bayerrg8', 'bayerrg12p', 'mono vs colour', 'demosaic'],
};

export default meta;
