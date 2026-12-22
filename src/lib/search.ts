import { MODULES, loadModuleBody, modulePath } from '@/content/registry';
import { splitBySection } from '@/content/markdown';
import { CALCULATORS } from '@/calculators/registry';
import { SIMULATIONS } from '@/simulations/registry';
import { FORMULAS } from '@/data/formulas';
import { GLOSSARY } from '@/data/glossary';
import { TROUBLESHOOTING } from '@/data/troubleshooting';

export type SearchKind = 'chapter' | 'section' | 'calculator' | 'simulation' | 'formula' | 'glossary' | 'troubleshooting' | 'page';

export interface SearchDoc {
  kind: SearchKind;
  title: string;
  context: string;
  path: string;
  /** Lowercased searchable text. */
  hay: string;
  titleHay: string;
}

const PAGES: { title: string; path: string; context: string }[] = [
  { title: 'Dashboard', path: '/', context: 'Progress, continue learning, shortcuts' },
  { title: 'System knowledge graph', path: '/graph', context: 'Photon-to-PLC data journey, layered debugging model' },
  { title: 'Image processing playground', path: '/playground', context: 'Upload images, filters, histograms, JPEG/PNG compression' },
  { title: 'Formula library', path: '/formulas', context: 'Searchable engineering formulas' },
  { title: 'Troubleshooting guide', path: '/troubleshooting', context: 'Diagnostic workflows' },
  { title: 'Glossary', path: '/glossary', context: 'Engineering terms' },
  { title: 'Quizzes', path: '/practice/quiz', context: 'Knowledge checks by module' },
  { title: 'Flashcards', path: '/practice/flashcards', context: 'Spaced repetition revision' },
  { title: 'Revision session', path: '/practice/revision', context: 'Mixed review of due cards and missed questions' },
  { title: 'Practical exercises', path: '/practice/exercises', context: 'Engineering problems with solutions' },
  { title: 'Notebook', path: '/notes', context: 'Bookmarks, notes, calculation history' },
  { title: 'Settings & backup', path: '/settings', context: 'Export/import learning data, theme' },
];

let index: SearchDoc[] | null = null;
let sectionsIndexed: Promise<void> | null = null;

const toDoc = (d: Omit<SearchDoc, 'hay' | 'titleHay'>, body = ''): SearchDoc => ({ ...d, titleHay: d.title.toLowerCase(), hay: `${d.title} ${d.context} ${body}`.toLowerCase() });

function build(): SearchDoc[] {
  const docs: SearchDoc[] = [];
  const push = (d: Omit<SearchDoc, 'hay' | 'titleHay'>, body = '') => docs.push(toDoc(d, body));

  for (const p of PAGES) push({ kind: 'page', ...p });
  for (const m of MODULES) {
    push({ kind: 'chapter', title: `${m.number}. ${m.title}`, context: m.summary, path: modulePath(m.id) }, m.tags.join(' '));
    // Section titles are known up front; full section text is added by indexSections().
    for (const s of m.sections.filter((x) => x.level === 2)) push({ kind: 'section', title: s.title, context: m.title, path: modulePath(m.id, s.id) });
  }
  for (const c of CALCULATORS) push({ kind: 'calculator', title: c.title, context: `${c.category} — ${c.description}`, path: `/calculators/${c.id}` });
  for (const s of SIMULATIONS) push({ kind: 'simulation', title: s.title, context: s.description, path: `/simulations/${s.id}` });
  for (const f of FORMULAS) push({ kind: 'formula', title: f.name, context: f.category, path: `/formulas?f=${f.id}` }, `${f.useCase} ${f.variables.map((v) => v.description).join(' ')}`);
  for (const g of GLOSSARY) push({ kind: 'glossary', title: g.term, context: g.definition, path: `/glossary?t=${encodeURIComponent(g.term)}` }, (g.aliases ?? []).join(' '));
  for (const t of TROUBLESHOOTING) push({ kind: 'troubleshooting', title: t.title, context: t.category, path: `/troubleshooting?p=${t.id}` }, [...t.symptoms, ...t.likelyCauses].join(' '));
  return docs;
}

export function getIndex() {
  if (!index) index = build();
  return index;
}

/**
 * Loads every chapter body (lazy chunks) and replaces the title-only section
 * entries with full-text ones. Resolves once; safe to call repeatedly.
 */
export function indexSections(): Promise<void> {
  if (!sectionsIndexed) {
    sectionsIndexed = Promise.all(MODULES.map(async (m) => ({ m, body: await loadModuleBody(m.id) }))).then((all) => {
      const docs = getIndex().filter((d) => d.kind !== 'section');
      for (const { m, body } of all) {
        for (const s of splitBySection(body)) {
          if (s.id) docs.push(toDoc({ kind: 'section', title: s.title, context: m.title, path: modulePath(m.id, s.id) }, s.text));
        }
      }
      index = docs;
    });
    sectionsIndexed.catch(() => (sectionsIndexed = null));
  }
  return sectionsIndexed;
}

/** Simple ranked AND-search over tokens; title matches rank higher. */
export function search(query: string, limit = 40): SearchDoc[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const kindBoost: Record<SearchKind, number> = { page: 4, chapter: 5, calculator: 4, simulation: 4, formula: 3, troubleshooting: 3, glossary: 3, section: 2 };
  const scored: { d: SearchDoc; s: number }[] = [];
  for (const d of getIndex()) {
    let s = 0;
    let ok = true;
    for (const t of tokens) {
      if (d.titleHay.includes(t)) s += d.titleHay.startsWith(t) ? 12 : 8;
      else if (d.hay.includes(t)) s += 1;
      else {
        ok = false;
        break;
      }
    }
    if (ok) scored.push({ d, s: s + kindBoost[d.kind] });
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.d);
}

/** Extract a short snippet around the first matching token. */
export function snippet(doc: SearchDoc, query: string, radius = 70): string {
  const t = query.toLowerCase().split(/\s+/).filter(Boolean)[0];
  const i = t ? doc.hay.indexOf(t) : -1;
  if (i < 0 || doc.titleHay.includes(t)) return doc.context.slice(0, radius * 2);
  const start = Math.max(0, i - radius);
  return (start > 0 ? '…' : '') + doc.hay.slice(start, i + radius) + '…';
}
