import type { GlossaryTerm } from '../types';

/** Compact constructor for glossary entries. */
export const g = (term: string, definition: string, moduleId: string, category: string, aliases?: string[]): GlossaryTerm =>
  aliases && aliases.length ? { term, aliases, definition, moduleId, category } : { term, definition, moduleId, category };
