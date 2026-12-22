import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { fpsToInterval, intervalToFps, maxFrameRate } from '@/lib/calc/acquisition';
import { tex } from '@/lib/calc/validate';
import { formatDuration, sig } from '@/lib/units';

const def: CalculatorDef = {
  id: 'fps-interval',
  number: 12,
  title: 'Frame rate, interval & maximum fps',
  category: 'Acquisition',
  description: 'Convert frame rate ↔ frame interval, and find the maximum achievable frame rate from exposure, sensor readout (overlapped or not) and link transmission time.',
  formula: 'T = \\frac{1}{f_{fps}}',
  modeFormulas: {
    fps: 'T = \\frac{1}{f_{fps}}, \\qquad \\text{duty} = \\frac{t_{exp}}{T}',
    interval: 'f_{fps} = \\frac{1}{T}',
    max: 'f_{max} = \\min\\!\\left( \\frac{1}{T_{timing}},\\ \\frac{R_{link}}{S_{frame}},\\ f_{sensor} \\right),\\quad T_{timing} = \\begin{cases} t_{exp} + t_{read} & \\text{non-overlapped} \\\\ \\max(t_{exp}, t_{read}) & \\text{overlapped} \\end{cases}',
  },
  variables: [
    { symbol: 'f_fps', latex: 'f_{fps}', description: 'Frame rate', unit: 'fps (1/s)' },
    { symbol: 'T', description: 'Frame interval (period between frame starts)', unit: 's' },
    { symbol: 't_exp', latex: 't_{exp}', description: 'Exposure (integration) time', unit: 's' },
    { symbol: 't_read', latex: 't_{read}', description: 'Sensor readout time per frame', unit: 's' },
    { symbol: 'S_frame', latex: 'S_{frame}', description: 'Bytes transmitted per frame', unit: 'B' },
    { symbol: 'R_link', latex: 'R_{link}', description: 'Usable link throughput', unit: 'B/s' },
    { symbol: 'f_sensor', latex: 'f_{sensor}', description: 'Camera rated maximum frame rate (datasheet)', unit: 'fps' },
  ],
  assumptions: [
    'Free-running acquisition with constant exposure; trigger latency and jitter are ignored.',
    'Non-overlapped: the next exposure starts only after readout finishes. Overlapped: exposure of frame n+1 runs during readout of frame n (typical global-shutter "overlapped" mode).',
    'Link limit assumes frames are streamed back-to-back with no camera-side buffering; camera frame buffers can absorb short bursts above this rate.',
    'Rolling-shutter sensors have their own line-time model; treat t_read as the full-frame readout time.',
  ],
  practicalNotes: [
    'The theoretical maximum is set by the slowest of sensor timing, link throughput and the datasheet limit. In practice, ROI, binning, pixel format and bandwidth-limit (DeviceLinkThroughputLimit) settings change the readout time and therefore the frame rate.',
    'Always read back AcquisitionResultingFrameRate (GenICam SFNC) from the camera — it accounts for sensor-specific overheads this model omits.',
  ],
  inputs: [
    { key: 'fps', label: 'Frame rate', unit: 'fps', default: 30, min: 0, exclusiveMin: true, modes: ['fps'] },
    { key: 'interval', label: 'Frame interval', unit: 'ms', default: 33.333, min: 0, exclusiveMin: true, modes: ['interval'] },
    { key: 'exposure', label: 'Exposure time', unit: 'µs', default: 10000, min: 0, exclusiveMin: true, modes: ['fps', 'max'] },
    { key: 'readout', label: 'Sensor readout time', unit: 'ms', default: 10, min: 0, exclusiveMin: true, modes: ['max'] },
    {
      key: 'overlap', label: 'Exposure / readout', type: 'select', default: 'overlapped', modes: ['max'],
      options: [{ value: 'overlapped', label: 'Overlapped (global shutter)' }, { value: 'sequential', label: 'Non-overlapped (sequential)' }],
    },
    { key: 'frameMB', label: 'Frame size on the link', unit: 'MB', default: 5.013504, min: 0, modes: ['max'], help: '0 = ignore the link limit. 2448×2048 Mono8 = 5.0135 MB.' },
    { key: 'linkMBps', label: 'Usable link throughput', unit: 'MB/s', default: 115, min: 0, modes: ['max'], help: '0 = ignore. Estimates: GigE ≈ 115, USB 5Gbps ≈ 400 MB/s.' },
    { key: 'sensorFps', label: 'Camera max fps (datasheet)', unit: 'fps', default: 0, min: 0, modes: ['max'], help: '0 = ignore.' },
  ],
  modes: [
    { id: 'fps', label: 'fps → interval', description: 'Frame period from frame rate, with exposure duty check' },
    { id: 'interval', label: 'interval → fps' },
    { id: 'max', label: 'Maximum fps', description: 'From exposure, readout and link limits' },
  ],
  presets: [
    { name: '30 fps, 10 ms exposure', mode: 'fps', values: { fps: 30, exposure: 10000 } },
    { name: '60 fps, 5 ms exposure', mode: 'fps', values: { fps: 60, exposure: 5000 } },
    { name: '2 ms interval → fps', mode: 'interval', values: { interval: 2 } },
    { name: '5 MP Mono8 on GigE', description: '2448×2048 Mono8 (5.01 MB), 1 ms exposure, 8 ms readout, ≈115 MB/s usable GigE: the link limits the rate to ≈23 fps.', mode: 'max', values: { exposure: 1000, readout: 8, overlap: 'overlapped', frameMB: 5.013504, linkMBps: 115, sensorFps: 0 } },
    { name: '5 MP Mono8 on USB 5Gbps', description: 'Same camera on USB 5Gbps (≈400 MB/s usable estimate): readout-limited.', mode: 'max', values: { exposure: 1000, readout: 8, overlap: 'overlapped', frameMB: 5.013504, linkMBps: 400, sensorFps: 0 } },
    { name: 'Long exposure, sequential', mode: 'max', values: { exposure: 20000, readout: 10, overlap: 'sequential', frameMB: 0, linkMBps: 0, sensorFps: 0 } },
  ],
  compute(v, mode) {
    if (mode === 'interval') {
      const T = (v.interval as number) / 1e3;
      const f = intervalToFps(T);
      return {
        results: [
          { label: 'Frame rate', value: f, unit: 'fps', kind: 'theoretical', highlight: true },
          { label: 'Frame interval', value: T * 1e3, unit: 'ms' },
          { label: 'Frames per minute', value: f * 60, unit: 'frames' },
        ],
        steps: [{ label: 'Frame rate', latex: `f_{fps} = \\frac{1}{${tex(T)}\\ \\text{s}} = ${tex(f)}\\ \\text{fps}` }],
      };
    }
    if (mode === 'max') {
      const exp = (v.exposure as number) / 1e6;
      const read = (v.readout as number) / 1e3;
      const overlapped = v.overlap === 'overlapped';
      const frameB = (v.frameMB as number) * 1e6;
      const linkB = (v.linkMBps as number) * 1e6;
      if ((frameB > 0) !== (linkB > 0)) throw new CalcValidationError('Enter both frame size and link throughput, or set both to 0 to ignore the link limit.', frameB > 0 ? 'linkMBps' : 'frameMB');
      const r = maxFrameRate({ exposureS: exp, readoutS: read, overlapped, frameBytes: frameB, linkBytesPerS: linkB, sensorMaxFps: v.sensorFps as number });
      const warnings: string[] = [];
      if (r.limitedBy === 'link') warnings.push(`The link, not the sensor, limits the frame rate (${sig(r.linkFps, 4)} fps vs ${sig(r.timingFps, 4)} fps sensor timing). Use a packed/smaller pixel format, ROI, compression or a faster interface.`);
      if (overlapped && exp < read) warnings.push('In overlapped mode exposure shorter than readout does not raise the frame rate — readout is the bottleneck.');
      return {
        results: [
          { label: 'Maximum frame rate', value: r.maxFps, unit: 'fps', kind: 'theoretical', highlight: true },
          { label: 'Limited by', value: r.limitedBy },
          { label: 'Minimum frame interval', value: 1e3 / r.maxFps, unit: 'ms' },
          { label: 'Sensor timing limit', value: r.timingFps, unit: 'fps', kind: 'theoretical' },
          { label: 'Link limit', value: Number.isFinite(r.linkFps) ? r.linkFps : 'not considered', unit: Number.isFinite(r.linkFps) ? 'fps' : undefined, kind: 'practical' },
          { label: 'Transmission time per frame', value: Number.isFinite(r.transmitS) ? r.transmitS * 1e3 : 'not considered', unit: Number.isFinite(r.transmitS) ? 'ms' : undefined, kind: 'practical' },
        ],
        steps: [
          overlapped
            ? { label: 'Timing period (overlapped)', latex: `T_{timing} = \\max(${tex(exp * 1e3)},\\ ${tex(read * 1e3)})\\ \\text{ms} = ${tex(r.timingPeriodS * 1e3)}\\ \\text{ms}` }
            : { label: 'Timing period (non-overlapped)', latex: `T_{timing} = ${tex(exp * 1e3)} + ${tex(read * 1e3)} = ${tex(r.timingPeriodS * 1e3)}\\ \\text{ms}` },
          { label: 'Sensor timing limit', latex: `f_{timing} = \\frac{1}{${tex(r.timingPeriodS)}\\ \\text{s}} = ${tex(r.timingFps)}\\ \\text{fps}` },
          ...(Number.isFinite(r.linkFps)
            ? [{ label: 'Link limit', latex: `f_{link} = \\frac{${tex(linkB / 1e6)}\\ \\text{MB/s}}{${tex(frameB / 1e6)}\\ \\text{MB}} = ${tex(r.linkFps)}\\ \\text{fps}\\quad (t_{tx} = ${tex(r.transmitS * 1e3)}\\ \\text{ms})` }]
            : []),
          { label: 'Overall', value: `${sig(r.maxFps, 5)} fps (period ${formatDuration(1 / r.maxFps)}), limited by ${r.limitedBy}` },
        ],
        warnings,
      };
    }
    // mode fps
    const f = v.fps as number;
    const T = fpsToInterval(f);
    const exp = (v.exposure as number) / 1e6;
    if (exp > T) throw new CalcValidationError(`Exposure (${sig(exp * 1e3, 4)} ms) is longer than the frame interval (${sig(T * 1e3, 4)} ms) — reduce exposure or frame rate.`, 'exposure');
    const duty = exp / T;
    const warnings: string[] = [];
    if (duty > 0.9) warnings.push('Exposure uses > 90 % of the frame interval: in non-overlapped mode there is almost no time left for readout, so the camera will drop below the requested rate.');
    return {
      results: [
        { label: 'Frame interval', value: T * 1e3, unit: 'ms', kind: 'theoretical', highlight: true },
        { label: 'Frame interval (µs)', value: T * 1e6, unit: 'µs' },
        { label: 'Exposure duty cycle', value: duty * 100, unit: '%' },
        { label: 'Time left after exposure', value: (T - exp) * 1e3, unit: 'ms', kind: 'practical' },
      ],
      steps: [
        { label: 'Frame interval', latex: `T = \\frac{1}{${tex(f)}\\ \\text{fps}} = ${tex(T * 1e3)}\\ \\text{ms}` },
        { label: 'Exposure duty cycle', latex: `\\frac{t_{exp}}{T} = \\frac{${tex(exp * 1e3)}}{${tex(T * 1e3)}} = ${tex(duty * 100, 4)}\\,\\%` },
      ],
      warnings,
    };
  },
  relatedModules: ['m14', 'm06', 'm15'],
  references: [
    { title: 'GenICam SFNC — AcquisitionFrameRate / ExposureTime / AcquisitionResultingFrameRate', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' },
  ],
};

export default def;
