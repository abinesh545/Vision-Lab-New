import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'Stereo depth';
const RECT = 'Rectified, parallel-axis pinhole stereo pair.';
const D405 = 'D405-like baseline (18 mm) and HFOV (≈ 87°) are representative values — confirm against the current Intel RealSense datasheet.';

export const STEREO_FORMULAS: FormulaDef[] = [
  {
    id: 'stereo-depth',
    category: C,
    name: 'Depth from disparity',
    latex: String.raw`Z = \frac{f_{px}\, B}{d}`,
    variables: [v('Z', 'Depth', 'mm'), v('f_px', 'Focal length in pixels', 'px', 'f_{px}'), v('B', 'Baseline', 'mm'), v('d', 'Disparity', 'px')],
    assumptions: [RECT],
    workedExample: String.raw`$f_{px} = 1739.1$ px, $B = 50$ mm, $d = 87$ px: $Z = 1739.1 \times 50 / 87 = 999.5$ mm.`,
    useCase: 'Converting a disparity map to a depth map.',
    commonMistakes: ['Using f in mm with disparity in pixels.'],
    calcId: 'stereo-depth',
    moduleId: 'm20',
  },
  {
    id: 'focal-length-pixels',
    category: C,
    name: 'Focal length in pixels',
    latex: String.raw`f_{px} = \frac{f_{mm}}{p}`,
    variables: [v('f_mm', 'Focal length', 'mm', 'f_{mm}'), v('p', 'Pixel pitch', 'mm')],
    assumptions: ['Square pixels; binning multiplies p.'],
    workedExample: String.raw`6 mm lens, 3.45 µm pixels: $f_{px} = 6/0.00345 = 1739.1$ px.`,
    useCase: 'Bridging lens specs to the camera matrix K.',
    commonMistakes: ['Forgetting to rescale f_px after binning or image resizing.'],
    calcId: 'stereo-depth',
    moduleId: 'm20',
  },
  {
    id: 'focal-px-from-hfov',
    category: C,
    name: 'Focal length in pixels from HFOV',
    latex: String.raw`f_{px} = \frac{W/2}{\tan(\mathrm{HFOV}/2)}`,
    variables: [v('W', 'Image width', 'px'), v('HFOV', 'Horizontal field of view', '°', String.raw`\mathrm{HFOV}`)],
    assumptions: ['Undistorted (rectified) image.'],
    workedExample: String.raw`1280 px wide, HFOV 87° (D405-like): $f_{px} = 640/\tan 43.5^\circ = 674.4$ px.`,
    useCase: 'Working with depth cameras whose datasheets give only FOV.',
    commonMistakes: ['Using the diagonal FOV with the image width.'],
    calcId: 'stereo-depth',
    moduleId: 'm20',
    references: [{ title: 'Intel RealSense D400 series datasheet', url: 'https://www.intelrealsense.com/', source: 'Intel', note: D405 }],
  },
  {
    id: 'stereo-depth-uncertainty',
    category: C,
    name: 'Stereo depth uncertainty',
    latex: String.raw`\Delta Z = \frac{Z^{2}\,\Delta d}{f_{px}\,B}`,
    variables: [v('ΔZ', 'Depth uncertainty', 'mm', String.raw`\Delta Z`), v('Δd', 'Disparity precision', 'px', String.raw`\Delta d`)],
    assumptions: [RECT, 'First-order propagation; Δd ≪ d.', D405],
    workedExample: String.raw`$Z = 1$ m, $\Delta d = 0.1$ px, $f_{px} = 1739$, $B = 50$ mm: $\Delta Z = 10^6 \times 0.1 / 86\,957 = 1.15$ mm.

D405-like at 70 mm ($f_{px} = 674$, $B = 18$ mm): $\Delta Z = 4900 \times 0.1 / 12\,140 = 0.040$ mm.`,
    useCase: 'Choosing baseline and working range for a 3D task.',
    commonMistakes: ['Assuming depth error is constant with range — it grows with Z².'],
    calcId: 'stereo-depth-uncertainty',
    moduleId: 'm20',
  },
  {
    id: 'stereo-max-range',
    category: C,
    name: 'Max range for a depth-error budget',
    latex: String.raw`Z_{max} = \sqrt{\frac{\Delta Z\, f_{px}\, B}{\Delta d}}`,
    variables: [v('Z_max', 'Maximum depth', 'mm', 'Z_{max}')],
    assumptions: [RECT],
    workedExample: String.raw`$\Delta Z \le 1$ mm, $f_{px} B = 86\,957$ px·mm, $\Delta d = 0.1$: $Z_{max} = \sqrt{869\,565} = 932$ mm.`,
    useCase: 'Defining the usable working volume.',
    commonMistakes: ['Ignoring calibration drift, which adds a range-dependent bias.'],
    calcId: 'stereo-depth-uncertainty',
    moduleId: 'm20',
  },
];
