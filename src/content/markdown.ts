import type { Section } from './types';

/**
 * Order of markdown files inside a module folder: content.md first, then
 * part-N.md numerically, then anything else alphabetically. Shared by the
 * runtime loader and the build-time section extractor so both agree.
 */
export function compareBodyFiles(a: string, b: string): number {
  const rank = (p: string) => {
    const name = p.split('/').pop()!;
    if (name === 'content.md') return 0;
    const n = /^part-(\d+)\.md$/.exec(name);
    return n ? Number(n[1]) : Number.MAX_SAFE_INTEGER;
  };
  return rank(a) - rank(b) || a.localeCompare(b);
}

/** Join module body parts in canonical order. */
export function joinBodyParts(parts: string[]): string {
  return parts.map((p) => p.trimEnd()).join('\n\n');
}

/** GitHub-style heading slug. Must stay in sync with rehypeHeadingIds. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\$[^$]*\$/g, (m) => m.replace(/[\\{}^_$]/g, ''))
    .replace(/[`*_~[\]()]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/** Creates a de-duplicating slugger (second "Summary" → "summary-1"). */
export function createSlugger() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = slugify(text) || 'section';
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n === 0 ? base : `${base}-${n}`;
  };
}

/** Strip inline markdown so headings display cleanly in the TOC. */
export function plainHeading(text: string): string {
  return text.replace(/[`*_]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
}

/** Extract H2/H3 sections, ignoring fenced code blocks. */
export function extractSections(markdown: string): Section[] {
  const slug = createSlugger();
  const out: Section[] = [];
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const level = m[1].length;
    const id = slug(plainHeading(m[2]));
    if (level === 2 || level === 3) out.push({ id, title: plainHeading(m[2]), level: level as 2 | 3 });
  }
  return out;
}

/** Plain text for search indexing: drops code fences, math, and markdown syntax. */
export function markdownToPlain(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]*\$/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^>\s*\[![A-Z]+\]/gm, '')
    .replace(/[#>*_`|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Split markdown into chunks keyed by H2 section for section-level search. */
export function splitBySection(markdown: string): { id: string; title: string; text: string }[] {
  const slug = createSlugger();
  const chunks: { id: string; title: string; text: string }[] = [];
  let current = { id: '', title: '', text: '' };
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const m = !inFence && /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) {
      const id = slug(plainHeading(m[2]));
      if (m[1].length === 2) {
        if (current.text.trim() || current.id) chunks.push(current);
        current = { id, title: plainHeading(m[2]), text: '' };
        continue;
      }
    }
    current.text += line + '\n';
  }
  chunks.push(current);
  return chunks.map((c) => ({ ...c, text: markdownToPlain(c.text) }));
}
