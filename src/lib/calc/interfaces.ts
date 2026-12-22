/**
 * Camera / host interface catalogue for bandwidth comparisons.
 *
 * IMPORTANT — nominal vs usable:
 *  - `nominalBitsPerS` is the headline signalling (line) rate or, for Ethernet
 *    and Camera Link, the MAC / pixel-data rate as named by the standard.
 *  - `encodingEfficiency` is the fraction left after line coding only
 *    (8b/10b = 0.8, 128b/132b ≈ 0.970).
 *  - `defaultUsableFraction` is an ESTIMATE of sustained image-payload
 *    throughput as a fraction of the nominal rate, including line coding,
 *    packet/protocol headers and typical host/driver behaviour. It is NOT
 *    guaranteed by any standard; real values depend on host controller,
 *    driver, packet size (jumbo frames), CPU load, cabling and topology.
 *    Always confirm with the camera / frame-grabber vendor and measure.
 */

import { assertPositive, assertPositiveInt, assertRange, assertNonNegative } from './validate';

export type InterfaceFamily = 'usb' | 'ethernet' | 'mipi' | 'cameralink' | 'coaxpress';

export interface InterfaceSpec {
  id: string;
  name: string;
  family: InterfaceFamily;
  /** Nominal rate in bit/s (per lane if `perLane`). */
  nominalBitsPerS: number;
  /** True if nominal rate is per lane and the total scales with lane count. */
  perLane?: boolean;
  /** Default lane count for per-lane interfaces. */
  defaultLanes?: number;
  encoding: string;
  /** Fraction remaining after line coding only (1 = rate already counts data bits). */
  encodingEfficiency: number;
  /** ESTIMATE of sustained payload throughput / nominal rate. User-configurable in calculators. */
  defaultUsableFraction: number;
  note: string;
  source: { title: string; url: string };
}

const USB32 = { title: 'USB 3.2 Specification (USB-IF) — Gen 1 8b/10b, Gen 2 128b/132b', url: 'https://www.usb.org/document-library/usb-32-revision-11-june-2022' };
const USB_LANG = { title: 'USB-IF USB 3.2 language & packaging guidelines', url: 'https://www.usb.org/sites/default/files/usb_3_2_language_product_and_packaging_guidelines_final.pdf' };
const CL_NI = { title: 'NI — Differences between Base, Medium and Full Camera Link configurations', url: 'https://knowledge.ni.com/KnowledgeArticleDetails?id=kA00Z000000P7rmSAC' };
const CXP = { title: 'CoaXPress (JIIA) — standard roadmap & CXP-1 … CXP-12 bit rates', url: 'https://www.coaxpress.com/roadmap/' };
const GEV = { title: 'A3 — GigE Vision standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-gige-vision' };
const MIPI = { title: 'MIPI Alliance — D-PHY specification overview', url: 'https://www.mipi.org/specifications/d-phy' };

