import type { SimulationMeta } from '../types';

const meta: SimulationMeta = {
  id: 'adc',
  title: 'ADC Quantisation Explorer',
  description:
    'Quantise a DC level, sine or ramp with an N-bit ADC: staircase vs analogue signal, quantisation error, LSB size, clipping, codes in decimal/hex/binary and how a code is stored as Mono12 little-endian bytes.',
  category: 'sensor',
  relatedModules: ['m06', 'm07'],
  limitations: [
    'Ideal unipolar ADC with a perfectly linear transfer function: no offset, gain error, DNL/INL, missing codes or noise.',
    'Sampling is instantaneous (ideal sample-and-hold); aperture jitter, settling and anti-alias filtering are not modelled.',
    'Both LSB conventions (Vref/2^N and Vref/(2^N−1)) are shown because both appear in literature; a specific ADC datasheet defines which applies.',
    'Byte layout shows the unpacked, LSB-aligned little-endian container (GenICam Mono10/Mono12/Mono16); packed formats (Mono12p, Mono12Packed) are not shown.',
  ],
};

export default meta;
