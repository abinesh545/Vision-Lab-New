import type { ModuleMeta } from '@/content/types';

const meta: ModuleMeta = {
  id: 'm14',
  number: 14,
  slug: 'acquisition-timing',
  title: 'FPS, Exposure & Acquisition',
  summary:
    'The timing model of image acquisition: frame interval, exposure, sensor readout, overlap, ROI/binning, triggering, buffers, dropped frames, motion blur, latency and throughput.',
  domain: 'data',
  difficulty: 'intermediate',
  estimatedMinutes: 75,
  prerequisites: ['m06', 'm13'],
  related: ['m11', 'm13', 'm15', 'm16', 'm17', 'm23'],
  keyFormulas: [
    { label: 'Frame interval', latex: String.raw`T = \frac{1}{f}`, calcId: 'fps-interval' },
    { label: 'Motion blur in pixels', latex: String.raw`b_{px} = \frac{v \, t_{exp}}{s_{mm/px}}`, calcId: 'motion-blur' },
    { label: 'Overlapped global-shutter frame-rate limit (model)', latex: String.raw`f_{max} \approx \frac{1}{\max(t_{exp},\, t_{ro})}` },
    { label: 'Non-overlapped frame-rate limit (model)', latex: String.raw`f_{max} \approx \frac{1}{t_{exp} + t_{ro}}` },
    { label: 'Sensor readout time', latex: String.raw`t_{ro} \approx N_{rows} \, t_{row}` },
    { label: 'Pipeline throughput', latex: String.raw`f_{max} = \min\left(f_{sensor}, \frac{R_{link}}{B_{frame}}, \frac{N_{workers}}{t_{proc}}, f_{trigger}\right)` },
  ],
  calculators: ['fps-interval', 'motion-blur', 'camera-bandwidth'],
  simulations: ['camera-sensor', 'bandwidth-pipeline'],
  quiz: [
    {
      id: 'm14-q1',
      question: 'A camera runs at 125 fps. What is the frame interval?',
      options: ['125 ms', '12.5 ms', '8 ms', '0.8 ms'],
      answer: 2,
      explanation: 'T = 1/f = 1/125 s = 0.008 s = 8 ms.',
      difficulty: 'foundation',
    },
    {
      id: 'm14-q2',
      question: 'Global shutter, overlapped mode, exposure 2 ms, readout 10 ms. Sensor-limited maximum frame rate (simplified model)?',
      options: ['83.3 fps', '100 fps', '500 fps', '120 fps'],
      answer: 1,
      explanation: 'Overlapped: f ≈ 1/max(2, 10) ms = 1/10 ms = 100 fps. Non-overlapped would be 1/12 ms = 83.3 fps.',
      difficulty: 'intermediate',
    },
    {
      id: 'm14-q3',
      question: 'On a typical column-parallel-ADC CMOS sensor, which ROI change raises the sensor-limited frame rate most?',
      options: ['Halving the width', 'Halving the height', 'Moving OffsetX', 'Changing the pixel format to RGB'],
      answer: 1,
      explanation: 'A whole row is converted in one row time, so readout time scales with the number of rows. Width mostly affects bandwidth.',
      difficulty: 'intermediate',
    },
    {
      id: 'm14-q4',
      question: 'Speed 500 mm/s, pixel size in object space 0.05 mm/px, exposure 200 µs. Motion blur?',
      options: ['0.5 px', '1 px', '2 px', '10 px'],
      answer: 2,
      explanation: 'b = v·t/s = 500 × 0.0002 / 0.05 = 2 px.',
      difficulty: 'foundation',
    },
    {
      id: 'm14-q5',
      question: 'What does a global shutter eliminate?',
      options: ['Motion blur', 'Rolling-shutter skew', 'Shot noise', 'Dropped frames'],
      answer: 1,
      explanation: 'All rows expose simultaneously, so there is no row-to-row time skew. Blur still occurs during the exposure.',
      difficulty: 'foundation',
    },
    {
      id: 'm14-q6',
      question: 'Parts move at 2 m/s. Trigger jitter is ±0.5 ms. Positional uncertainty at the moment of exposure?',
      options: ['±0.1 mm', '±1 mm', '±4 mm', '±10 mm'],
      answer: 1,
      explanation: 'Δx = v·Δt = 2000 mm/s × 0.0005 s = 1 mm.',
      difficulty: 'intermediate',
    },
    {
      id: 'm14-q7',
      question: 'In read-noise-limited conditions, 2 × 2 charge binning improves SNR by about…',
      options: ['√2', '2', '4', '16'],
      answer: 2,
      explanation: 'Signal ×4, read noise added once → SNR ×4. Digital binning would add read noise four times (×2 in noise) → SNR ×2.',
      difficulty: 'advanced',
    },
    {
      id: 'm14-q8',
      question: 'Processing takes 30 ms per frame on one thread and the camera delivers 50 fps. What happens with a very large buffer pool?',
      options: ['Nothing — buffers absorb it', 'Latency grows without bound until buffers run out, then frames drop', 'The camera slows down automatically', 'Frames are compressed'],
      answer: 1,
      explanation: 'Consumption (33.3 fps) is below production (50 fps). Buffers only absorb bursts; a sustained mismatch fills any finite queue.',
      difficulty: 'intermediate',
    },
    {
      id: 'm14-q9',
      question: 'Which statement about pipelining is correct?',
      options: ['It reduces the latency of each frame', 'It raises throughput to the rate of the slowest stage', 'It removes the need for buffers', 'It only works with rolling shutters'],
      answer: 1,
      explanation: 'Pipelining overlaps stages working on different frames: throughput = slowest stage; latency = sum of stages (unchanged or slightly worse).',
      difficulty: 'intermediate',
    },
    {
      id: 'm14-q10',
      question: 'Sensor limit 122 fps, link limit 76 fps, processing limit 80 fps, trigger rate 100 Hz. Resulting frame rate?',
      options: ['122 fps', '100 fps', '80 fps', '76 fps'],
      answer: 3,
      explanation: 'The pipeline runs at the minimum of all limits: 76 fps (link-limited). Triggers above that rate are lost.',
      difficulty: 'intermediate',
    },
    {
      id: 'm14-q11',
      question: 'What is the main drawback of decimation (row/column skipping) compared with binning?',
      options: ['It increases data rate', 'It aliases and gives no SNR gain', 'It requires a global shutter', 'It changes the pixel format'],
      answer: 1,
      explanation: 'Skipping samples without low-pass filtering aliases fine detail, and no light from skipped pixels is used.',
      difficulty: 'intermediate',
    },
  ],
  flashcards: [
    { id: 'm14-f1', front: 'Frame interval formula', back: '$T = 1/f$ — e.g. 60 fps → 16.667 ms.' },
    { id: 'm14-f2', front: 'Throughput vs latency', back: 'Throughput = rate of the slowest pipelined stage. Latency = sum of all stage durations for one frame.' },
    { id: 'm14-f3', front: 'Overlapped exposure', back: 'Frame n+1 is exposed while frame n is read out (needs a global-shutter storage node). Model: $f_{max} \\approx 1/\\max(t_{exp}, t_{ro})$.' },
    { id: 'm14-f4', front: 'Non-overlapped exposure', back: 'Exposure and readout run sequentially. Model: $f_{max} \\approx 1/(t_{exp}+t_{ro})$.' },
    { id: 'm14-f5', front: 'Readout time model', back: '$t_{ro} \\approx N_{rows} \\cdot t_{row}$ + overhead (column-parallel ADCs convert a whole row at once).' },
    { id: 'm14-f6', front: 'Motion blur in pixels', back: '$b = v\\,t_{exp}/s$ with $s$ = object-space mm per pixel.' },
    { id: 'm14-f7', front: 'Rolling-shutter skew', back: 'Row-to-row exposure offset; total skew ≈ rows × row time. A geometric distortion, distinct from blur.' },
    { id: 'm14-f8', front: 'Hardware vs software trigger jitter', back: 'Hardware: typically sub-µs to a few µs. Software: ms-level and non-deterministic. Position error = v × jitter.' },
    { id: 'm14-f9', front: 'Charge vs digital binning', back: 'Charge: read noise added once per binned pixel. Digital: added per original pixel. Same SNR gain when shot-noise-limited.' },
    { id: 'm14-f10', front: 'Decimation', back: 'Skipping rows/columns: less data, possibly faster readout, no SNR gain, aliasing.' },
    { id: 'm14-f11', front: 'Detecting dropped frames', back: 'Gaps in frame ID / block ID, or timestamp gaps > 1.5 × frame interval.' },
    { id: 'm14-f12', front: 'Buffer pool sizing', back: 'Depth ≈ worst stall duration × fps + frames in flight + margin. Absorbs bursts only.' },
    { id: 'm14-f13', front: 'Encoder triggering', back: 'Triggers spaced in distance (pulses per mm ÷ divider) rather than time — immune to conveyor speed variation.' },
    { id: 'm14-f14', front: 'Overtrigger', back: 'A trigger arriving while the camera cannot start a new exposure; it is ignored and the frame never exists.' },
  ],
  exercises: [
    {
      id: 'm14-e1',
      title: 'Exposure for a fast web',
      difficulty: 'foundation',
      prompt:
        'A web moves at 2 m/s. A 4096-px-wide camera images a 200 mm field of view. The blur budget is 0.5 px. What is the maximum exposure time? How much less light is collected than at 100 µs?',
      hints: ['Object-space pixel size s = FOV / pixels.', 'Rearrange b = v·t/s for t.'],
      solution: String.raw`$s = 200/4096 = 0.048828$ mm/px. $v = 2000$ mm/s.

$$t_{max} = \frac{b\,s}{v} = \frac{0.5 \times 0.048828}{2000} = 1.2207\times10^{-5}\ \text{s} \approx 12.2\ \mu s$$

Light collected relative to 100 µs: $12.2/100 = 0.122$, i.e. about 8.2× less. A pulsed (strobed) LED delivering high peak intensity is required.`,
    },
    {
      id: 'm14-e2',
      title: 'Sensor, link and ROI limits',
      difficulty: 'intermediate',
      prompt:
        'A global-shutter sensor of 1920 × 1200 has a row time of 7.5 µs. Exposure is 3 ms, Mono8, no padding. The GigE link delivers an estimated 115 MB/s of usable payload (decimal MB). (a) Sensor-limited fps, overlapped and non-overlapped. (b) Link-limited fps. (c) Repeat (a) and (b) for a 1920 × 600 ROI and give the resulting frame rate.',
      hints: ['t_ro = rows × t_row.', 'Link-limited fps = usable bytes/s ÷ frame bytes.'],
      solution: String.raw`(a) $t_{ro} = 1200 \times 7.5\ \mu s = 9.0$ ms. Overlapped: $1/\max(3, 9)\ \text{ms} = 111.1$ fps. Non-overlapped: $1/12\ \text{ms} = 83.3$ fps.

(b) Frame $= 1920 \times 1200 = 2\,304\,000$ B $= 2.304$ MB. Link: $115/2.304 = 49.9$ fps → resulting ≈ 49.9 fps (link-limited).

(c) $t_{ro} = 600 \times 7.5\ \mu s = 4.5$ ms; exposure 3 ms < 4.5 ms so overlapped limit $= 1/4.5\ \text{ms} = 222.2$ fps (non-overlapped $1/7.5\ \text{ms} = 133.3$ fps). Frame $= 1\,152\,000$ B → link limit $115/1.152 = 99.8$ fps. Resulting ≈ 99.8 fps, still link-limited.`,
    },
    {
      id: 'm14-e3',
      title: 'Latency budget and reject-gate position',
      difficulty: 'advanced',
      prompt:
        'Hardware trigger delay 10 µs, exposure 0.5 ms, readout 6 ms, frame 3 MB sent over a link with 300 MB/s usable throughput after readout completes (store-and-forward), driver delivery 1 ms, processing 18 ms, reject actuator response 15 ms. Parts move at 1.2 m/s. (a) Trigger-to-decision latency. (b) Minimum distance between camera and reject gate. (c) Maximum throughput with one processing thread.',
      hints: ['Transmission time = bytes / usable rate.', 'Distance = speed × total time until the actuator acts.'],
      solution: String.raw`(a) Transmission $= 3/300\ \text{s} = 10$ ms. Latency $= 0.01 + 0.5 + 6 + 10 + 1 + 18 = 35.51$ ms.

(b) Time until the actuator acts $= 35.51 + 15 = 50.51$ ms. Distance $= 1200\ \text{mm/s} \times 0.05051\ \text{s} = 60.6$ mm minimum — add margin for jitter (e.g. design at ≥ 80 mm).

(c) Stage limits: sensor (overlapped) $1/6\ \text{ms} = 166.7$ fps; link $300/3 = 100$ fps; processing $1/18\ \text{ms} = 55.6$ fps. Throughput ≈ 55.6 fps, processing-limited.`,
    },
    {
      id: 'm14-e4',
      title: 'Buffer pool for a stalled consumer',
      difficulty: 'intermediate',
      prompt:
        'A 100 fps camera produces 2 MB frames. Garbage collection in the application can stall processing for up to 180 ms. How many buffers (with 2 in flight and ~40 % margin) and how much RAM do you need?',
      solution: String.raw`Frames during stall: $0.18 \times 100 = 18$. Plus 2 in flight: 20. With 40 % margin: $20 \times 1.4 = 28$ buffers. RAM: $28 \times 2$ MB $= 56$ MB. This only helps if average processing time is below 10 ms/frame.`,
    },
  ],
  references: [
    { title: 'Basler documentation: Overlapping Image Acquisition', url: 'https://docs.baslerweb.com/overlapping-image-acquisition', source: 'Basler AG' },
    { title: 'Basler documentation: Sensor Readout Time', url: 'https://docs.baslerweb.com/sensor-readout-time', source: 'Basler AG' },
    { title: 'GenICam standard (SFNC, GenTL)', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' },
    { title: 'A3 Vision Standards (GigE Vision, USB3 Vision, Camera Link)', url: 'https://www.automate.org/vision/vision-standards/vision-standards', source: 'A3' },
    { title: 'EMVA 1288 Standard for Characterization of Image Sensors and Cameras', url: 'https://www.emva.org/standards-technology/emva-1288/', source: 'EMVA' },
  ],
  tags: ['fps', 'frame rate', 'exposure', 'readout', 'overlap', 'roi', 'binning', 'decimation', 'trigger', 'jitter', 'motion blur', 'latency', 'buffers', 'dropped frames', 'rolling shutter'],
};

export default meta;
