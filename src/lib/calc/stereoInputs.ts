/**
 * Shared calculator inputs for stereo calculators 25 and 26: the focal length
 * in pixels can be given directly, from f (mm) + pixel pitch, or from HFOV.
 */
import type { CalcInput, CalcValues } from '@/calculators/types';
import { focalLengthPx, focalLengthPxFromHfov } from './stereo';
import { tex } from './validate';

export function stereoFocalPx(v: CalcValues): { fPx: number; how: string } {
  if (v.fsrc === 'px') return { fPx: v.fpx as number, how: `f_{px} = ${tex(v.fpx as number)}\\ \\text{px (given)}` };
  if (v.fsrc === 'hfov') {
    const fPx = focalLengthPxFromHfov(v.hfov as number, v.width as number);
    return { fPx, how: `f_{px} = \\frac{${tex(v.width as number)}/2}{\\tan(${tex(v.hfov as number)}^\\circ/2)} = ${tex(fPx)}\\ \\text{px}` };
  }
  const fPx = focalLengthPx(v.fmm as number, v.pitch as number);
  return { fPx, how: `f_{px} = \\frac{${tex(v.fmm as number)}\\ \\text{mm}}{${tex(v.pitch as number)}\\ \\mu\\text{m}} = ${tex(fPx)}\\ \\text{px}` };
}

export const FOCAL_INPUTS: CalcInput[] = [
  {
    key: 'fsrc',
    label: 'Focal length given as',
    type: 'select',
    default: 'mm',
    options: [
      { value: 'mm', label: 'f in mm + pixel pitch' },
      { value: 'px', label: 'f in pixels (calibration)' },
      { value: 'hfov', label: 'Horizontal FOV + width' },
    ],
  },
  { key: 'fmm', label: 'Focal length (if mm)', unit: 'mm', default: 6, min: 0, exclusiveMin: true },
  { key: 'pitch', label: 'Pixel pitch (if mm)', unit: 'µm', default: 3.45, min: 0, exclusiveMin: true },
  { key: 'fpx', label: 'Focal length (if pixels)', unit: 'px', default: 1739.13, min: 0, exclusiveMin: true },
  { key: 'hfov', label: 'Horizontal FOV (if HFOV)', unit: '°', default: 87, min: 0, exclusiveMin: true, max: 179 },
  { key: 'width', label: 'Image width (if HFOV)', unit: 'px', default: 1280, min: 1, integer: true },
];

export const D405_NOTE = 'D405-like values (baseline 18 mm, ≈ 87° HFOV at 1280 px) are representative and need confirmation against the current Intel RealSense D400-series datasheet.';
