import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'bandwidth-pipeline',
  title: 'Acquisition Bandwidth Pipeline',
  description:
    'Discrete-time queue simulation of camera → frame buffer → shared link → host buffer pool → processing → storage. Watch buffers fill, find the bottleneck, and count dropped frames and latency per stage.',
  category: 'data',
  relatedModules: ['m14', 'm15'],
  limitations: [
    'Fluid/queue model with a 1 ms time step: frames are indivisible units, links are ideal pipes with a fixed payload throughput (protocol overhead must be included in the link figure you enter).',
    'The shared link is split equally among cameras with data waiting (ideal fair arbitration); real switches, USB host controllers and frame grabbers schedule differently and add packet-level effects (resends, packet loss, jumbo frames).',
    'Processing is a single server with constant frames/s; storage is a constant MB/s sink — no CPU contention, caching, file-system or OS jitter.',
    'Back-pressure on: a transfer waits for a free host buffer (USB3 Vision / CoaXPress-like). Off: frames that arrive to a full pool are dropped at the host (GigE Vision-like, no flow control).',
    'Latency is measured from frame generation to the end of processing (or storage when enabled); exposure and readout time are not included.',
  ],
};

export default meta;
