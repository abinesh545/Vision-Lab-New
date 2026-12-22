import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'usb-signal',
  title: 'USB Line Coding & Clock Recovery',
  description:
    'From bytes to wire and back: USB 2.0 NRZI with bit stuffing, J/K differential levels and a receiver DPLL recovering the clock; full 8b/10b encoding with running disparity and error detection; a simplified 128b/132b scrambler.',
  category: 'interfaces',
  relatedModules: ['m18'],
  limitations: [
    'USB 2.0: only SYNC, payload bytes and an optional CRC16 are modelled — no PID, CRC5 token packets, EOP (SE0), chirp/handshake or high-speed squelch/termination.',
    'Waveforms are ideal digital levels; rise times, ISI, reflections, eye diagrams and analogue thresholds are not simulated.',
    'The clock-recovery DPLL is a generic educational first-order phase tracker with oversampling, not the circuit of any specific PHY.',
    '8b/10b uses the complete standard 5b/6b, 3b/4b and K-character tables; comma alignment and 8b/10b-level link training are not modelled.',
    '128b/132b view is simplified: illustrative header values and seed, no SKP ordered sets, lane alignment or exact USB 3.2 scrambler reset rules.',
  ],
};

export default meta;
