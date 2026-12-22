import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { flashcards } from './flashcards';
import { exercises } from './exercises';

const meta: ModuleMeta = {
  id: 'm03',
  number: 3,
  slug: 'lens-optics',
  title: 'Lens Optics & Internal Mechanism',
  summary:
    'How lenses form images: refraction, thin- and thick-lens models, focusing mechanisms, aperture and F-number, depth of field, diffraction, MTF and Nyquist, aberrations, distortion (Brown–Conrady), vignetting and telecentric lenses.',
  domain: 'optics',
  difficulty: 'intermediate',
  estimatedMinutes: 110,
  prerequisites: ['m01'],
  related: ['m02', 'm04', 'm05', 'm06', 'm24'],
  keyFormulas: [
    { label: 'Thin-lens equation (real-is-positive)', latex: String.raw`\frac{1}{f} = \frac{1}{u} + \frac{1}{v}`, calcId: 'focal-length' },
    { label: 'Magnification', latex: String.raw`m = \frac{v}{u} = \frac{h'}{h}`, calcId: 'magnification' },
    { label: "Newton's form", latex: String.raw`x\,x' = f^2` },
    { label: "Lensmaker's equation", latex: String.raw`\frac{1}{f} = (n-1)\left(\frac{1}{R_1} - \frac{1}{R_2}\right)` },
    { label: 'F-number', latex: String.raw`N = \frac{f}{D}` },
    { label: 'Working F-number', latex: String.raw`N_w \approx N(1+m)` },
    { label: 'Depth of field', latex: String.raw`\mathrm{DOF} \approx \frac{2Nc(1+m)}{m^2}` },
    { label: 'Airy disk diameter', latex: String.raw`d_{Airy} = 2.44\,\lambda N_w` },
    { label: 'Diffraction cut-off', latex: String.raw`\nu_c = \frac{1}{\lambda N_w}` },
    { label: 'Sensor Nyquist frequency', latex: String.raw`\nu_{Ny} = \frac{1}{2p}`, calcId: 'spatial-sampling' },
    { label: 'Natural vignetting', latex: String.raw`E(\theta) = E_0 \cos^4\theta` },
    { label: 'Radial distortion (Brown–Conrady)', latex: String.raw`x_d = x(1 + k_1 r^2 + k_2 r^4 + k_3 r^6) + 2p_1xy + p_2(r^2 + 2x^2)` },
  ],
  calculators: ['focal-length', 'magnification', 'working-distance', 'field-of-view', 'spatial-sampling'],
  simulations: ['optical-bench'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'W. J. Smith, Modern Optical Engineering, 4th ed., McGraw-Hill, 2008', source: 'McGraw-Hill' },
    { title: 'E. Hecht, Optics, 5th ed., Pearson, 2017', source: 'Pearson' },
    { title: 'Edmund Optics – Imaging Optics application notes (MTF, DOF, telecentricity, distortion)', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/', source: 'Edmund Optics' },
    { title: 'ISO 12233:2023 Photography – Electronic still picture imaging – Resolution and spatial frequency responses', url: 'https://www.iso.org/standard/79169.html', source: 'ISO' },
    { title: 'D. C. Brown, "Decentering Distortion of Lenses", Photogrammetric Engineering 32(3), 1966', source: 'ASPRS' },
    { title: 'OpenCV – Camera calibration and 3D reconstruction (distortion model)', url: 'https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html', source: 'OpenCV' },
  ],
  tags: ['lens', 'thin lens', 'focal length', 'F-number', 'depth of field', 'diffraction', 'Airy disk', 'MTF', 'Nyquist', 'distortion', 'vignetting', 'telecentric', 'aberrations'],
};

export default meta;
