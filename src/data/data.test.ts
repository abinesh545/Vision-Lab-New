import { MODULES } from '@/content/registry';
import { describe, expect, it } from 'vitest';
import { GRAPH_NODES, SIDE_NODES, DEBUG_LAYERS } from './systemGraph';
import { TROUBLESHOOTING } from './troubleshooting';
import { GLOSSARY } from './glossary';
import { MODULE_INDEX } from '@/content/domains';
import type { GraphLayer } from './types';

const moduleIds = new Set(MODULE_INDEX.map((m) => m.id));
const layers: GraphLayer[] = ['physical', 'electrical', 'digital', 'hardware', 'firmware', 'protocol', 'driver', 'sdk', 'application'];
const CALC_IDS = new Set([
  'resolution-to-mp', 'mp-to-mb', 'mb-to-mp', 'pixel-count', 'raw-image-size', 'packed-vs-unpacked', 'adc-quantization',
  'compression-ratio', 'compression-percentage', 'kb-per-mp', 'jpeg-size-estimate', 'fps-interval', 'camera-bandwidth',
  'multi-camera-bandwidth', 'storage-capacity', 'recording-time', 'disk-write-throughput', 'focal-length', 'field-of-view',
  'working-distance', 'magnification', 'pixel-to-mm', 'spatial-sampling', 'motion-blur', 'stereo-depth',
  'stereo-depth-uncertainty', 'laser-profile-pitch', 'profile-sampling-frequency', 'mipi-lane-bandwidth', 'uncertainty-budget',
]);

const JOURNEY = [
  'Physical object', 'Reflected light', 'Lens', 'Image sensor', 'Photodiode', 'Analog signal', 'ADC', 'RAW pixel data', 'ISP',
  'Frame buffer', 'Communication controller', 'PHY', 'USB / Ethernet cable', 'Host PHY', 'Host controller', 'DMA', 'RAM',
  'Device driver', 'SDK', 'Application', 'Image processing', 'Measurement result', 'PLC / Robot / Gantry',
];

describe('system graph', () => {
  it('has the 23 journey nodes in order', () => {
    expect(GRAPH_NODES.map((n) => n.label)).toEqual(JOURNEY);
  });
  it('nodes have valid layers, module ids and content', () => {
    for (const n of [...GRAPH_NODES, ...SIDE_NODES]) {
      expect(layers, n.id).toContain(n.layer);
      expect(moduleIds.has(n.moduleId), `${n.id} → ${n.moduleId}`).toBe(true);
      expect(n.description.length).toBeGreaterThan(40);
      expect(n.input && n.output).toBeTruthy();
      // Every node deep-links to an existing H2 section of its module.
      const mod = MODULES.find((m) => m.id === n.moduleId);
      expect(mod, n.moduleId).toBeDefined();
      expect(mod!.sections.filter((s) => s.level === 2).map((s) => s.id), `${n.id} → ${n.section}`).toContain(n.section);
    }
  });
  it('ids are unique and side nodes attach to journey nodes', () => {
    const ids = [...GRAPH_NODES, ...SIDE_NODES].map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SIDE_NODES) expect(GRAPH_NODES.some((n) => n.id === s.attachTo)).toBe(true);
  });
  it('debug layers reference valid modules', () => {
    expect(DEBUG_LAYERS.length).toBeGreaterThanOrEqual(8);
    for (const d of DEBUG_LAYERS) expect(moduleIds.has(d.moduleId)).toBe(true);
  });
});

describe('troubleshooting', () => {
  it('has at least 19 unique entries', () => {
    expect(TROUBLESHOOTING.length).toBeGreaterThanOrEqual(19);
    const ids = TROUBLESHOOTING.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it.each(TROUBLESHOOTING.map((t) => [t.id, t] as const))('%s is complete and links resolve', (_id, t) => {
    for (const k of ['symptoms', 'likelyCauses', 'diagnosticSteps', 'dataToCollect', 'expectedObservations', 'solutions'] as const) {
      expect(t[k].length, k).toBeGreaterThan(0);
      for (const s of t[k]) expect(s.trim().length).toBeGreaterThan(0);
    }
    for (const m of t.relatedModules ?? []) expect(moduleIds.has(m), m).toBe(true);
    for (const c of t.relatedCalculators ?? []) expect(CALC_IDS.has(c), c).toBe(true);
  });
});

describe('glossary', () => {
  it('has at least 150 unique terms with valid modules', () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(150);
    const terms = GLOSSARY.map((t) => t.term.toLowerCase());
    const dupes = terms.filter((t, i) => terms.indexOf(t) !== i);
    expect(dupes).toEqual([]);
    for (const t of GLOSSARY) {
      expect(t.definition.length, t.term).toBeGreaterThan(20);
      if (t.moduleId) expect(moduleIds.has(t.moduleId), t.term).toBe(true);
    }
  });
  it('covers all 25 modules', () => {
    const covered = new Set(GLOSSARY.map((t) => t.moduleId));
    for (const id of moduleIds) expect(covered.has(id), id).toBe(true);
  });
});
