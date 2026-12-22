import type { ModuleMeta } from '@/content/types';
import { quiz } from './quiz';
import { flashcards } from './flashcards';
import { exercises } from './exercises';

const meta: ModuleMeta = {
  id: 'm07',
  number: 7,
  slug: 'adc',
  title: 'Analog-to-Digital Conversion',
  summary:
    'How the pixel voltage becomes a digital code: reference voltage, quantisation, ADC architectures, bit depth, gain, clipping and exactly how a code such as 2048 is laid out in Mono12, Mono12p, MIPI RAW12 and 8-bit buffers.',
  domain: 'sensor',
  difficulty: 'intermediate',
  estimatedMinutes: 70,
  prerequisites: ['m06'],
  related: ['m08', 'm11', 'm13'],
  keyFormulas: [
    { label: 'Ideal ADC code', latex: String.raw`D = \left\lfloor \frac{V_{in}}{V_{ref}}\, 2^{N} \right\rfloor`, calcId: 'adc-quantization' },
    { label: 'LSB size', latex: String.raw`\mathrm{LSB} = \frac{V_{ref}}{2^N}`, calcId: 'adc-quantization' },
    { label: 'Quantisation noise', latex: String.raw`\sigma_q = \frac{\mathrm{LSB}}{\sqrt{12}}` },
    { label: 'Gain in dB', latex: String.raw`G_{dB} = 20\log_{10} G` },
  ],
  calculators: ['adc-quantization', 'packed-vs-unpacked'],
  simulations: ['adc', 'camera-sensor'],
  quiz,
  flashcards,
  exercises,
  references: [
    { title: 'EMVA Standard 1288, Release 4.0 Linear (quantisation noise, system gain)', url: 'https://www.emva.org/wp-content/uploads/EMVA1288Linear_4.0Release.pdf', source: 'EMVA' },
    { title: 'GenICam Pixel Format Naming Convention (PFNC) — downloads', url: 'https://www.emva.org/standards-technology/genicam/genicam-downloads/', source: 'EMVA / GenICam' },
    { title: 'MIPI CSI-2 specification overview', url: 'https://www.mipi.org/specifications/csi-2', source: 'MIPI Alliance' },
    { title: 'Analog Devices MT-001: Taking the Mystery out of the Infamous Formula SNR = 6.02N + 1.76 dB', url: 'https://www.analog.com/media/en/training-seminars/tutorials/MT-001.pdf', source: 'Analog Devices' },
  ],
  tags: ['adc', 'quantization', 'bit depth', 'lsb', 'gain', 'mono12', 'mono12p', 'packing', 'single-slope', 'clipping'],
};

export default meta;
