import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';

const meta: ModuleMeta = {
  id: 'm09',
  number: 9,
  slug: 'isp-demosaicing',
  title: 'Image Signal Processor & Demosaicing',
  summary:
    'From RAW Bayer to RGB: black level, defect and shading correction, white balance, demosaicing (bilinear, Hamilton–Adams, Malvar–He–Cutler), colour matrix, gamma, noise reduction and sharpening — and why measurement pipelines often bypass most of it.',
  domain: 'sensor',
  difficulty: 'advanced',
  estimatedMinutes: 80,
  prerequisites: ['m07', 'm08'],
  related: ['m10', 'm12', 'm15', 'm17', 'm24'],
  keyFormulas: [
    { label: 'Bilinear G kernel', latex: String.raw`K_G = \tfrac14\begin{bmatrix}0&1&0\\1&4&1\\0&1&0\end{bmatrix}` },
    { label: 'Bilinear R/B kernel', latex: String.raw`K_{R,B} = \tfrac14\begin{bmatrix}1&2&1\\2&4&2\\1&2&1\end{bmatrix}` },
    { label: 'Malvar G at R', latex: String.raw`\hat G = \hat G_{bil} + \tfrac12\left(R_0 - \tfrac14\sum R_{\pm2}\right)` },
    { label: 'sRGB encoding', latex: String.raw`V = 1.055\,L^{1/2.4} - 0.055\quad (L > 0.0031308)` },
    { label: 'Unsharp mask', latex: String.raw`y = x + k\,(x - \mathrm{blur}(x))` },
  ],
  calculators: ['camera-bandwidth'],
  simulations: ['isp-pipeline', 'bayer-demosaic'],
  quiz,
  flashcards: [
    { id: 'm09-f1', front: 'Canonical ISP order', back: 'Black level → defects → shading → white balance → demosaic → CCM → NR → gamma → sharpen → output.' },
    { id: 'm09-f2', front: 'Bilinear G at R/B', back: 'Mean of the four N/S/E/W green neighbours.' },
    { id: 'm09-f3', front: 'Bilinear R at B (or B at R)', back: 'Mean of the four diagonal neighbours.' },
    { id: 'm09-f4', front: 'Bilinear R at Gr (R row)', back: 'Mean of left and right R neighbours; B from up and down.' },
    { id: 'm09-f5', front: 'Hamilton–Adams', back: 'Edge-directed: gradient + Laplacian classifier per direction; interpolate along the smaller one (US 5,629,734).' },
    { id: 'm09-f6', front: 'Malvar–He–Cutler gains', back: 'α = 1/2 (G at R/B), β = 5/8 (R/B at G), γ = 3/4 (R at B / B at R), 5×5 kernels.' },
    { id: 'm09-f7', front: 'Zipper artefact', back: 'Alternating bright/dark pixels along edges from interpolating across them.' },
    { id: 'm09-f8', front: 'False colour', back: 'Colour fringes where channels are interpolated from different sides of an edge.' },
    { id: 'm09-f9', front: 'Grey-world white balance', back: 'g_R = mean(G)/mean(R), g_B = mean(G)/mean(B).' },
    { id: 'm09-f10', front: 'CCM', back: '3×3 matrix: white-balanced linear sensor RGB → linear standard RGB; rows sum to 1; amplifies noise.' },
    { id: 'm09-f11', front: 'sRGB OETF', back: 'V = 12.92L (L ≤ 0.0031308), else 1.055L^(1/2.4) − 0.055.' },
    { id: 'm09-f12', front: 'Why keep linear data for measurement', back: 'Averaging, thresholds, flat-field and photometric methods assume values ∝ light.' },
    { id: 'm09-f13', front: 'Line buffers', back: 'A k×k streaming kernel needs k − 1 stored lines.' },
    { id: 'm09-f14', front: 'RAW vs RGB bandwidth', back: 'BayerRG8 1 B/px vs RGB24 3 B/px → sending RAW saves 3×.' },
  ],
  exercises: [
    {
      id: 'm09-e1',
      title: 'Bilinear demosaic by hand',
      difficulty: 'intermediate',
      prompt:
        'RGGB mosaic, 8-bit, black-level corrected. Around a B site at (3,3): G_N = 120, G_S = 124, G_E = 118, G_W = 122; diagonal R neighbours 200, 204, 196, 200; B(3,3) = 60. Compute the bilinear RGB at (3,3). Then apply white-balance gains g_R = 0.8, g_B = 2.0.',
      hints: ['At a B site, G from the four direct neighbours, R from the four diagonals.'],
      solution: String.raw`$\hat G = (120 + 124 + 118 + 122)/4 = 484/4 = 121$. $\hat R = (200 + 204 + 196 + 200)/4 = 800/4 = 200$. B = 60 (measured).

RGB = (200, 121, 60). After WB: R = 0.8 × 200 = 160, G = 121, B = 2.0 × 60 = 120 → (160, 121, 120), a muted orange-red. Note only B was measured at this site; R and G are estimates.`,
    },
    {
      id: 'm09-e2',
      title: 'Hamilton–Adams direction choice',
      difficulty: 'advanced',
      prompt:
        'At an R site R0 = 100. Horizontal: G_W = 50, G_E = 52, R_WW = 98, R_EE = 102. Vertical: G_N = 50, G_S = 150, R_NN = 20, R_SS = 180. Compute ΔH, ΔV and the Hamilton–Adams green estimate. Compare with bilinear.',
      hints: ['ΔH = |G_W − G_E| + |2R0 − R_WW − R_EE|.'],
      solution: String.raw`$\Delta H = |50 - 52| + |200 - 98 - 102| = 2 + 0 = 2$.
$\Delta V = |50 - 150| + |200 - 20 - 180| = 100 + 0 = 100$.
$\Delta H < \Delta V$ → horizontal: $\hat G = (50 + 52)/2 + (200 - 98 - 102)/4 = 51 + 0 = 51$.

Bilinear: $(50 + 52 + 50 + 150)/4 = 75.5$ — it averages across a strong vertical intensity change (a horizontal edge), producing a value belonging to neither side → zipper/false colour. Hamilton–Adams stays on the edge (51).`,
    },
    {
      id: 'm09-e3',
      title: 'Planning a camera-side vs host-side pipeline',
      difficulty: 'intermediate',
      prompt:
        'A 2448 × 2048 colour camera on a single GigE Vision link (assume ≈ 115 MB/s usable) must run as fast as possible. Compute the maximum frame rate for BayerRG8, BayerRG12p, YUV422 (2 B/px) and RGB8. Which would you choose for (a) colour sorting at max speed and (b) accurate colour measurement?',
      hints: ['fps = bandwidth / frame bytes.'],
      solution: String.raw`Pixels = 5,013,504.
* BayerRG8: 5.01 MB → $115/5.0135 = 22.9$ fps.
* BayerRG12p: 7.52 MB → $15.3$ fps.
* YUV422: 10.03 MB → $11.5$ fps.
* RGB8: 15.04 MB → $7.6$ fps.

(a) Sorting: BayerRG8 and demosaic on the host (GPU/SIMD) → ≈ 22.9 fps, 3× the RGB8 rate.
(b) Colour measurement: BayerRG12p (linear, 12-bit, black level and WB under your control) at ≈ 15 fps; perform a calibrated host pipeline (black level, WB from grey card, CCM from colour chart, no gamma).`,
    },
  ],
  references: [
    { title: 'Malvar, He, Cutler — High-quality linear interpolation for demosaicing of Bayer-patterned color images (ICASSP 2004)', url: 'https://www.microsoft.com/en-us/research/publication/high-quality-linear-interpolation-for-demosaicing-of-bayer-patterned-color-images/', source: 'Microsoft Research / IEEE' },
    { title: 'US Patent 5,629,734 — Adaptive color plan interpolation in single sensor color electronic camera (Hamilton & Adams, Kodak)', url: 'https://patents.google.com/patent/US5629734A/en', source: 'Google Patents' },
    { title: 'IEC 61966-2-1 — Default RGB colour space sRGB', url: 'https://webstore.iec.ch/en/publication/6169', source: 'IEC' },
    { title: 'OpenCV: Color conversions (Bayer → RGB demosaicing)', url: 'https://docs.opencv.org/4.9.0/de/d25/imgproc_color_conversions.html', source: 'OpenCV' },
    { title: 'EMVA Standard 1288, Release 4.0 Linear', url: 'https://www.emva.org/wp-content/uploads/EMVA1288Linear_4.0Release.pdf', source: 'EMVA' },
  ],
  tags: ['isp', 'demosaicing', 'bilinear', 'malvar', 'hamilton-adams', 'white balance', 'ccm', 'gamma', 'srgb', 'sharpening', 'fpga'],
};

export default meta;
