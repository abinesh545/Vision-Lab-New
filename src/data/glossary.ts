import type { GlossaryTerm } from './types';
import { OPTICS_TERMS } from './glossary/optics';
import { SENSOR_TERMS } from './glossary/sensor';
import { DATA_TERMS } from './glossary/data';
import { INTERFACE_TERMS } from './glossary/interfaces';
import { THREE_D_TERMS } from './glossary/three-d';
import { SOFTWARE_TERMS } from './glossary/software';

/** All glossary terms, sorted alphabetically (case-insensitive). */
export const GLOSSARY: GlossaryTerm[] = [
  ...OPTICS_TERMS,
  ...SENSOR_TERMS,
  ...DATA_TERMS,
  ...INTERFACE_TERMS,
  ...THREE_D_TERMS,
  ...SOFTWARE_TERMS,
].sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }));

export const GLOSSARY_CATEGORIES: string[] = Array.from(new Set(GLOSSARY.map((t) => t.category ?? 'Other'))).sort();
