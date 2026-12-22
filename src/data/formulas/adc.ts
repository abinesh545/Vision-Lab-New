import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'ADC';
const ADI = [{ title: 'Analog Devices MT-001: SNR = 6.02N + 1.76 dB', url: 'https://www.analog.com/media/en/training-seminars/tutorials/MT-001.pdf', source: 'Analog Devices' }];

export const ADC_FORMULAS: FormulaDef[] = [
  {
    id: 'adc-code',
    category: C,
    name: 'Ideal ADC output code',
    latex: String.raw`D = \min\!\left(\left\lfloor \frac{V_{in}}{V_{ref}}\,2^{N} \right\rfloor,\ 2^{N}-1\right)`,
    variables: [v('D', 'Output code', 'DN'), v('V_in', 'Input voltage', 'V', 'V_{in}'), v('V_ref', 'Full-scale reference', 'V', 'V_{ref}'), v('N', 'Resolution', 'bit')],
    assumptions: ['Ideal unipolar truncating converter; LSB = Vref/2ᴺ convention.'],
    workedExample: String.raw`$V_{in} = 1$ V, $V_{ref} = 2$ V, $N = 12$:

$$D = \left\lfloor \tfrac{1}{2} \times 4096 \right\rfloor = 2048 = \texttt{0x800}$$

With the $2^N-1$ convention: $\lfloor 0.5 \times 4095 \rfloor = 2047$ — a 1-code difference.`,
    useCase: 'Predicting raw pixel values and the code at saturation.',
    commonMistakes: ['Mixing the 2ᴺ and 2ᴺ−1 conventions between documents.', 'Forgetting that the top code is 2ᴺ−1, not 2ᴺ.'],
    calcId: 'adc-quantization',
    moduleId: 'm07',
    references: ADI,
  },
  {
    id: 'adc-lsb',
    category: C,
    name: 'LSB size',
    latex: String.raw`\text{LSB} = \frac{V_{ref}}{2^{N}}`,
    variables: [v('LSB', 'Voltage per code', 'V', String.raw`\text{LSB}`), v('V_ref', 'Reference voltage', 'V', 'V_{ref}'), v('N', 'Bits', 'bit')],
    assumptions: ['Uniform quantiser.'],
    workedExample: String.raw`$V_{ref} = 2$ V, 12 bit: $\text{LSB} = 2/4096 = 0.488$ mV. At 8 bit it would be 7.81 mV — 16× coarser.`,
    useCase: 'Relating analog noise (mV) to digital noise (DN).',
    commonMistakes: ['Believing more bits always help: if analog noise ≫ 1 LSB, extra bits only digitise noise.'],
    calcId: 'adc-quantization',
    moduleId: 'm07',
  },
  {
    id: 'quantization-noise',
    category: C,
    name: 'Quantisation noise (RMS)',
    latex: String.raw`\sigma_q = \frac{\text{LSB}}{\sqrt{12}}`,
    variables: [v('σq', 'RMS quantisation error', 'V or DN', String.raw`\sigma_q`), v('LSB', 'Step size', 'V or DN', String.raw`\text{LSB}`)],
    assumptions: ['Error uniformly distributed over one LSB (signal busy enough to dither).'],
    workedExample: String.raw`LSB = 0.488 mV: $\sigma_q = 0.488/3.464 = 0.141$ mV $= 0.289$ DN.`,
    useCase: 'Noise budgets (EMVA 1288 includes σq² = 1/12 DN²) and pixel-quantisation measurement uncertainty.',
    commonMistakes: ['Using LSB/2 (the maximum error) as the standard deviation.'],
    calcId: 'adc-quantization',
    moduleId: 'm07',
  },
  {
    id: 'ideal-adc-snr',
    category: C,
    name: 'Ideal ADC SNR',
    latex: String.raw`\mathrm{SNR}_{dB} = 6.02\,N + 1.76`,
    variables: [v('N', 'Bits', 'bit'), v('SNR', 'Signal-to-quantisation-noise ratio', 'dB', String.raw`\mathrm{SNR}_{dB}`)],
    assumptions: ['Full-scale sine wave input, ideal converter.'],
    workedExample: String.raw`12 bit: $6.02 \times 12 + 1.76 = 74.0$ dB. 8 bit: 49.9 dB.`,
    useCase: 'Comparing converter resolution; ENOB from measured SNR: ENOB = (SNR − 1.76)/6.02.',
    commonMistakes: ['Applying it to camera images — real image SNR is dominated by photon shot noise.'],
    calcId: 'adc-quantization',
    moduleId: 'm07',
    references: ADI,
  },
  {
    id: 'adc-code-to-voltage',
    category: C,
    name: 'Code to voltage interval',
    latex: String.raw`V \in \big[D\cdot\text{LSB},\ (D+1)\cdot\text{LSB}\big)`,
    variables: [v('D', 'Code', 'DN'), v('V', 'Input voltage range producing D', 'V')],
    assumptions: ['Truncating converter; for a rounding converter shift by ½ LSB.'],
    workedExample: String.raw`Code 2048, 12 bit, 2 V: $V \in [1.00000,\ 1.00049)$ V. The best estimate is the centre, 1.00024 V.`,
    useCase: 'Interpreting raw values as physical quantities.',
    commonMistakes: ['Reconstructing as D·LSB, which biases results by −½ LSB.'],
    calcId: 'adc-quantization',
    moduleId: 'm07',
  },
];
