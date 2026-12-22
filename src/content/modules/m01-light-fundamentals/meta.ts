import type { ModuleMeta } from '@/content/types';

const meta: ModuleMeta = {
  id: 'm01',
  number: 1,
  slug: 'light-fundamentals',
  title: 'Fundamentals of Light',
  summary:
    'Light as waves and photons: wavelength, photon energy and counts, refractive index, the spectrum from UV to SWIR, reflection, refraction, absorption and scattering, and how lasers and LEDs generate light for machine vision.',
  domain: 'light',
  difficulty: 'foundation',
  estimatedMinutes: 75,
  prerequisites: [],
  related: ['m02', 'm03', 'm06', 'm08', 'm21'],
  keyFormulas: [
    { label: 'Photon energy', latex: String.raw`E = h\nu = \frac{hc}{\lambda}` },
    { label: 'Photon energy (engineering form)', latex: String.raw`E\,[\mathrm{eV}] \approx \frac{1239.84}{\lambda\,[\mathrm{nm}]}` },
    { label: 'Wave relation', latex: String.raw`c = \nu \lambda` },
    { label: 'Speed in a medium', latex: String.raw`v = \frac{c}{n}, \quad \lambda_{medium} = \frac{\lambda_0}{n}` },
    { label: "Snell's law", latex: String.raw`n_1 \sin\theta_1 = n_2 \sin\theta_2` },
    { label: 'Fresnel reflectance (normal incidence)', latex: String.raw`R_0 = \left(\frac{n_1 - n_2}{n_1 + n_2}\right)^2` },
    { label: 'Beer–Lambert absorption', latex: String.raw`I(x) = I_0 e^{-\alpha x}` },
    { label: 'Lambertian intensity', latex: String.raw`I(\theta) = I_0 \cos\theta` },
    { label: 'Michelson contrast', latex: String.raw`C = \frac{I_F - I_B}{I_F + I_B}` },
  ],
  calculators: [],
  simulations: ['camera-sensor'],
  quiz: [
    {
      id: 'm01-q1',
      question: 'What is the energy of one photon at 550 nm?',
      options: ['About 2.25 eV (3.61 × 10⁻¹⁹ J)', 'About 1.12 eV', 'About 0.55 eV', 'About 5.45 × 10¹⁴ J'],
      answer: 0,
      explanation: String.raw`$E = hc/\lambda = 1.986\times10^{-25}\,\text{J·m} / 550\times10^{-9}\,\text{m} = 3.61\times10^{-19}$ J $= 2.254$ eV. 5.45 × 10¹⁴ is the frequency in Hz, not an energy.`,
      difficulty: 'foundation',
    },
    {
      id: 'm01-q2',
      question: 'For the same optical power, which source delivers the most photons per second?',
      options: ['450 nm blue LED', '525 nm green LED', '850 nm NIR LED', 'They all deliver the same number of photons'],
      answer: 2,
      explanation: 'Photon energy is inversely proportional to wavelength, so at fixed power the longest wavelength gives the most photons: 850 nm gives about 1.89× as many photons per joule as 450 nm.',
      difficulty: 'foundation',
    },
    {
      id: 'm01-q3',
      question: 'Why do standard silicon image sensors stop responding at about 1100 nm?',
      options: [
        'The IR-cut filter blocks it',
        'Photons beyond ~1107 nm have less energy than the 1.12 eV silicon band gap',
        'The lens glass absorbs all light above 1100 nm',
        'The pixel ADC cannot digitise such low signals',
      ],
      answer: 1,
      explanation: 'A photon must lift an electron across the band gap. λ_c = 1239.84 / 1.12 ≈ 1107 nm. Beyond that silicon is effectively transparent. IR-cut filters are an additional, optional component.',
      difficulty: 'intermediate',
    },
    {
      id: 'm01-q4',
      question: 'When light passes from air into glass (n = 1.5), which quantity does NOT change?',
      options: ['Speed', 'Wavelength', 'Frequency', 'Direction (for oblique incidence)'],
      answer: 2,
      explanation: 'Frequency is set by the source and is conserved across the boundary. Speed drops to c/n, wavelength to λ₀/n, and an oblique ray is refracted.',
      difficulty: 'foundation',
    },
    {
      id: 'm01-q5',
      question: 'Approximately what fraction of light is reflected at normal incidence from one uncoated air–glass (n = 1.5) surface?',
      options: ['0.4 %', '4 %', '15 %', '50 %'],
      answer: 1,
      explanation: String.raw`$R_0 = ((1.5-1)/(1.5+1))^2 = (0.2)^2 = 0.04$. Ten such surfaces would lose about 33 % of the light, which is why lenses are AR-coated.`,
      difficulty: 'foundation',
    },
    {
      id: 'm01-q6',
      question: 'What is the critical angle for total internal reflection from glass (n = 1.5) to air?',
      options: ['19.5°', '33.7°', '41.8°', '56.3°'],
      answer: 2,
      explanation: 'θ_c = arcsin(1/1.5) = 41.8°. 56.3° is the Brewster angle (arctan 1.5), and 19.5° is the refraction angle for a 30° incident ray.',
      difficulty: 'intermediate',
    },
    {
      id: 'm01-q7',
      question: 'A Lambertian surface viewed by a camera at 0° and at 60° from its normal (same illumination) appears…',
      options: [
        'Half as bright at 60° because cos 60° = 0.5',
        'Equally bright at both angles',
        'Brighter at 60°',
        'Completely dark at 60°',
      ],
      answer: 1,
      explanation: 'Radiant intensity falls as cos θ, but the projected area seen by each pixel grows as 1/cos θ, so radiance (what a pixel measures) is constant. That is the definition of a Lambertian surface.',
      difficulty: 'advanced',
    },
    {
      id: 'm01-q8',
      question: 'Which statement about lasers is correct?',
      options: [
        'Lasers work by spontaneous emission like LEDs, but at higher current',
        'Lasing requires population inversion and optical feedback from a resonator',
        'Laser light cannot be polarised',
        'All laser diodes below 5 mW are class 1',
      ],
      answer: 1,
      explanation: 'Stimulated emission dominates only with population inversion, and the resonator provides feedback and mode selection. Laser diodes are usually strongly polarised; 5 mW visible is typically class 3R, not class 1.',
      difficulty: 'intermediate',
    },
    {
      id: 'm01-q9',
      question: 'Why does a red laser line on a rough metal surface look grainy, while a red LED spot does not?',
      options: ['Laser power fluctuates', 'Speckle from interference of coherent light', 'Chromatic aberration', 'Rolling-shutter artefacts'],
      answer: 1,
      explanation: 'High temporal and spatial coherence means wavelets scattered from surface roughness interfere, forming a random speckle pattern. LEDs have short coherence length, so interference averages out.',
      difficulty: 'intermediate',
    },
    {
      id: 'm01-q10',
      question: 'Rayleigh scattering scales as λ⁻⁴. How much more does 450 nm light scatter than 850 nm light?',
      options: ['≈ 1.9×', '≈ 3.6×', '≈ 12.7×', '≈ 100×'],
      answer: 2,
      explanation: '(850/450)⁴ = 1.889⁴ ≈ 12.7. This is why NIR penetrates haze and thin diffusing layers better and blue reveals fine surface texture.',
      difficulty: 'intermediate',
    },
    {
      id: 'm01-q11',
      question: 'An 850 nm illuminator is rated at nearly 0 lux, yet the camera image is bright. Why?',
      options: [
        'The lux meter is broken',
        'Lux is weighted by the human photopic curve, which is ~0 at 850 nm, while silicon still responds',
        'The camera applies automatic gain',
        'NIR photons carry more energy',
      ],
      answer: 1,
      explanation: 'Photometric units (lux, lumen) weight light by the eye’s V(λ). Silicon QE at 850 nm is still significant. Use radiometric units for machine vision.',
      difficulty: 'foundation',
    },
    {
      id: 'm01-q12',
      question: 'Your images are noisy at 20 µs exposure. Which change addresses the physical root cause?',
      options: ['Increase analogue gain', 'Apply a median filter', 'Increase illumination intensity (e.g. strobe overdrive)', 'Increase bit depth from 8 to 12 bits'],
      answer: 2,
      explanation: 'At short exposure the photon count is low and shot noise (√N) dominates. Only more photons improve SNR. Gain amplifies signal and noise equally; filtering trades resolution for noise.',
      difficulty: 'intermediate',
    },
  ],
  flashcards: [
    { id: 'm01-f1', front: 'Photon energy formula', back: String.raw`$E = h\nu = hc/\lambda$; engineering form $E[\text{eV}] \approx 1239.84/\lambda[\text{nm}]$.` },
    { id: 'm01-f2', front: 'Photons per µJ at 550 nm', back: 'About 2.77 × 10¹² photons (E = 3.61 × 10⁻¹⁹ J).' },
    { id: 'm01-f3', front: 'Silicon cut-off wavelength', back: '≈ 1107 nm, from the 1.12 eV band gap. Response is already weak from ~950 nm because of long absorption depth.' },
    { id: 'm01-f4', front: 'Standard InGaAs response range', back: 'About 900–1700 nm (band gap ≈ 0.75 eV). Used for SWIR imaging.' },
    { id: 'm01-f5', front: 'Refractive index n', back: 'Ratio c/v. In a medium the speed is c/n and the wavelength λ₀/n; frequency is unchanged.' },
    { id: 'm01-f6', front: "Snell's law", back: String.raw`$n_1\sin\theta_1 = n_2\sin\theta_2$. Light bends toward the normal entering a denser medium.` },
    { id: 'm01-f7', front: 'Fresnel reflectance of uncoated glass', back: '≈ 4 % per air–glass surface at normal incidence (n = 1.5).' },
    { id: 'm01-f8', front: 'Lambertian surface', back: 'Ideal diffuser: same radiance in all directions; intensity ∝ cos θ. Looks equally bright from any viewing angle.' },
    { id: 'm01-f9', front: 'Population inversion', back: 'More carriers in the upper energy state than in the lower one, so stimulated emission outweighs absorption: the condition for laser gain.' },
    { id: 'm01-f10', front: 'Speckle', back: 'Random granular interference pattern produced when coherent (laser) light scatters from a rough surface. Adds noise to laser-line measurement.' },
    { id: 'm01-f11', front: 'Typical LED spectral width', back: 'FWHM ~15–50 nm (wider in nm for NIR). Lasers: < 1 nm.' },
    { id: 'm01-f12', front: 'Photopic peak', back: 'Human daylight vision peaks at 555 nm (CIE V(λ)); silicon sensors respond from ~300 to ~1100 nm.' },
    { id: 'm01-f13', front: 'Rayleigh scattering', back: 'Scattering by particles ≪ λ, intensity ∝ λ⁻⁴. Blue scatters ~12.7× more than 850 nm NIR.' },
    { id: 'm01-f14', front: 'Laser class 2', back: 'Visible, ≤ 1 mW CW; eye protected by the blink reflex. Class 3R ≤ 5 mW visible; 3B ≤ 500 mW; class 4 above.' },
  ],
  exercises: [
    {
      id: 'm01-e1',
      title: 'Photon budget for a short exposure',
      difficulty: 'intermediate',
      prompt:
        'A monochrome camera has 2.74 µm pixels and an assumed QE of 70 % at 470 nm. The irradiance on the sensor is 5 µW/cm² and the exposure is 50 µs. How many photons and electrons per pixel are collected, and what is the shot-noise-limited SNR?',
      hints: ['Pixel area in cm²: (2.74 × 10⁻⁴ cm)².', 'Photon energy at 470 nm: 1239.84/470 eV.', 'Shot noise = √(electrons).'],
      solution: String.raw`Pixel area: $(2.74\times10^{-4}\,\text{cm})^2 = 7.508\times10^{-8}\,\text{cm}^2$.

Energy per pixel: $5\times10^{-6}\,\text{W/cm}^2 \times 7.508\times10^{-8}\,\text{cm}^2 \times 50\times10^{-6}\,\text{s} = 1.877\times10^{-17}\,\text{J}$.

Photon energy: $E = 1.986\times10^{-25}/470\times10^{-9} = 4.226\times10^{-19}$ J (2.638 eV).

Photons: $1.877\times10^{-17}/4.226\times10^{-19} = 44.4$ photons. Electrons: $0.70 \times 44.4 = 31.1\,e^-$.

Shot noise $\sqrt{31.1} = 5.58\,e^-$, SNR $= 31.1/5.58 = 5.6$ (15 dB). This is a very noisy image even with a perfect sensor; the irradiance must be raised (strobe overdrive, closer light, larger aperture) by roughly 10–30× for a usable SNR of 20–30.`,
    },
    {
      id: 'm01-e2',
      title: 'Refraction through a protective window',
      difficulty: 'intermediate',
      prompt:
        'A camera views a part through a 3 mm thick flat glass window (n = 1.5). A ray from the part meets the window at 20° to the normal. (a) What is the angle inside the glass? (b) By how much is the ray laterally displaced after passing through the window? (c) Why does this matter for a measurement system?',
      hints: [String.raw`Lateral shift of a plate: $d = t\,\sin(\theta_1-\theta_2)/\cos\theta_2$.`],
      solution: String.raw`(a) $\sin\theta_2 = \sin 20°/1.5 = 0.3420/1.5 = 0.2280$, so $\theta_2 = 13.18°$.

(b) $d = t \sin(\theta_1 - \theta_2)/\cos\theta_2 = 3\,\text{mm} \times \sin(6.82°)/\cos(13.18°) = 3 \times 0.1188/0.9737 = 0.366$ mm.

(c) The shift depends on the ray angle, so it varies across the field of view (it is zero on-axis). A window therefore adds a field-dependent displacement and a small focus shift (≈ $t(1 - 1/n) = 1$ mm along the axis). If the window is present during calibration and stays fixed, calibration absorbs it; if it is added, removed or tilted afterwards, measurements become biased.`,
    },
    {
      id: 'm01-e3',
      title: 'Choosing a wavelength by photon physics',
      difficulty: 'foundation',
      prompt:
        'You must inspect black printed date codes on dark-red plastic caps with a monochrome silicon camera. Ambient factory lighting is fluorescent. Compare red (630 nm), blue (470 nm) and NIR (850 nm) illumination and recommend one.',
      hints: ['Which colour does red plastic reflect strongly?', 'What happens to many black inks in the NIR?', 'What does ambient fluorescent lighting contain?'],
      solution:
        'Red plastic reflects red strongly and absorbs blue. Under **630 nm** the cap appears bright and black ink dark: high contrast. Under **470 nm** both cap and ink absorb, so both look dark: poor contrast. Under **850 nm**, many dyes become transparent or uniformly reflective, and some black inks (non-carbon) also become transparent; contrast is uncertain and must be tested — carbon-based inks stay black. Recommendation: **630 nm red LED with a matching red bandpass filter**, which also suppresses much of the fluorescent ambient light (which is concentrated in a few visible lines). Verify with sample parts; if the ink is carbon-black, 850 nm plus NIR bandpass would give even better ambient immunity.',
    },
  ],
  references: [
    { title: 'E. Hecht, Optics, 5th ed., Pearson, 2017', source: 'Pearson', note: 'Chapters on electromagnetic theory, photons, Fresnel equations and refraction.' },
    { title: 'CODATA / SI definitions of c and h', url: 'https://physics.nist.gov/cuu/Constants/', source: 'NIST' },
    { title: 'IEC 60825-1:2014 Safety of laser products – Equipment classification and requirements', url: 'https://webstore.iec.ch/publication/3587', source: 'IEC' },
    { title: 'EMVA 1288 Standard for Characterization of Image Sensors and Cameras', url: 'https://www.emva.org/standards-technology/emva-1288/', source: 'EMVA' },
    { title: 'Edmund Optics – Imaging Electronics 101 / Illumination application notes', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/', source: 'Edmund Optics' },
    { title: 'CIE photopic luminosity function V(λ)', url: 'https://cie.co.at/datatable/cie-spectral-luminous-efficiency-photopic-vision', source: 'CIE' },
  ],
  tags: ['photon', 'wavelength', 'spectrum', 'NIR', 'SWIR', 'refraction', 'Snell', 'Lambertian', 'laser', 'LED', 'quantum efficiency', 'scattering'],
};

export default meta;
