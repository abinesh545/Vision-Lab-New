import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'Optics';

export const OPTICS2_FORMULAS: FormulaDef[] = [
  {
    id: 'working-distance-from-fov',
    category: C,
    name: 'Object distance for a desired FOV',
    latex: String.raw`u = f\left(1 + \frac{\mathrm{FOV}}{s}\right) = \frac{f(1+m)}{m}`,
    variables: [v('u', 'Object distance (principal plane)', 'mm'), v('f', 'Focal length', 'mm'), v('FOV', 'Desired FOV', 'mm', String.raw`\mathrm{FOV}`), v('s', 'Sensor dimension', 'mm')],
    assumptions: ['Thin lens; the mechanical working distance is shorter by the principal-plane offset.'],
    workedExample: String.raw`25 mm lens, $s = 7.07$ mm, FOV = 15 mm:

$$u = 25 \times \left(1 + \frac{15}{7.07}\right) = 78.0\ \text{mm}$$

Check this against the lens minimum object distance (often 100–200 mm for C-mount lenses).`,
    useCase: 'Mechanical layout of the camera mount.',
    commonMistakes: ['Ignoring the lens MOD — the lens may not focus this close.'],
    calcId: 'working-distance',
    moduleId: 'm05',
  },
  {
    id: 'f-number',
    category: C,
    name: 'f-number (aperture)',
    latex: String.raw`N = \frac{f}{D}, \qquad E_{image} \propto \frac{1}{N^2}`,
    variables: [v('N', 'f-number', '–'), v('f', 'Focal length', 'mm'), v('D', 'Entrance-pupil diameter', 'mm')],
    assumptions: ['Object at infinity; at magnification m the working f-number is N(1+m).'],
    workedExample: String.raw`$f = 25$ mm, $D = 12.5$ mm gives $N = 2$. Stopping down to $f/4$ reduces image irradiance by $(4/2)^2 = 4\times$ — exposure must increase 4× for the same signal.`,
    useCase: 'Trading brightness against depth of field and diffraction.',
    commonMistakes: ['Forgetting the (1+m) factor at close range — a lens at f/4 and m = 0.5 behaves like f/6.'],
    moduleId: 'm04',
  },
  {
    id: 'airy-disk',
    category: C,
    name: 'Diffraction-limited spot (Airy disk)',
    latex: String.raw`d_{Airy} = 2.44\,\lambda\,N`,
    variables: [v('d_Airy', 'Diameter to the first dark ring', 'µm', String.raw`d_{Airy}`), v('λ', 'Wavelength', 'µm', String.raw`\lambda`), v('N', 'Working f-number', '–')],
    assumptions: ['Aberration-free circular aperture.'],
    workedExample: String.raw`$\lambda = 0.55$ µm at $f/8$:

$$d = 2.44 \times 0.55 \times 8 = 10.7\ \mu\text{m}$$

That spans about 3 pixels of 3.45 µm — the lens, not the sensor, limits resolution.`,
    useCase: 'Choosing the smallest usable aperture for small pixels.',
    commonMistakes: ['Stopping down for depth of field without checking diffraction blur against pixel size.'],
    moduleId: 'm04',
  },
  {
    id: 'depth-of-field',
    category: C,
    name: 'Depth of field (close-range approximation)',
    latex: String.raw`\mathrm{DOF} \approx \frac{2\,N\,c\,(1+m)}{m^{2}}`,
    variables: [v('DOF', 'Total depth of field', 'mm', String.raw`\mathrm{DOF}`), v('N', 'f-number', '–'), v('c', 'Acceptable blur circle on the sensor', 'mm'), v('m', 'Magnification', '×')],
    assumptions: ['Valid when the object distance is much less than the hyperfocal distance (typical machine-vision ranges).', 'c is a design choice, often 1–2 pixels.'],
    workedExample: String.raw`$N = 8$, $c = 6.9$ µm (2 px of 3.45 µm), $m = 0.471$:

$$\mathrm{DOF} \approx \frac{2 \times 8 \times 0.0069 \times 1.471}{0.471^2} = 0.73\ \text{mm}$$`,
    useCase: 'Checking whether part-height variation stays in focus.',
    commonMistakes: ['Using a 30 µm "photographic" circle of confusion with 3 µm pixels.'],
    moduleId: 'm05',
  },
];
