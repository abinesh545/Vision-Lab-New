import type { ModuleMeta } from '@/content/types';

const meta: ModuleMeta = {
  id: 'm06',
  number: 6,
  slug: 'image-sensors',
  title: 'Camera Sensor Internal Architecture',
  summary:
    'The physical journey from photon to analog voltage: photoelectric effect in silicon, pinned photodiodes, 4T pixels, conversion gain, noise, SNR and dynamic range (EMVA 1288), global vs rolling shutter, and CCD vs CMOS.',
  domain: 'sensor',
  difficulty: 'intermediate',
  estimatedMinutes: 90,
  prerequisites: ['m01'],
  related: ['m07', 'm08', 'm14', 'm17'],
  keyFormulas: [
    { label: 'Photon energy', latex: String.raw`E = h\nu = \frac{hc}{\lambda} \approx \frac{1240}{\lambda[\mathrm{nm}]}\,\mathrm{eV}` },
    { label: 'Quantum efficiency', latex: String.raw`\eta = \mu_e / \mu_p` },
    { label: 'Conversion gain', latex: String.raw`CG = \frac{q}{C_{FD}}` },
    { label: 'Shot noise', latex: String.raw`\sigma_{shot} = \sqrt{\mu_e}` },
    { label: 'EMVA 1288 SNR', latex: String.raw`SNR = \frac{\mu_e}{\sqrt{\sigma_d^2 + \sigma_q^2/K^2 + \mu_e}}` },
    { label: 'Dynamic range', latex: String.raw`DR_{dB} = 20\log_{10}\left(\mu_{e,sat}/\sigma_d\right)` },
    { label: 'Rolling-shutter skew', latex: String.raw`t_{skew} = (N_{rows}-1)\,t_{line}` },
  ],
  calculators: ['motion-blur', 'adc-quantization'],
  simulations: ['camera-sensor'],
  quiz: [
    {
      id: 'm06-q1',
      question: 'What is the approximate long-wavelength cut-off of a silicon photodiode?',
      options: ['≈ 700 nm', '≈ 1,100 nm', '≈ 1,550 nm', 'There is no cut-off'],
      answer: 1,
      explanation: 'Silicon band gap ≈ 1.12 eV → λc = 1240/1.12 ≈ 1107 nm. Photons with less energy cannot create an electron–hole pair.',
      difficulty: 'foundation',
    },
    {
      id: 'm06-q2',
      question: 'A pixel collects a mean of 10,000 electrons. What is the photon shot noise?',
      options: ['10 e⁻', '100 e⁻', '1,000 e⁻', 'It depends on the ADC'],
      answer: 1,
      explanation: 'Shot noise is Poisson: σ = √N = √10,000 = 100 e⁻.',
      difficulty: 'foundation',
    },
    {
      id: 'm06-q3',
      question: 'Which component of a 4T pixel converts charge into voltage?',
      options: ['Transfer gate', 'Floating diffusion', 'Row-select transistor', 'Microlens'],
      answer: 1,
      explanation: 'Charge transferred onto the floating diffusion capacitance produces ΔV = Q/C_FD; the source follower then buffers it.',
      difficulty: 'foundation',
    },
    {
      id: 'm06-q4',
      question: 'A floating diffusion has 1.6 fF capacitance. Conversion gain is approximately…',
      options: ['10 µV/e⁻', '100 µV/e⁻', '1 mV/e⁻', '1.6 µV/e⁻'],
      answer: 1,
      explanation: 'q/C = 1.602e-19 / 1.6e-15 ≈ 1.0e-4 V = 100 µV/e⁻.',
      difficulty: 'intermediate',
    },
    {
      id: 'm06-q5',
      question: 'Saturation 20,000 e⁻, temporal dark noise 4 e⁻. Dynamic range?',
      options: ['≈ 60 dB', '≈ 74 dB', '≈ 86 dB', '≈ 43 dB'],
      answer: 1,
      explanation: 'Ratio 5,000 → 20·log10(5000) = 73.98 dB ≈ 74 dB (≈ 12.3 bits).',
      difficulty: 'intermediate',
    },
    {
      id: 'm06-q6',
      question: 'Reducing exposure time on a rolling-shutter sensor will…',
      options: ['Eliminate skew of moving objects', 'Reduce motion blur but not the skew', 'Reduce skew proportionally', 'Convert it to a global shutter'],
      answer: 1,
      explanation: 'Skew is set by line time × number of rows (the readout), independent of each row’s exposure length. Exposure only affects blur.',
      difficulty: 'intermediate',
    },
    {
      id: 'm06-q7',
      question: 'In the shot-noise-limited regime, doubling the light improves SNR by…',
      options: ['2×', '√2 ×', '4×', 'Nothing'],
      answer: 1,
      explanation: 'SNR ≈ √μe, so doubling μe gives √2 ≈ 1.41× (≈ 3 dB).',
      difficulty: 'foundation',
    },
    {
      id: 'm06-q8',
      question: 'What is the main advantage of a pinned photodiode?',
      options: ['Higher fill factor', 'Complete charge transfer and low dark current', 'Built-in colour separation', 'Higher full well than any other design'],
      answer: 1,
      explanation: 'The p⁺ surface pin shields the storage region from surface defects (low dark current) and allows full depletion, so all charge transfers and CDS works.',
      difficulty: 'intermediate',
    },
    {
      id: 'm06-q9',
      question: 'Which EMVA 1288 parameter has the unit DN/e⁻?',
      options: ['Quantum efficiency', 'System gain K', 'PRNU', 'Dark current'],
      answer: 1,
      explanation: 'K is the overall system gain: how many digital numbers one electron produces.',
      difficulty: 'foundation',
    },
    {
      id: 'm06-q10',
      question: 'In a CCD, where is charge converted to voltage?',
      options: ['In every pixel', 'In each column', 'At the output node after shifting through registers', 'In the host PC'],
      answer: 2,
      explanation: 'A CCD shifts charge packets through vertical and horizontal registers to one (or a few) output amplifier(s).',
      difficulty: 'foundation',
    },
    {
      id: 'm06-q11',
      question: 'Dark current of 10 e⁻/s at 25 °C doubles every 7 °C. At 46 °C it is about…',
      options: ['20 e⁻/s', '40 e⁻/s', '80 e⁻/s', '160 e⁻/s'],
      answer: 2,
      explanation: 'ΔT = 21 °C → 21/7 = 3 doublings → 2³ × 10 = 80 e⁻/s (rule-of-thumb model).',
      difficulty: 'intermediate',
    },
  ],
  flashcards: [
    { id: 'm06-f1', front: 'Silicon band gap', back: '≈ 1.12 eV at 300 K → cut-off ≈ 1,107 nm.' },
    { id: 'm06-f2', front: 'Quantum efficiency', back: 'Fraction of incident photons that produce a collected electron: η = μe / μp (wavelength-dependent).' },
    { id: 'm06-f3', front: 'Full well capacity', back: 'Maximum charge a photodiode can hold before saturation/blooming. EMVA uses saturation capacity (may be ADC-limited).' },
    { id: 'm06-f4', front: 'Photon shot noise', back: 'Poisson noise of light: σ = √N electrons. Physical, cannot be removed by better electronics.' },
    { id: 'm06-f5', front: 'Read noise', back: 'Noise added by the readout (SF, amplifiers, ADC) per read, in e⁻ rms. EMVA: temporal dark noise σd.' },
    { id: 'm06-f6', front: 'Conversion gain', back: 'q / C_FD, in µV/e⁻. Small FD capacitance → high gain → low read noise but small usable well.' },
    { id: 'm06-f7', front: '4T pixel transistors', back: 'Transfer gate (TG), reset (RST), source follower (SF), row select (RS) + pinned photodiode + floating diffusion.' },
    { id: 'm06-f8', front: 'EMVA 1288 SNR', back: 'SNR = μe / √(σd² + σq²/K² + μe), σq² = 1/12 DN².' },
    { id: 'm06-f9', front: 'Dynamic range', back: 'μe,sat / σd; in dB: 20·log10; in bits: log2.' },
    { id: 'm06-f10', front: 'Rolling-shutter skew', back: '(rows − 1) × line time; independent of exposure time.' },
    { id: 'm06-f11', front: 'FSI vs BSI', back: 'FSI: light passes wiring first (lower fill factor). BSI: thinned wafer, light enters from back — near 100 % fill factor.' },
    { id: 'm06-f12', front: 'DSNU vs PRNU', back: 'DSNU: pixel-to-pixel dark offset variation (e⁻). PRNU: pixel-to-pixel sensitivity variation (%).' },
    { id: 'm06-f13', front: 'CTE', back: 'Charge transfer efficiency of a CCD per shift; total retention = CTE^(number of transfers).' },
    { id: 'm06-f14', front: 'Dark current temperature rule', back: 'Roughly doubles every ~6–8 °C (empirical approximation — check measured data).' },
  ],
  exercises: [
    {
      id: 'm06-e1',
      title: 'Photon budget and SNR',
      difficulty: 'intermediate',
      prompt:
        'A monochrome camera has η = 0.7 at 525 nm, σd = 3 e⁻, K = 0.25 DN/e⁻ and saturation capacity 12,000 e⁻. During exposure, 2,000 photons hit a pixel. Compute the signal in e⁻ and DN, the SNR (EMVA model), and say which noise source dominates. Then compute the maximum SNR in dB.',
      hints: ['μe = η·μp.', 'Quantisation variance in e⁻² is (1/12)/K².', 'Max SNR ≈ √μe,sat.'],
      solution: String.raw`1. $\mu_e = 0.7 \times 2000 = 1400$ e⁻; in DN: $1400 \times 0.25 = 350$ DN above the dark offset.
2. Variances: dark $3^2 = 9$; quantisation $(1/12)/0.25^2 = 0.0833/0.0625 = 1.33$; shot $1400$. Total $= 1410.3$ e⁻², $\sigma = 37.55$ e⁻.
3. $SNR = 1400/37.55 = 37.3$ → $20\log_{10}(37.3) = 31.4$ dB. Shot noise (1400 of 1410 e⁻²) dominates.
4. $SNR_{max} \approx \sqrt{12000} = 109.5$ → $20\log_{10}(109.5) = 40.8$ dB (more exactly $12000/\sqrt{9+1.33+12000} = 109.5$).`,
    },
    {
      id: 'm06-e2',
      title: 'Choosing shutter type for a conveyor',
      difficulty: 'intermediate',
      prompt:
        'A rolling-shutter camera with 2,048 rows and a line time of 7.5 µs looks at a conveyor moving at 0.5 m/s. Object-space pixel size is 0.05 mm. Exposure is 100 µs. (a) What is the motion blur in pixels? (b) What is the top-to-bottom skew in mm and pixels? (c) Which effect is the bigger problem?',
      hints: ['Blur = v·t_exp / pixel size.', 'Skew time = (rows−1)·t_line.'],
      solution: String.raw`(a) Blur: $0.5\,\text{m/s} \times 100\,\mu\text{s} = 50\,\mu\text{m} = 0.05$ mm → **1 px**.
(b) Skew time: $2047 \times 7.5\,\mu\text{s} = 15.35$ ms. Displacement $0.5 \times 0.01535 = 7.68$ mm → $7.68/0.05 = $ **≈ 154 px** of shear.
(c) Skew is ~150× worse than blur. Shortening the exposure fixes blur only; use a global-shutter sensor, or a GRR mode with a short flash in a dark enclosure.`,
    },
    {
      id: 'm06-e3',
      title: 'Conversion gain vs full well',
      difficulty: 'advanced',
      prompt:
        'A floating diffusion swing is limited to 1.0 V. Compare C_FD = 1.0 fF and 4.0 fF: conversion gain, maximum charge the FD can represent, and read noise in electrons if the downstream circuitry adds 160 µV rms.',
      hints: ['CG = q/C.', 'Max charge = V_swing / CG.', 'Read noise [e⁻] = V_noise / CG.'],
      solution: String.raw`**1.0 fF:** $CG = 1.602\times10^{-19}/1.0\times10^{-15} = 160\,\mu$V/e⁻. Max charge $= 1.0/160\times10^{-6} = 6{,}250$ e⁻. Read noise $= 160/160 = 1.0$ e⁻.

**4.0 fF:** $CG = 40\,\mu$V/e⁻. Max charge $= 25{,}000$ e⁻. Read noise $= 160/40 = 4.0$ e⁻.

DR: $6250/1 = 6250$ (75.9 dB) vs $25000/4 = 6250$ (75.9 dB) — in this simplified model the DR is equal; the choice trades low-light noise for bright-light capacity. Dual-conversion-gain sensors offer both modes.`,
    },
  ],
  references: [
    { title: 'EMVA Standard 1288, Release 4.0 Linear', url: 'https://www.emva.org/wp-content/uploads/EMVA1288Linear_4.0Release.pdf', source: 'EMVA' },
    { title: 'Release 4 of the EMVA 1288 Standard: Adaption and Extension to Modern Image Sensors (B. Jähne)', url: 'https://pdfs.semanticscholar.org/84d1/8ff265c4b38a985c2161b47f7b9ceef8b5c8.pdf', source: 'Jähne / EMVA' },
    { title: 'A Review of the Pinned Photodiode for CCD and CMOS Image Sensors (Fossum & Hondongwa, IEEE JEDS 2014)', url: 'https://doi.org/10.1109/JEDS.2014.2306412', source: 'IEEE' },
    { title: 'Sony IMX174 product page (FRAMOS)', url: 'https://framos.com/products/sensors/area-sensors/imx174lqj-c-16222/', source: 'FRAMOS' },
    { title: 'Basler white paper: Sensor Comparison — Are All IMXs Equal?', url: 'https://www.sodavision.com/wp-content/uploads/2018/01/basler-sensor-comparison-are-all-imx-sensors-equal.pdf', source: 'Basler' },
  ],
  tags: ['sensor', 'cmos', 'ccd', 'photodiode', 'pixel', 'noise', 'snr', 'dynamic range', 'emva 1288', 'global shutter', 'rolling shutter', 'quantum efficiency'],
};

export default meta;