export const INTERFACES: InterfaceSpec[] = [
  {
    id: 'usb2', name: 'USB 2.0 Hi-Speed', family: 'usb', nominalBitsPerS: 480e6, encoding: 'NRZI + bit stuffing', encodingEfficiency: 0.97,
    defaultUsableFraction: 0.65,
    note: 'Half-duplex, polled bus shared by all devices on the controller. ~35–40 MB/s sustained bulk payload is typical (estimate).',
    source: { title: 'USB 2.0 Specification (USB-IF)', url: 'https://www.usb.org/document-library/usb-20-specification' },
  },
  {
    id: 'usb5', name: 'USB 5Gbps (USB 3.0 / 3.2 Gen 1)', family: 'usb', nominalBitsPerS: 5e9, encoding: '8b/10b', encodingEfficiency: 0.8,
    defaultUsableFraction: 0.64,
    note: '500 MB/s after 8b/10b; USB3 Vision cameras typically sustain ~350–400 MB/s per controller (estimate). Hubs and shared controllers reduce this.',
    source: USB32,
  },
  {
    id: 'usb10', name: 'USB 10Gbps (USB 3.2 Gen 2)', family: 'usb', nominalBitsPerS: 10e9, encoding: '128b/132b', encodingEfficiency: 128 / 132,
    defaultUsableFraction: 0.72,
    note: '≈1.21 GB/s after 128b/132b; ~0.8–1 GB/s sustained is a planning estimate. Few machine-vision cameras use it natively.',
    source: USB32,
  },
  {
    id: 'usb20', name: 'USB 20Gbps (USB 3.2 Gen 2×2)', family: 'usb', nominalBitsPerS: 20e9, encoding: '128b/132b ×2 lanes', encodingEfficiency: 128 / 132,
    defaultUsableFraction: 0.7,
    note: 'Two 10 Gbit/s lanes over USB-C; host support is limited (estimate).',
    source: USB_LANG,
  },
  {
    id: 'usb4', name: 'USB4 40Gbps', family: 'usb', nominalBitsPerS: 40e9, encoding: '128b/132b (Gen 3)', encodingEfficiency: 128 / 132,
    defaultUsableFraction: 0.6,
    note: 'Tunnelled protocol (USB3/PCIe/DP); the USB 3.x tunnel a camera sees may be far below 40 Gbit/s (estimate).',
    source: { title: 'USB4 Specification (USB-IF)', url: 'https://www.usb.org/usb4' },
  },
  {
    id: 'gige', name: 'GigE (1000BASE-T)', family: 'ethernet', nominalBitsPerS: 1e9, encoding: 'MAC data rate (PAM-5 on the wire)', encodingEfficiency: 1,
    defaultUsableFraction: 0.92,
    note: 'Nominal 125 MB/s; with jumbo frames GigE Vision typically delivers ~110–118 MB/s of image payload (estimate).',
    source: GEV,
  },
  {
    id: '2.5gige', name: '2.5GigE (2.5GBASE-T)', family: 'ethernet', nominalBitsPerS: 2.5e9, encoding: 'MAC data rate', encodingEfficiency: 1,
    defaultUsableFraction: 0.9,
    note: '~280 MB/s payload with jumbo frames (estimate); NIC and driver quality matter.',
    source: GEV,
  },
  {
    id: '5gige', name: '5GigE (5GBASE-T)', family: 'ethernet', nominalBitsPerS: 5e9, encoding: 'MAC data rate', encodingEfficiency: 1,
    defaultUsableFraction: 0.9,
    note: '~560 MB/s payload with jumbo frames (estimate).',
    source: GEV,
  },
  {
    id: '10gige', name: '10GigE (10GBASE-T / SFP+)', family: 'ethernet', nominalBitsPerS: 10e9, encoding: 'MAC data rate (64b/66b PCS on SFP+)', encodingEfficiency: 1,
    defaultUsableFraction: 0.88,
    note: '~1.1 GB/s payload; host CPU / packet processing often becomes the limit without a filter driver or RDMA (estimate).',
    source: GEV,
  },
  {
    id: 'mipi', name: 'MIPI CSI-2 (D-PHY)', family: 'mipi', nominalBitsPerS: 2.5e9, perLane: true, defaultLanes: 4, encoding: 'none (D-PHY HS); C-PHY differs', encodingEfficiency: 1,
    defaultUsableFraction: 0.85,
    note: 'Per-lane rate is configurable (D-PHY v1.2 up to 2.5 Gbit/s, v2.x up to 4.5 Gbit/s). Packet headers/footers and LP transitions consume ~10–20 % (estimate).',
    source: MIPI,
  },
  {
    id: 'cl-base', name: 'Camera Link Base', family: 'cameralink', nominalBitsPerS: 85e6 * 24, encoding: 'Channel Link (7:1 LVDS), 24 data bits/clock', encodingEfficiency: 1,
    defaultUsableFraction: 0.9,
    note: '85 MHz × 24 bit = 255 MB/s pixel data; line/frame blanking typically costs ~5–15 % (estimate).',
    source: CL_NI,
  },
  {
    id: 'cl-medium', name: 'Camera Link Medium', family: 'cameralink', nominalBitsPerS: 85e6 * 48, encoding: '48 data bits/clock (2 cables)', encodingEfficiency: 1,
    defaultUsableFraction: 0.9, note: '510 MB/s at 85 MHz.', source: CL_NI,
  },
  {
    id: 'cl-full', name: 'Camera Link Full', family: 'cameralink', nominalBitsPerS: 85e6 * 64, encoding: '64 data bits/clock (2 cables)', encodingEfficiency: 1,
    defaultUsableFraction: 0.9, note: '680 MB/s at 85 MHz.', source: CL_NI,
  },
  {
    id: 'cl-deca', name: 'Camera Link Deca (80-bit)', family: 'cameralink', nominalBitsPerS: 85e6 * 80, encoding: '80 data bits/clock (2 cables)', encodingEfficiency: 1,
    defaultUsableFraction: 0.9, note: '850 MB/s at 85 MHz; repurposes framing bits for data.', source: CL_NI,
  },
  {
    id: 'cxp6', name: 'CoaXPress CXP-6', family: 'coaxpress', nominalBitsPerS: 6.25e9, perLane: true, defaultLanes: 4, encoding: '8b/10b', encodingEfficiency: 0.8,
    defaultUsableFraction: 0.76,
    note: '625 MB/s per link after 8b/10b; ~590–600 MB/s image payload per link (estimate).',
    source: CXP,
  },
  {
    id: 'cxp12', name: 'CoaXPress CXP-12', family: 'coaxpress', nominalBitsPerS: 12.5e9, perLane: true, defaultLanes: 4, encoding: '8b/10b (CoaXPress 2.x)', encodingEfficiency: 0.8,
    defaultUsableFraction: 0.76,
    note: '1.25 GB/s per link after 8b/10b; ~1.1–1.2 GB/s payload per link (estimate). The JIIA roadmap quotes ~4 GB/s for 4 links.',
    source: CXP,
  },
];

