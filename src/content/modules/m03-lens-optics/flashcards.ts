import type { Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm03-f1', front: 'Thin-lens equation (real-is-positive)', back: String.raw`$1/f = 1/u + 1/v$, $m = -v/u$ (magnitude $v/u$).` },
  { id: 'm03-f2', front: 'Image distance from magnification', back: String.raw`$v = f(1+m)$, $u = f(1 + 1/m)$.` },
  { id: 'm03-f3', front: "Newton's lens equation", back: String.raw`$x x' = f^2$ with $x = u - f$, $x' = v - f$. Focus travel from infinity is $x' = f^2/x$.` },
  { id: 'm03-f4', front: 'Principal planes', back: 'Reference planes H and H′ of a thick lens: measure u from H and v from H′ and the thin-lens equation holds.' },
  { id: 'm03-f5', front: 'F-number', back: String.raw`$N = f/D$ (entrance-pupil diameter). Light ∝ $1/N^2$; each full stop ×√2 in N.` },
  { id: 'm03-f6', front: 'Working F-number', back: String.raw`$N_w \approx N(1+m)$ — governs exposure, diffraction and depth of focus at finite distance.` },
  { id: 'm03-f7', front: 'Depth of field (close-up approximation)', back: String.raw`$\text{DOF} \approx 2Nc(1+m)/m^2$.` },
  { id: 'm03-f8', front: 'Depth of focus', back: String.raw`$\delta \approx 2N_w c$ — tolerance on sensor position; ~20 µm at f/2.8 with 3.45 µm c.` },
  { id: 'm03-f9', front: 'Airy disk diameter', back: String.raw`$d = 2.44\,\lambda N_w$; 10.7 µm at 550 nm, f/8.` },
  { id: 'm03-f10', front: 'Diffraction cut-off frequency', back: String.raw`$\nu_c = 1/(\lambda N_w)$; 227 lp/mm at 550 nm, f/8.` },
  { id: 'm03-f11', front: 'Sensor Nyquist frequency', back: String.raw`$\nu_{Ny} = 1/(2p)$: 145 lp/mm (3.45 µm), 182.5 lp/mm (2.74 µm).` },
  { id: 'm03-f12', front: 'MTF', back: 'Modulation transfer function: contrast transferred vs spatial frequency; |FT| of the PSF. System MTF = lens × pixel × motion × …' },
  { id: 'm03-f13', front: 'Brown–Conrady model', back: 'Radial k₁, k₂, k₃ (barrel/pincushion) + tangential p₁, p₂ (decentering) distortion polynomial in normalised coordinates.' },
  { id: 'm03-f14', front: 'Natural vignetting', back: 'Illumination ∝ cos⁴ θ (field angle): 0.78 at 20°, 0.56 at 30°.' },
  { id: 'm03-f15', front: 'Telecentric lens', back: 'Aperture stop at the rear focal point of the front group → entrance pupil at infinity → constant magnification with distance.' },
  { id: 'm03-f16', front: 'Focus breathing', back: 'Change of magnification/FOV when focusing. Invalidates a metric calibration.' },
];
