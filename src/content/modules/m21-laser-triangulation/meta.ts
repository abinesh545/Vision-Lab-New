import type { ModuleMeta } from '@/content/types';

const meta: ModuleMeta = {
  id: 'm21',
  number: 21,
  slug: 'laser-triangulation',
  title: 'Laser Triangulation & 3D Line Scanning',
  summary:
    'How a laser line and an angled camera produce X–Z profiles, how profile rate, speed and encoder triggering set the scan pitch, and how robot-mounted scanners build point clouds through coordinate transforms — with a SinceVision case study and a 2500 mm/s robot calculation.',
  domain: '3d',
  difficulty: 'advanced',
  estimatedMinutes: 90,
  prerequisites: ['m05', 'm14', 'm20'],
  related: ['m22', 'm25', 'm19', 'm24'],
  keyFormulas: [
    { label: 'Profile pitch', latex: String.raw`\Delta y = \frac{v}{f_{\text{profile}}}`, calcId: 'laser-profile-pitch' },
    { label: 'Required profile rate', latex: String.raw`f_{\text{profile}} = \frac{v}{\Delta y}`, calcId: 'profile-sampling-frequency' },
    { label: 'Triangulation height sensitivity (first order)', latex: String.raw`\delta z \approx \frac{\delta x_{\text{obj}}}{\sin\theta}` },
    { label: 'Motion smear during exposure', latex: String.raw`s = v \cdot t_{\text{exp}}`, calcId: 'motion-blur' },
    { label: 'Robot scan transform chain', latex: String.raw`p_B = T_{BT}(t_k)\,T_{TS}\,p_S` },
    { label: 'Gaussian 3-point peak', latex: String.raw`\delta = \frac{\ln I_{-1} - \ln I_{+1}}{2(\ln I_{-1} - 2\ln I_0 + \ln I_{+1})}` },
  ],
  calculators: ['laser-profile-pitch', 'profile-sampling-frequency', 'motion-blur'],
  simulations: ['laser-profile'],
  quiz: [
    {
      id: 'm21-q1',
      question: 'A robot scans at 2500 mm/s with a profile rate of 10 kHz. What is the profile pitch?',
      options: ['2.5 mm', '0.25 mm', '0.025 mm', '25 mm'],
      answer: 1,
      explanation: String.raw`$\Delta y = v/f = 2500 / 10\,000 = 0.25$ mm.`,
      difficulty: 'foundation',
    },
    {
      id: 'm21-q2',
      question: 'What profile rate is needed for a 0.1 mm pitch at 2500 mm/s?',
      options: ['2.5 kHz', '10 kHz', '25 kHz', '250 kHz'],
      answer: 2,
      explanation: String.raw`$f = v/\Delta y = 2500/0.1 = 25\,000$ Hz = 25 kHz.`,
      difficulty: 'foundation',
    },
    {
      id: 'm21-q3',
      question: '2500 mm/s expressed in m/min is:',
      options: ['25 m/min', '150 m/min', '1500 m/min', '41.7 m/min'],
      answer: 1,
      explanation: '2500 mm/s = 2.5 m/s; × 60 s/min = 150 m/min.',
      difficulty: 'foundation',
    },
    {
      id: 'm21-q4',
      question: 'Why does encoder triggering keep the profile pitch constant when conveyor speed varies?',
      options: [
        'Because the encoder increases exposure time at low speed',
        'Because a profile is triggered every N encoder counts, i.e. every fixed distance, independent of time',
        'Because the encoder filters vibration',
        'Because the sensor interpolates missing profiles',
      ],
      answer: 1,
      explanation: 'Each trigger corresponds to a fixed travel (N × mm/count). The profile rate then follows the speed automatically, so the spacing stays constant.',
      difficulty: 'intermediate',
    },
    {
      id: 'm21-q5',
      question: 'Increasing the triangulation angle θ from 30° to 60° mainly:',
      options: [
        'Improves z resolution by 2× and has no downside',
        'Improves z resolution by ≈1.7× but increases occlusion behind steps',
        'Reduces z resolution and occlusion',
        'Has no effect on z resolution',
      ],
      answer: 1,
      explanation: String.raw`$\delta z \propto 1/\sin\theta$: $\sin 60°/\sin 30° = 0.866/0.5 = 1.73$. The shadow behind a step of height h grows from about $h\tan 30° = 0.58h$ to $h\tan 60° = 1.73h$.`,
      difficulty: 'intermediate',
    },
    {
      id: 'm21-q6',
      question: 'What does the Scheimpflug condition achieve in a laser profiler?',
      options: [
        'It removes speckle',
        'It keeps the entire tilted laser plane in focus by tilting the sensor so the lens, sensor and object planes meet in one line',
        'It increases the profile rate',
        'It converts the image to a height map',
      ],
      answer: 1,
      explanation: 'With the lens, image and object planes intersecting in one line, every point on the laser plane is imaged sharply, even at a large aperture.',
      difficulty: 'intermediate',
    },
    {
      id: 'm21-q7',
      question: 'At 2500 mm/s with a 100 µs exposure, the laser line sweeps a strip of width:',
      options: ['0.025 mm', '0.25 mm', '2.5 mm', '25 mm'],
      answer: 1,
      explanation: String.raw`$s = v t_{exp} = 2500 \times 100\times10^{-6} = 0.25$ mm.`,
      difficulty: 'foundation',
    },
    {
      id: 'm21-q8',
      question: 'A point-cloud viewer shows a 0.05 mm grid, but the sensor sampled at 0.25 mm in y. What is the true sampling in y?',
      options: ['0.05 mm', '0.25 mm', '0.125 mm', 'It depends on the viewer zoom'],
      answer: 1,
      explanation: 'The display/resampling pitch only interpolates. The measurement pitch is set by v/f (or the encoder divider).',
      difficulty: 'intermediate',
    },
    {
      id: 'm21-q9',
      question: 'A 100 µs unknown latency between robot pose and profile timestamp at 2500 mm/s causes a position error of about:',
      options: ['2.5 µm', '25 µm', '0.25 mm', '2.5 mm'],
      answer: 2,
      explanation: String.raw`$e = v\,\Delta t = 2500 \times 100\times10^{-6} = 0.25$ mm.`,
      difficulty: 'intermediate',
    },
    {
      id: 'm21-q10',
      question: 'Which statement about the SinceVision SR7050 (0.2 µm Z repeatability) on a robot at 2500 mm/s is most correct?',
      options: [
        'The scan accuracy will be about 0.2 µm',
        'The accuracy will typically be limited by timing synchronisation, robot path accuracy and calibration, often at the tenth-of-a-millimetre level',
        'Repeatability equals linearity',
        'The robot speed has no effect on accuracy',
      ],
      answer: 1,
      explanation: 'Repeatability is a best-case static sensor figure. At speed, v·Δt timing errors, robot dynamics and hand-eye calibration dominate the error budget.',
      difficulty: 'advanced',
    },
    {
      id: 'm21-q11',
      question: 'In the Gaussian 3-point fit, why is the logarithm of the intensities used?',
      options: [
        'To compress the dynamic range for display',
        'Because the log of a Gaussian is a parabola, so a parabolic vertex formula on ln I gives the Gaussian centre exactly',
        'To remove the background',
        'To speed up the computation',
      ],
      answer: 1,
      explanation: String.raw`$\ln(A e^{-(r-\mu)^2/2\sigma^2}) = \ln A - (r-\mu)^2/2\sigma^2$, which is a parabola in r with vertex at μ.`,
      difficulty: 'advanced',
    },
  ],
  flashcards: [
    { id: 'm21-f1', front: 'Profile pitch formula', back: String.raw`$\Delta y = v / f_{profile}$ — distance moved between successive profiles.` },
    { id: 'm21-f2', front: 'Required profile rate for a target pitch', back: String.raw`$f = v / \Delta y$. At 2500 mm/s: 1 mm → 2.5 kHz, 0.5 mm → 5 kHz, 0.1 mm → 25 kHz.` },
    { id: 'm21-f3', front: 'First-order z resolution of laser triangulation', back: String.raw`$\delta z \approx \delta x_{obj}/\sin\theta$ — larger θ gives finer z, but more occlusion.` },
    { id: 'm21-f4', front: 'Scheimpflug condition', back: 'Lens plane, sensor plane and object (laser) plane meet in one common line, so the whole laser plane is in focus.' },
    { id: 'm21-f5', front: 'Camera occlusion (shadowing)', back: 'The laser hits a surface point, but a step blocks the camera\'s view. The hidden strip is about h·tan θ wide.' },
    { id: 'm21-f6', front: 'Centre-of-gravity peak', back: String.raw`$r_c = \sum r (I_r - T) / \sum (I_r - T)$ over a window above threshold T.` },
    { id: 'm21-f7', front: 'Pixel locking', back: 'Sub-pixel estimates cluster at integer positions because the laser line is too thin (1–2 px) or saturated. Fix: wider line image, no saturation, Gaussian fit.' },
    { id: 'm21-f8', front: 'Encoder mm per count', back: 'mm/count = roller circumference / (PPR × decoding factor). E.g. 200 / (2048 × 4) = 0.0244 mm.' },
    { id: 'm21-f9', front: 'Time vs encoder triggering', back: 'Time: constant rate, pitch varies with speed. Encoder: constant pitch, rate varies with speed (watch the max rate).' },
    { id: 'm21-f10', front: 'Motion smear', back: String.raw`$s = v\,t_{exp}$; e.g. 2500 mm/s × 20 µs = 0.05 mm.` },
    { id: 'm21-f11', front: 'Robot-scan transform chain', back: String.raw`$p_{base} = T_{base\leftarrow tool}(t_k)\,T_{tool\leftarrow sensor}\,[x,0,z,1]^\top$` },
    { id: 'm21-f12', front: 'Hand-eye calibration equation', back: 'AX = XB, where A = relative robot motion, B = relative sensor observation of a fixed target, X = tool→sensor transform.' },
    { id: 'm21-f13', front: 'Timing error at speed', back: String.raw`$e = v\,\Delta t$: 1 ms at 2500 mm/s → 2.5 mm; 20 µs → 0.05 mm.` },
    { id: 'm21-f14', front: 'Measurement pitch vs display pitch', back: 'Measurement pitch = real sample spacing. Display pitch = resampled/visualisation grid. Finer display grids only interpolate.' },
    { id: 'm21-f15', front: 'SinceVision SR7050 key specs (verified, product page)', back: '3200 points/profile, Z repeatability 0.2 µm, Z range 8.8 mm, X spacing 10 µm, 1250–10000 Hz, 405 nm.' },
  ],
  exercises: [
    {
      id: 'm21-e1',
      title: 'Robot scan pitch table at 2500 mm/s',
      difficulty: 'foundation',
      prompt:
        'A profiler on a robot moves at 2500 mm/s. (a) Convert the speed to m/s and m/min. (b) Compute the profile pitch at 1, 5, 10 and 25 kHz. (c) Compute the profile rate needed for 1 mm, 0.5 mm and 0.1 mm pitch. (d) A sensor tops out at 10 kHz. What is the finest feasible pitch at 2500 mm/s, and what robot speed would give 0.1 mm?',
      hints: ['Δy = v / f', 'Keep v in mm/s and f in Hz, so Δy comes out in mm.'],
      solution: String.raw`(a) $2500$ mm/s $= 2.5$ m/s $= 2.5\times 60 = 150$ m/min.

(b) $\Delta y = 2500/1000 = 2.5$ mm; $2500/5000 = 0.5$ mm; $2500/10\,000 = 0.25$ mm; $2500/25\,000 = 0.1$ mm.

(c) $f = 2500/1 = 2500$ Hz; $2500/0.5 = 5000$ Hz; $2500/0.1 = 25\,000$ Hz.

(d) At 10 kHz the finest pitch is $2500/10\,000 = 0.25$ mm (a finer pitch is impossible at this speed). For 0.1 mm at 10 kHz: $v = \Delta y \cdot f = 0.1 \times 10\,000 = 1000$ mm/s.`,
    },
    {
      id: 'm21-e2',
      title: 'Encoder divider design',
      difficulty: 'intermediate',
      prompt:
        'A conveyor roller with 200 mm circumference carries a 2048 PPR quadrature encoder decoded ×4. The target pitch is 0.5 mm and the maximum belt speed is 2500 mm/s. Find mm/count, the divider, the actual pitch, the resulting profile rate at max speed and the encoder count frequency.',
      hints: ['Counts per revolution = PPR × 4.', 'The divider must be an integer.'],
      solution: String.raw`Counts/rev $= 2048\times 4 = 8192$. mm/count $= 200/8192 = 0.024414$ mm.

Divider $= 0.5/0.024414 = 20.48 \Rightarrow 20$. Actual pitch $= 20 \times 0.024414 = 0.4883$ mm.

Profile rate at 2500 mm/s $= 2500/0.4883 = 5120$ Hz. Count frequency $= 2500/0.024414 = 102\,400$ counts/s (≈ 25.6 kHz per A/B channel).

Check that 5120 Hz is within the sensor's max profile rate at the chosen ROI/exposure, and 102.4 kcounts/s is within the encoder input limit.`,
    },
    {
      id: 'm21-e3',
      title: 'Transform a profile point to the robot base',
      difficulty: 'advanced',
      prompt:
        'Sensor point $p_S = (12, 0, 150)$ mm. Hand-eye transform: pure translation (0, 0, 100) mm from sensor to tool frame. Robot flange pose: translation (800, 200, 600) mm and rotation 180° about x. Find $p_B$. Then estimate the extra error if the pose was taken 200 µs too late at 2500 mm/s along base x.',
      hints: [String.raw`$R_x(180°) = \mathrm{diag}(1,-1,-1)$`, 'Error = v · Δt.'],
      solution: String.raw`Tool frame: $p_T = (12, 0, 150+100) = (12, 0, 250)$.

Base frame: $R p_T + t = (12, 0, -250) + (800, 200, 600) = (812, 200, 350)$ mm.

Timing error: $e = 2500 \times 200\times10^{-6} = 0.5$ mm along x. The point would be placed at about $x = 812.5$ mm instead of 812 mm (the sign depends on the direction of travel). A constant latency like this can be calibrated with a bidirectional edge scan.`,
    },
    {
      id: 'm21-e4',
      title: 'Choose a triangulation angle',
      difficulty: 'intermediate',
      prompt:
        'Object-space pixel = 20 µm, repeatable sub-pixel = 1/8 px, 512 usable rows. Compare θ = 20° and θ = 40° for z resolution, z range, and shadow width behind a 5 mm step.',
      hints: [String.raw`$\delta z = 2.5\,\mu m / \sin\theta$`, String.raw`$Z_{range} = 512 \times 20\,\mu m / \sin\theta$`, 'Shadow ≈ h · tan θ.'],
      solution: String.raw`$\sin 20° = 0.342$, $\sin 40° = 0.643$; $\tan 20° = 0.364$, $\tan 40° = 0.839$.

θ = 20°: $\delta z = 2.5/0.342 = 7.31$ µm; range $= 10.24/0.342 = 29.9$ mm; shadow $= 5\times0.364 = 1.82$ mm.

θ = 40°: $\delta z = 2.5/0.643 = 3.89$ µm; range $= 10.24/0.643 = 15.9$ mm; shadow $= 5\times0.839 = 4.20$ mm.

40° gives about 1.9× finer z but half the range and 2.3× wider shadows. Choose according to the part's step heights and the required z precision.`,
    },
  ],
  references: [
    { title: 'SinceVision SR7050 3D laser profiler product page', url: 'https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sr-series/sr7000/sr7050', source: 'SinceVision' },
    { title: 'SinceVision SR7060 product page', url: 'https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sr-series/sr7000/sr7060', source: 'SinceVision' },
    { title: 'SinceVision SR71600 product page', url: 'https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sr-series/sr7000/sr71600', source: 'SinceVision' },
    { title: 'SinceVision SRI7000 series overview', url: 'https://www.sincevision.com/industrial-sensors/3d-laser-profilers/sri-series/sri7000', source: 'SinceVision' },
    { title: 'R. Y. Tsai, R. K. Lenz — A New Technique for Fully Autonomous and Efficient 3D Robotics Hand/Eye Calibration (IEEE T-RA, 1989)', url: 'https://doi.org/10.1109/70.34770', source: 'IEEE' },
    { title: 'OpenCV calibrateHandEye documentation', url: 'https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html', source: 'OpenCV' },
    { title: 'R. B. Fisher, D. K. Naidu — A Comparison of Algorithms for Subpixel Peak Detection (1996)', url: 'https://homepages.inf.ed.ac.uk/rbf/PAPERS/subpixel.pdf', source: 'University of Edinburgh' },
    { title: 'IEC 60825-1 Safety of laser products', url: 'https://webstore.iec.ch/en/publication/3587', source: 'IEC' },
  ],
  tags: ['laser triangulation', 'line scanner', 'profile', 'profile pitch', 'encoder', 'Scheimpflug', 'robot', 'hand-eye calibration', 'point cloud', 'SinceVision'],
};

export default meta;