export function getInterface(id: string): InterfaceSpec {
  const s = INTERFACES.find((i) => i.id === id);
  if (!s) throw new Error(`Unknown interface: ${id}`);
  return s;
}

export interface CapacityOptions {
  /** Lane count for per-lane interfaces (MIPI, CXP). */
  lanes?: number;
  /** Override per-lane nominal rate in bit/s (MIPI). */
  laneRateBitsPerS?: number;
  /** Override usable fraction (0–1]. Undefined = table default. */
  usableFraction?: number;
}

export interface InterfaceCapacity {
  nominalBitsPerS: number;
  /** After line coding only. */
  afterEncodingBitsPerS: number;
  usableBitsPerS: number;
  usableFraction: number;
  lanes: number;
}

export function interfaceCapacity(spec: InterfaceSpec, o: CapacityOptions = {}): InterfaceCapacity {
  const lanes = spec.perLane ? o.lanes ?? spec.defaultLanes ?? 1 : 1;
  assertPositiveInt('lanes', lanes);
  const perLane = spec.perLane && o.laneRateBitsPerS !== undefined ? o.laneRateBitsPerS : spec.nominalBitsPerS;
  assertPositive('lane rate', perLane);
  const frac = o.usableFraction ?? spec.defaultUsableFraction;
  assertRange('usable fraction', frac, 1e-9, 1);
  const nominal = perLane * lanes;
  return { nominalBitsPerS: nominal, afterEncodingBitsPerS: nominal * spec.encodingEfficiency, usableBitsPerS: nominal * frac, usableFraction: frac, lanes };
}

export type LinkStatus = 'ok' | 'marginal' | 'insufficient';

/**
 * ok: demand × (1 + margin) ≤ usable; marginal: demand ≤ usable but margin not met;
 * insufficient: demand > usable.
 */
export function linkStatus(demandBitsPerS: number, usableBitsPerS: number, marginFraction = 0): LinkStatus {
  assertNonNegative('demand', demandBitsPerS);
  assertPositive('usable capacity', usableBitsPerS);
  assertNonNegative('margin', marginFraction);
  if (demandBitsPerS * (1 + marginFraction) <= usableBitsPerS) return 'ok';
  if (demandBitsPerS <= usableBitsPerS) return 'marginal';
  return 'insufficient';
}

export interface InterfaceComparisonRow {
  spec: InterfaceSpec;
  capacity: InterfaceCapacity;
  /** demand / usable, as a fraction. */
  utilisation: number;
  status: LinkStatus;
  /** Max frame rate on this link (if frame bits given). */
  maxFps?: number;
}

export interface CompareOptions {
  marginFraction?: number;
  /** Global usable-fraction override applied to every interface (undefined = table defaults). */
  usableFraction?: number;
  mipiLanes?: number;
  mipiLaneRateBitsPerS?: number;
  cxpLanes?: number;
  /** Bits on the link per frame (for max-fps). */
  frameBits?: number;
}

export function compareInterfaces(demandBitsPerS: number, o: CompareOptions = {}): InterfaceComparisonRow[] {
  assertNonNegative('demand', demandBitsPerS);
  return INTERFACES.map((spec) => {
    const capacity = interfaceCapacity(spec, {
      usableFraction: o.usableFraction,
      lanes: spec.family === 'mipi' ? o.mipiLanes : spec.family === 'coaxpress' ? o.cxpLanes : undefined,
      laneRateBitsPerS: spec.family === 'mipi' ? o.mipiLaneRateBitsPerS : undefined,
    });
    const row: InterfaceComparisonRow = {
      spec,
      capacity,
      utilisation: demandBitsPerS / capacity.usableBitsPerS,
      status: linkStatus(demandBitsPerS, capacity.usableBitsPerS, o.marginFraction ?? 0),
    };
    if (o.frameBits !== undefined && o.frameBits > 0) row.maxFps = capacity.usableBitsPerS / o.frameBits;
    return row;
  });
}

export const STATUS_LABEL: Record<LinkStatus, string> = { ok: 'OK', marginal: 'marginal', insufficient: 'insufficient' };
