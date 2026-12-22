import type { DomainId } from './types';

export interface Domain {
  id: DomainId;
  title: string;
  short: string;
}

export const DOMAINS: Domain[] = [
  { id: 'light', title: 'Light & Illumination', short: 'Light' },
  { id: 'optics', title: 'Optics & Lenses', short: 'Optics' },
  { id: 'sensor', title: 'Sensors & Signal Chain', short: 'Sensor' },
  { id: 'data', title: 'Pixel Data, Formats & Throughput', short: 'Data' },
  { id: 'interfaces', title: 'Camera Hardware & Interfaces', short: 'Interfaces' },
  { id: '3d', title: '3D Measurement', short: '3D' },
  { id: 'software', title: 'Software & Algorithms', short: 'Software' },
  { id: 'cases', title: 'Industrial Case Studies', short: 'Cases' },
];

/**
 * Canonical module list. Content agents fill src/content/modules/<id>-<slug>/,
 * but ids/slugs are fixed here so cross-links are stable.
 */
export const MODULE_INDEX: { id: string; slug: string; title: string; domain: DomainId }[] = [
  { id: 'm01', slug: 'light-fundamentals', title: 'Fundamentals of Light', domain: 'light' },
  { id: 'm02', slug: 'illumination', title: 'Industrial Machine Vision Illumination', domain: 'light' },
  { id: 'm03', slug: 'lens-optics', title: 'Lens Optics & Internal Mechanism', domain: 'optics' },
  { id: 'm04', slug: 'lens-specifications', title: 'Industrial Lens Specification Decoding', domain: 'optics' },
  { id: 'm05', slug: 'optical-calculations', title: 'Camera & Lens Engineering Calculations', domain: 'optics' },
  { id: 'm06', slug: 'image-sensors', title: 'Camera Sensor Internal Architecture', domain: 'sensor' },
  { id: 'm07', slug: 'adc', title: 'Analog-to-Digital Conversion', domain: 'sensor' },
  { id: 'm08', slug: 'bayer-cfa', title: 'Colour Filter Arrays & Bayer Image Formation', domain: 'sensor' },
  { id: 'm09', slug: 'isp-demosaicing', title: 'Image Signal Processor & Demosaicing', domain: 'sensor' },
  { id: 'm10', slug: 'colour-representation', title: 'Digital Colour Representation', domain: 'sensor' },
  { id: 'm11', slug: 'image-memory', title: 'Digital Image Memory Architecture', domain: 'data' },
  { id: 'm12', slug: 'formats-compression', title: 'Image Formats & Compression', domain: 'data' },
  { id: 'm13', slug: 'image-size', title: 'Image Size & Pixel Calculations', domain: 'data' },
  { id: 'm14', slug: 'acquisition-timing', title: 'FPS, Exposure & Acquisition', domain: 'data' },
  { id: 'm15', slug: 'bandwidth', title: 'Camera Bandwidth Calculations', domain: 'data' },
  { id: 'm16', slug: 'storage', title: 'Image Recording & Storage Calculations', domain: 'data' },
  { id: 'm17', slug: 'camera-hardware', title: 'Industrial Camera Internal Hardware', domain: 'interfaces' },
  { id: 'm18', slug: 'usb', title: 'USB Hardware & Communication', domain: 'interfaces' },
  { id: 'm19', slug: 'gige-interfaces', title: 'GigE & Industrial Camera Interfaces', domain: 'interfaces' },
  { id: 'm20', slug: 'stereo-vision', title: 'Stereo Vision & Triangulation', domain: '3d' },
  { id: 'm21', slug: 'laser-triangulation', title: 'Laser Triangulation & 3D Line Scanning', domain: '3d' },
  { id: 'm22', slug: '3d-technologies', title: 'Other 3D Measurement Technologies', domain: '3d' },
  { id: 'm23', slug: 'software-integration', title: 'Camera Software & Hardware Integration', domain: 'software' },
  { id: 'm24', slug: 'cv-algorithms', title: 'Computer Vision & Measurement Algorithms', domain: 'software' },
  { id: 'm25', slug: 'case-studies', title: 'Practical Industrial Case Studies', domain: 'cases' },
];
