import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'Optics';
const TL = 'Paraxial thin-lens model; distances from the principal planes.';

export const OPTICS_FORMULAS: FormulaDef[] = [
  {
    id: 'thin-lens-equation',
    category: C,
    name: 'Thin-lens equation',
    latex: String.raw`\frac{1}{f} = \frac{1}{u} + \frac{1}{v}`,
    variables: [v('f', 'Focal length', 'mm'), v('u', 'Object distance', 'mm'), v('v', 'Image distance', 'mm')],
    assumptions: [TL, 'Real object and real image (u > f).'],
    workedExample: String.raw`A 25 mm lens focused on an object at $u = 200$ mm:

$$v = \frac{f u}{u - f} = \frac{25 \times 200}{175} = 28.57\ \text{mm}$$

The sensor sits 3.57 mm further from the lens than at infinity focus.`,
    useCase: 'Lens focus travel, extension rings and close-up imaging.',
    commonMistakes: ['Measuring u from the lens front instead of the principal plane.', 'Using it for telecentric or thick multi-element lenses without principal-plane data.'],
    calcId: 'magnification',
    moduleId: 'm03',
  },
  {
    id: 'magnification-sensor-fov',
    category: C,
    name: 'Primary magnification',
    latex: String.raw`m = \frac{s}{\mathrm{FOV}} = \frac{v}{u}`,
    variables: [v('m', 'Primary magnification', '×'), v('s', 'Sensor dimension', 'mm'), v('FOV', 'Object field along the same axis', 'mm', String.raw`\mathrm{FOV}`)],
    assumptions: [TL, 'Same axis for s and FOV.'],
    workedExample: String.raw`2448 × 2048 sensor with 3.45 µm pixels (short side $s = 7.07$ mm) imaging a 15 mm FOV:

$$m = \frac{7.07}{15} = 0.471\times$$`,
    useCase: 'Starting point of every lens selection: it fixes f for a given distance.',
    commonMistakes: ['Using the optical-format name (2/3") as the sensor size.'],
    calcId: 'magnification',
    moduleId: 'm05',
  },
  {
    id: 'focal-length-from-fov',
    category: C,
    name: 'Focal length from FOV and distance',
    latex: String.raw`f = \frac{u\,s}{\mathrm{FOV} + s} \approx \frac{u\,s}{\mathrm{FOV}}`,
    variables: [v('f', 'Focal length', 'mm'), v('u', 'Object distance', 'mm'), v('s', 'Sensor dimension', 'mm'), v('FOV', 'Field of view', 'mm', String.raw`\mathrm{FOV}`)],
    assumptions: [TL, 'The approximation holds when FOV ≫ s.'],
    workedExample: String.raw`$u = 200$ mm, $s = 7.07$ mm, FOV = 15 mm:

$$f = \frac{200 \times 7.07}{15 + 7.07} = 64.1\ \text{mm}$$

The pinhole form gives 94.3 mm — 47 % too long at this close range.`,
    useCase: 'Choosing a standard focal length for a required FOV at a fixed mounting distance.',
    commonMistakes: ['Using the pinhole approximation at high magnification.'],
    calcId: 'focal-length',
    moduleId: 'm05',
  },
  {
    id: 'fov-from-focal-length',
    category: C,
    name: 'Field of view from focal length',
    latex: String.raw`\mathrm{FOV} = \frac{s\,(u - f)}{f}`,
    variables: [v('FOV', 'Field of view', 'mm', String.raw`\mathrm{FOV}`), v('s', 'Sensor dimension', 'mm'), v('u', 'Object distance', 'mm'), v('f', 'Focal length', 'mm')],
    assumptions: [TL],
    workedExample: String.raw`2/3" sensor width $s = 8.8$ mm, $f = 16$ mm, $u = 400$ mm:

$$\mathrm{FOV} = \frac{8.8 \times 384}{16} = 211.2\ \text{mm}\quad(\text{pinhole: } 220\ \text{mm})$$`,
    useCase: 'Checking what a given lens/camera combination covers.',
    commonMistakes: ['Forgetting that FOV differs horizontally and vertically.'],
    calcId: 'field-of-view',
    moduleId: 'm05',
  },
  {
    id: 'angular-fov',
    category: C,
    name: 'Angular field of view',
    latex: String.raw`\theta = 2\arctan\!\left(\frac{s}{2f}\right)`,
    variables: [v('θ', 'Full angular FOV', '°', String.raw`\theta`), v('s', 'Sensor dimension', 'mm'), v('f', 'Focal length (image distance at infinity focus)', 'mm')],
    assumptions: ['Rectilinear (distortion-free) lens focused at infinity.'],
    workedExample: String.raw`$s = 8.8$ mm, $f = 16$ mm:

$$\theta = 2\arctan\!\left(\frac{8.8}{32}\right) = 2 \times 15.38^\circ = 30.8^\circ$$`,
    useCase: 'Comparing lenses independent of working distance; datasheet FOV angles.',
    commonMistakes: ['Dividing s by f without the factor 2 inside the arctan.'],
    calcId: 'field-of-view',
    moduleId: 'm04',
  },
];
