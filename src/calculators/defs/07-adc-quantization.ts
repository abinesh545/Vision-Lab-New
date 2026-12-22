import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { adcCodeToVoltage, adcQuantize, type AdcConvention, type AdcRounding } from '@/lib/calc/adc';
import { tex } from '@/lib/calc/validate';
import { sig } from '@/lib/units';
import { toBin, toHex } from '@/lib/pixelFormats';

const divisorTex = (bits: number, conv: AdcConvention) => (conv === '2^N' ? `2^{${bits}}` : `(2^{${bits}} - 1)`);

const def: CalculatorDef = {
  id: 'adc-quantization',
  number: 7,
  title: 'ADC quantisation',
  category: 'Sensor & ADC',
  description: 'Ideal N-bit analog-to-digital conversion: output code (decimal, hex, binary), LSB size, quantisation error and clipping — or the input-voltage range that produces a given code.',
  formula: 'D = \\operatorname{clip}\\!\\left(\\left\\lfloor \\frac{V_{in}}{V_{ref}} \\cdot 2^{N} \\right\\rfloor,\\ 0,\\ 2^{N}-1\\right), \\qquad \\text{LSB} = \\frac{V_{ref}}{2^{N}}',
  modeFormulas: {
    forward: 'D = \\operatorname{clip}\\!\\left(Q\\!\\left(\\frac{V_{in}}{\\text{LSB}}\\right),\\ 0,\\ 2^{N}-1\\right), \\quad Q \\in \\{\\lfloor\\cdot\\rfloor, \\operatorname{round}\\}, \\quad \\text{LSB} = \\frac{V_{ref}}{2^{N}}\\ \\text{or}\\ \\frac{V_{ref}}{2^{N}-1}',
    reverse: 'V \\in \\left[ D \\cdot \\text{LSB},\\ (D+1) \\cdot \\text{LSB} \\right) \\ \\text{(floor)}, \\quad \\left[ (D-\\tfrac12)\\text{LSB},\\ (D+\\tfrac12)\\text{LSB} \\right) \\ \\text{(round)}',
  },
  variables: [
    { symbol: 'V_in', latex: 'V_{in}', description: 'Analog input voltage', unit: 'V' },
    { symbol: 'V_ref', latex: 'V_{ref}', description: 'Reference (full-scale) voltage', unit: 'V' },
    { symbol: 'N', description: 'Resolution (bit depth)', unit: 'bit' },
    { symbol: 'D', description: 'Digital output code, 0 … 2ᴺ − 1', unit: 'DN' },
    { symbol: 'LSB', latex: '\\text{LSB}', description: 'Voltage step of one code', unit: 'V' },
    { symbol: 'e_q', latex: 'e_q', description: 'Quantisation error V_in − D·LSB', unit: 'V' },
  ],
  assumptions: [
    'Ideal, unipolar converter: no offset, gain error, INL/DNL or noise.',
    'Convention "2ⁿ": LSB = Vref/2ᴺ (most ADC datasheets). Convention "2ᴺ−1": Vref maps exactly to the top code. The two differ by < 1 LSB.',
    'Floor = truncating transfer function (error 0 … +1 LSB); Round = transitions at ½ LSB (error ±½ LSB).',
    'Inputs outside 0 … Vref saturate at code 0 or 2ᴺ − 1 (clipping).',
  ],
  practicalNotes: [
    'Theoretical: ideal code, LSB and the uniform-error RMS noise LSB/√12. Practical cameras add analog gain, black-level offset, temporal noise and DNL, so the observed code fluctuates by several DN.',
    'In image sensors the black level (pedestal) is deliberately set above code 0 so noise is not clipped.',
    'Ideal SNR 6.02 N + 1.76 dB applies to a full-scale sine wave, not to camera images — use EMVA 1288 for real camera dynamic range.',
  ],
  modes: [
    { id: 'forward', label: 'Voltage → code' },
    { id: 'reverse', label: 'Code → voltage range' },
  ],
  inputs: [
    { key: 'vin', label: 'Input voltage V_in', unit: 'V', default: 1, modes: ['forward'] },
    { key: 'code', label: 'Output code D', unit: 'DN', default: 2048, min: 0, integer: true, modes: ['reverse'] },
    { key: 'vref', label: 'Reference voltage V_ref', unit: 'V', default: 2, min: 0, exclusiveMin: true },
    { key: 'bits', label: 'Resolution N', unit: 'bit', default: 12, min: 1, max: 32, integer: true },
    {
      key: 'convention',
      label: 'LSB convention',
      type: 'select',
      default: '2^N',
      options: [
        { value: '2^N', label: 'LSB = Vref / 2^N (datasheet standard)' },
        { value: '2^N-1', label: 'LSB = Vref / (2^N − 1) (full scale = top code)' },
      ],
    },
    {
      key: 'rounding',
      label: 'Rounding',
      type: 'select',
      default: 'floor',
      options: [
        { value: 'floor', label: 'Floor (truncate)' },
        { value: 'round', label: 'Round to nearest' },
      ],
    },
  ],
  presets: [
    { name: '1 V / 2 V / 12-bit → 2048', mode: 'forward', description: 'Case study: half of full scale gives code 2048 = 0x800.', values: { vin: 1, vref: 2, bits: 12, convention: '2^N', rounding: 'floor' } },
    { name: 'Same, 2ᴺ−1 convention', mode: 'forward', description: '1/2 × 4095 = 2047.5 → floor 2047, round 2048.', values: { vin: 1, vref: 2, bits: 12, convention: '2^N-1', rounding: 'floor' } },
    { name: '8-bit, 3.3 V ref, 1.65 V', mode: 'forward', values: { vin: 1.65, vref: 3.3, bits: 8 } },
    { name: 'Over-range 2.5 V on 2 V ref', mode: 'forward', values: { vin: 2.5, vref: 2, bits: 12 } },
    { name: 'Code 2048 → voltage (12-bit, 2 V)', mode: 'reverse', values: { code: 2048, vref: 2, bits: 12 } },
    { name: 'Code 1023 → voltage (10-bit, 1 V)', mode: 'reverse', values: { code: 1023, vref: 1, bits: 10 } },
  ],
  compute(v, mode) {
    const vref = v.vref as number;
    const bits = v.bits as number;
    const conv = v.convention as AdcConvention;
    const rnd = v.rounding as AdcRounding;
    const maxCode = 2 ** bits - 1;
    const hexW = Math.ceil(bits / 4);
    if (mode === 'reverse') {
      const code = v.code as number;
      if (code > maxCode) throw new CalcValidationError(`Code must be ≤ ${maxCode} for ${bits} bit`, 'code');
      const r = adcCodeToVoltage(code, vref, bits, conv, rnd);
      const warnings: string[] = [];
      if (r.openBelow) warnings.push('Code 0 is also produced by every input below this range (under-range clipping).');
      if (r.openAbove) warnings.push(`Code ${maxCode} is also produced by every input above this range (over-range clipping / saturation).`);
      return {
        results: [
          { label: 'Lower bound', value: r.vLow, unit: 'V', kind: 'theoretical', highlight: true },
          { label: 'Upper bound (exclusive)', value: r.vHigh, unit: 'V', kind: 'theoretical', highlight: true },
          { label: 'Centre (best estimate)', value: r.vMid, unit: 'V' },
          { label: 'LSB', value: r.lsb * 1e3, unit: 'mV' },
          { label: 'Code (hex)', value: toHex(code, hexW) },
        ],
        steps: [
          { label: 'LSB', latex: `\\text{LSB} = \\frac{${tex(vref)}}{${divisorTex(bits, conv)}} = ${tex(r.lsb * 1e3)}\\ \\text{mV}` },
          {
            label: 'Interval',
            latex: rnd === 'floor'
              ? `[${code} \\times ${tex(r.lsb)},\\ ${code + 1} \\times ${tex(r.lsb)}) = [${tex(r.vLow)},\\ ${tex(r.vHigh)})\\ \\text{V}`
              : `[(${code} - 0.5) \\times ${tex(r.lsb)},\\ (${code} + 0.5) \\times ${tex(r.lsb)}) = [${tex(r.vLow)},\\ ${tex(r.vHigh)})\\ \\text{V}`,
          },
        ],
        warnings,
      };
    }
    const vin = v.vin as number;
    const r = adcQuantize({ vin, vref, bits, convention: conv, rounding: rnd });
    const warnings: string[] = [];
    if (r.clipped === 'high') warnings.push(`Over-range: V_in ≥ full scale, output saturated at ${maxCode}. Information above V_ref is lost.`);
    if (r.clipped === 'low') warnings.push('Under-range: V_in below 0 V, output clipped to code 0.');
    return {
      results: [
        { label: 'Output code (decimal)', value: r.code, unit: 'DN', kind: 'theoretical', highlight: true, precision: 12 },
        { label: 'Hex', value: toHex(r.code, hexW) },
        { label: 'Binary', value: toBin(r.code, bits) },
        { label: 'LSB size', value: r.lsb * 1e3, unit: 'mV' },
        { label: 'Ideal (unrounded) code', value: r.idealCode, precision: 8 },
        { label: 'Quantisation error', value: r.clipped === 'none' ? r.quantError * 1e3 : 'clipped', unit: r.clipped === 'none' ? 'mV' : undefined, kind: 'theoretical' },
        { label: 'Error in LSB', value: r.clipped === 'none' ? r.quantErrorLsb : 'clipped', unit: r.clipped === 'none' ? 'LSB' : undefined, precision: 4 },
        { label: 'RMS quantisation noise LSB/√12', value: r.quantNoiseRms * 1e3, unit: 'mV', kind: 'theoretical' },
        { label: 'Ideal SNR (full-scale sine)', value: r.idealSnrDb, unit: 'dB', kind: 'theoretical', precision: 4 },
        { label: 'Clipping', value: r.clipped === 'none' ? 'no' : r.clipped === 'high' ? 'YES — over-range' : 'YES — under-range' },
      ],
      steps: [
        { label: 'Number of codes', latex: `2^{${bits}} = ${tex(r.levels, 12)}\\ \\Rightarrow\\ D \\in [0,\\ ${tex(maxCode, 12)}]` },
        { label: 'LSB', latex: `\\text{LSB} = \\frac{${tex(vref)}\\ \\text{V}}{${divisorTex(bits, conv)}} = ${tex(r.lsb * 1e3)}\\ \\text{mV}` },
        { label: 'Ideal code', latex: `\\frac{V_{in}}{\\text{LSB}} = \\frac{${tex(vin)}}{${tex(r.lsb)}} = ${tex(r.idealCode, 8)}` },
        { label: rnd === 'floor' ? 'Floor + clip' : 'Round + clip', latex: `D = ${r.code}\\ (\\texttt{${toHex(r.code, hexW)}})` },
        { label: 'Quantisation error', latex: `e_q = ${tex(vin)} - ${r.code} \\times ${tex(r.lsb)} = ${tex(r.quantError * 1e3)}\\ \\text{mV}` },
        { label: 'RMS quantisation noise', latex: `\\sigma_q = \\frac{\\text{LSB}}{\\sqrt{12}} = ${tex(r.quantNoiseRms * 1e3)}\\ \\text{mV}` },
        { label: 'Ideal SNR', value: `6.02 × ${bits} + 1.76 = ${sig(r.idealSnrDb, 4)} dB` },
      ],
      warnings,
    };
  },
  relatedModules: ['m07', 'm06', 'm11'],
  references: [
    { title: 'Analog Devices MT-001: Taking the Mystery out of the Infamous Formula "SNR = 6.02N + 1.76dB"', url: 'https://www.analog.com/media/en/training-seminars/tutorials/MT-001.pdf', source: 'Analog Devices' },
    { title: 'Analog Devices MT-010: The Importance of Data Converter Static Specifications', url: 'https://www.analog.com/media/en/training-seminars/tutorials/MT-010.pdf', source: 'Analog Devices' },
    { title: 'EMVA 1288 Release 4.0', url: 'https://www.emva.org/standards-technology/emva-1288/', source: 'EMVA' },
  ],
};

export default def;
