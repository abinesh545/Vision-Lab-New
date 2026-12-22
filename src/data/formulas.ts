/**
 * Formula library. Entries live per category in ./formulas/*.ts; this file
 * concatenates them in display order.
 */
import type { FormulaDef } from './types';
import { LIGHT_FORMULAS } from './formulas/light';
import { OPTICS_FORMULAS } from './formulas/optics';
import { OPTICS2_FORMULAS } from './formulas/optics2';
import { SENSOR_FORMULAS } from './formulas/sensor';
import { ADC_FORMULAS } from './formulas/adc';
import { IMAGE_SIZE_FORMULAS } from './formulas/imageSize';
import { PACKING_FORMULAS } from './formulas/packing';
import { COMPRESSION_FORMULAS } from './formulas/compression';
import { ACQUISITION_FORMULAS } from './formulas/acquisition';
import { BANDWIDTH_FORMULAS } from './formulas/bandwidth';
import { STORAGE_FORMULAS } from './formulas/storage';
import { MEASUREMENT_FORMULAS } from './formulas/measurement';
import { STEREO_FORMULAS } from './formulas/stereo';
import { LASER_FORMULAS } from './formulas/laser';
import { COORDINATE_FORMULAS } from './formulas/coordinates';
import { UNCERTAINTY_FORMULAS } from './formulas/uncertainty';

/** Category display order. */
export const FORMULA_CATEGORIES = [
  'Physics of light',
  'Optics',
  'Sensor',
  'ADC',
  'Image size',
  'Packing',
  'Compression',
  'FPS & acquisition',
  'Bandwidth',
  'Storage',
  'Pixel measurement',
  'Stereo depth',
  'Laser triangulation',
  'Coordinate transformation',
  'Measurement uncertainty',
];

const ALL: FormulaDef[] = [
  ...LIGHT_FORMULAS,
  ...OPTICS_FORMULAS,
  ...OPTICS2_FORMULAS,
  ...SENSOR_FORMULAS,
  ...ADC_FORMULAS,
  ...IMAGE_SIZE_FORMULAS,
  ...PACKING_FORMULAS,
  ...COMPRESSION_FORMULAS,
  ...ACQUISITION_FORMULAS,
  ...BANDWIDTH_FORMULAS,
  ...STORAGE_FORMULAS,
  ...MEASUREMENT_FORMULAS,
  ...STEREO_FORMULAS,
  ...LASER_FORMULAS,
  ...COORDINATE_FORMULAS,
  ...UNCERTAINTY_FORMULAS,
];

const rank = (c: string) => {
  const i = FORMULA_CATEGORIES.indexOf(c);
  return i < 0 ? FORMULA_CATEGORIES.length : i;
};

export const FORMULAS: FormulaDef[] = ALL.map((f, i) => ({ f, i }))
  .sort((a, b) => rank(a.f.category) - rank(b.f.category) || a.i - b.i)
  .map((x) => x.f);

export const getFormula = (id: string) => FORMULAS.find((f) => f.id === id);
