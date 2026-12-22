import type { Exercise, Flashcard } from '@/content/types';

export const flashcards: Flashcard[] = [
  { id: 'm17-f1', front: 'Frame buffer', back: 'DDR memory in the camera that absorbs readout bursts and holds frames for resend or host back-pressure.' },
  { id: 'm17-f2', front: 'What lives in camera flash?', back: 'FPGA bitstream / firmware (often with golden image), GenICam XML, factory calibration, user sets, serial/MAC.' },
  { id: 'm17-f3', front: 'FPGA role in a camera', back: 'Sensor receiver (deskew, decode), pixel pipeline (DPC, LUT, binning), DDR control, packetiser, trigger logic.' },
  { id: 'm17-f4', front: 'MIPI port vs lane', back: 'Port = one logical CSI-2 link; lane = a physical differential pair (D-PHY) or trio (C-PHY) inside it.' },
  { id: 'm17-f5', front: 'D-PHY wire count', back: '1 clock lane + N data lanes (N = 1, 2, 4), each a pair: 4 lanes → 10 wires.' },
  { id: 'm17-f6', front: 'CSI-2 long packet', back: '32-bit header (Data ID = VC + DT, 16-bit word count, ECC) + payload + 16-bit CRC.' },
  { id: 'm17-f7', front: 'CSI-2 data type RAW10', back: '0x2B; 4 pixels packed into 5 bytes.' },
  { id: 'm17-f8', front: 'PLL output frequency', back: String.raw`$f_{out} = f_{ref} \cdot N / (M \cdot P)$ — multiplies a crystal reference to the needed clocks.` },
  { id: 'm17-f9', front: 'Opto-isolated input', back: 'LED + phototransistor: galvanic isolation from PLC ground; adds µs-level propagation delay.' },
  { id: 'm17-f10', front: 'Why one-frame-late exposure changes?', back: 'Sensor registers are double-buffered and latched at frame boundaries; the I²C write also takes time.' },
  { id: 'm17-f11', front: 'Vision Processor D4 (verified features)', back: '28 nm; 5 MIPI ports at up to 750 Mbps/lane; USB 2.0/3.1 Gen 1 or MIPI host; hardware rectification; laser control; SPI flash; I²C; GPIO.' },
  { id: 'm17-f12', front: 'RealSense disparity search range', back: '126 disparities (Intel BKM tuning guide) → Z_min ≈ f_px·B/126.' },
  { id: 'm17-f13', front: 'Dark-current temperature rule of thumb', back: 'Roughly doubles every ~6–8 °C (sensor-specific estimate).' },
  { id: 'm17-f14', front: 'PoE 802.3af / 802.3at PD power', back: '12.95 W / 25.5 W available at the powered device.' },
];

export const exercises: Exercise[] = [
  {
    id: 'm17-e1',
    title: 'Size a MIPI link',
    difficulty: 'intermediate',
    prompt:
      'A 2448 × 2048 sensor outputs RAW12 at 60 fps over MIPI D-PHY. Assume 12 % blanking/protocol overhead. (a) What aggregate rate is required? (b) What per-lane rate is needed with 2 and with 4 lanes? (c) Your SoC receiver supports 1.5 Gbit/s per lane — which configuration works?',
    hints: ['Payload = W × H × bits × fps.', 'Multiply by 1.12, then divide by the lane count.'],
    solution: String.raw`(a) Payload $= 2448 \times 2048 \times 12 \times 60 = 3{,}609{,}722{,}880$ bit/s ≈ 3.61 Gbit/s. With 12 % overhead: $3.61 \times 1.12 \approx 4.04$ Gbit/s.

(b) 2 lanes: $4.04/2 \approx 2.02$ Gbit/s per lane. 4 lanes: $4.04/4 \approx 1.01$ Gbit/s per lane.

(c) Only the **4-lane** configuration fits under 1.5 Gbit/s per lane (≈ 67 % utilisation). With 2 lanes you would have to drop to about $60 \times 1.5/2.02 \approx 44$ fps or switch to RAW10.`,
  },
  {
    id: 'm17-e2',
    title: 'Frame-buffer burst capacity',
    difficulty: 'intermediate',
    prompt:
      'A GigE camera has a 128 MiB frame buffer. It captures 1920 × 1200 Mono8 images in bursts at 160 fps; the link sustains 50 fps for this format. (a) How many frames fit in the buffer? (b) How long can a burst last without dropping frames? (c) How many frames are captured in that time?',
    hints: ['128 MiB = 134,217,728 bytes.', 'Fill rate = sensor fps − link fps.'],
    solution: String.raw`(a) Frame $= 1920 \times 1200 = 2{,}304{,}000$ bytes. $134{,}217{,}728 / 2{,}304{,}000 = 58.25$ → **58 frames**.

(b) Fill rate $= 160 - 50 = 110$ frames/s. $t = 58/110 \approx 0.527$ s.

(c) Captured $= 160 \times 0.527 \approx 84$ frames (58 stored + ≈26 transmitted during the burst). After that, the camera can only sustain 50 fps.`,
  },
  {
    id: 'm17-e3',
    title: 'Trigger timing budget',
    difficulty: 'intermediate',
    prompt:
      'A part moves at 2 m/s past a light barrier. The opto-coupler input delay is 3 µs, the debounce 5 µs, TriggerDelay 0 µs and the sensor exposure-start latency 12 µs (global shutter). (a) Total latency? (b) How far does the part move in that time? (c) The latency jitter is ±1 µs — what is the position uncertainty, and how would you compensate the fixed part?',
    hints: ['Add the latencies.', 'Distance = speed × time.'],
    solution: String.raw`(a) $3 + 5 + 0 + 12 = 20$ µs.

(b) $2\ \text{m/s} \times 20\ \mu\text{s} = 40\ \mu\text{m}$.

(c) $2\ \text{m/s} \times 1\ \mu\text{s} = 2\ \mu\text{m}$ jitter, which is negligible for most inspection. The fixed 40 µm offset is compensated by moving the light barrier or by calibrating the expected position offset. If needed, use TriggerDelay to place the part exactly, since a constant delay is repeatable.`,
  },
  {
    id: 'm17-e4',
    title: 'RealSense D405 minimum distance from the disparity range',
    difficulty: 'advanced',
    prompt:
      'The D405 has an 18 mm baseline; its OV9782 imagers have a 90° horizontal FOV. Intel states a 126-disparity search range. Estimate Z_min at 1280-pixel and 848-pixel width and compare with the datasheet (100 mm at 1280 × 720, 70 mm at 848 × 480).',
    hints: [String.raw`$f_{px} = (W/2)/\tan(\text{HFOV}/2)$.`, String.raw`$Z_{min} = f_{px} B / 126$.`],
    solution: String.raw`1280 wide: $f = 640/\tan 45° = 640$ px. $Z_{min} = 640 \times 18 / 126 = 91.4$ mm.

848 wide: $f = 424$ px. $Z_{min} = 424 \times 18/126 = 60.6$ mm.

The datasheet values (100 mm and 70 mm) are about 10–15 % larger. That is consistent: the model ignores the depth-FOV crop, lens distortion, and the margin Intel builds into a guaranteed specification. The scaling $Z_{min} \propto W$ is confirmed: $100/70 \approx 1.43$ vs $1280/848 \approx 1.51$. (The 90° FOV and the simple pinhole model are assumptions.)`,
  },
];
