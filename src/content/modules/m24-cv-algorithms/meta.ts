import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { exercises, flashcards } from './learning';

const meta: ModuleMeta = {
  id: 'm24',
  number: 24,
  slug: 'cv-algorithms',
  title: 'Computer Vision & Measurement Algorithms',
  summary:
    'OpenCV fundamentals, filtering, thresholding (Otsu, adaptive), Sobel/Canny edges, morphology, contours, blobs, template and shape matching, sub-pixel edges, least-squares and RANSAC fitting, Zhang calibration, homography, pixel-to-world conversion and measurement system analysis.',
  domain: 'software',
  difficulty: 'advanced',
  estimatedMinutes: 120,
  prerequisites: ['m05', 'm13', 'm23'],
  related: ['m03', 'm20', 'm25', 'm09'],
  keyFormulas: [
    { label: 'Pixel to mm scale', latex: String.raw`s = \frac{\text{FOV}}{N_{px}},\quad L_{mm} = L_{px}\,s`, calcId: 'pixel-to-mm' },
    { label: 'Otsu between-class variance', latex: String.raw`\sigma_B^2(t) = \omega_0\omega_1(\mu_0-\mu_1)^2` },
    { label: 'Gaussian kernel', latex: String.raw`G_\sigma(x,y) = \frac{1}{2\pi\sigma^2}e^{-\frac{x^2+y^2}{2\sigma^2}}` },
    { label: 'Parabolic sub-pixel peak', latex: String.raw`\delta = \frac{g_{-1}-g_{+1}}{2(g_{-1}-2g_0+g_{+1})}` },
    { label: 'RANSAC iterations', latex: String.raw`N = \frac{\log(1-p)}{\log(1-w^s)}` },
    { label: 'Type-1 capability', latex: String.raw`C_g = \frac{0.2\,T}{6s},\quad C_{gk} = \frac{0.1\,T-|\bar x - x_{ref}|}{3s}` },
  ],
  calculators: ['pixel-to-mm', 'spatial-sampling', 'uncertainty-budget'],
  simulations: ['optical-bench'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'OpenCV documentation (imgproc, calib3d)', url: 'https://docs.opencv.org/4.x/', source: 'OpenCV' },
    { title: 'Z. Zhang — A Flexible New Technique for Camera Calibration (IEEE TPAMI, 2000)', url: 'https://doi.org/10.1109/34.888718', source: 'IEEE / Microsoft Research' },
    { title: 'S. Suzuki, K. Abe — Topological structural analysis of digitized binary images by border following (CVGIP, 1985)', url: 'https://doi.org/10.1016/0734-189X(85)90016-7', source: 'Elsevier' },
    { title: 'J. Canny — A Computational Approach to Edge Detection (IEEE TPAMI, 1986)', url: 'https://doi.org/10.1109/TPAMI.1986.4767851', source: 'IEEE' },
    { title: 'N. Otsu — A Threshold Selection Method from Gray-Level Histograms (IEEE TSMC, 1979)', url: 'https://doi.org/10.1109/TSMC.1979.4310076', source: 'IEEE' },
    { title: 'M. A. Fischler, R. C. Bolles — Random Sample Consensus (CACM, 1981)', url: 'https://doi.org/10.1145/358669.358692', source: 'ACM' },
    { title: 'S. Ghosal, R. Mehrotra — Orthogonal moment operators for subpixel edge detection (Pattern Recognition, 1993)', url: 'https://doi.org/10.1016/0031-3203(93)90097-O', source: 'Elsevier' },
    { title: 'AIAG Measurement Systems Analysis (MSA) Reference Manual, 4th ed.', url: 'https://www.aiag.org/quality/automotive-core-tools/msa', source: 'AIAG' },
  ],
  tags: ['OpenCV', 'Mat', 'Gaussian', 'median', 'Otsu', 'Canny', 'Sobel', 'morphology', 'contours', 'blob', 'template matching', 'subpixel', 'RANSAC', 'calibration', 'homography', 'gauge R&R'],
};

export default meta;
