import type { ModuleMeta, Section } from './types';
import { MODULE_INDEX } from './domains';
import { compareBodyFiles, joinBodyParts } from './markdown';
import sectionsByDir from 'virtual:module-sections';

/**
 * Modules are auto-discovered: src/content/modules/<id>-<slug>/meta.ts
 * (default export ModuleMeta) + markdown body (content.md followed by any
 * part-N.md files). Metadata and the section outline (computed at build time)
 * are loaded eagerly; the markdown body is a lazy chunk per file.
 */
const metas = import.meta.glob<{ default: ModuleMeta }>('./modules/*/meta.ts', { eager: true });
const bodyLoaders = import.meta.glob<string>('./modules/*/*.md', { query: '?raw', import: 'default' });

const dirOf = (p: string) => p.split('/').slice(0, -1).join('/');
const folderName = (p: string) => dirOf(p).split('/').pop()!;

export type ModuleEntry = ModuleMeta & { sections: Section[]; folder: string };

export const MODULES: ModuleEntry[] = Object.entries(metas)
  .map(([path, m]) => ({ ...m.default, folder: folderName(path), sections: sectionsByDir[folderName(path)] ?? [] }))
  .sort((a, b) => a.number - b.number);

export const getModule = (idOrSlug: string) => MODULES.find((m) => m.id === idOrSlug || m.slug === idOrSlug);

const bodyCache = new Map<string, Promise<string>>();

/** Load and concatenate a module's markdown body (cached). */
export function loadModuleBody(idOrSlug: string): Promise<string> {
  const mod = getModule(idOrSlug);
  if (!mod) return Promise.reject(new Error(`Unknown module ${idOrSlug}`));
  let p = bodyCache.get(mod.id);
  if (!p) {
    const files = Object.keys(bodyLoaders)
      .filter((f) => folderName(f) === mod.folder)
      .sort(compareBodyFiles);
    p = Promise.all(files.map((f) => bodyLoaders[f]())).then(joinBodyParts);
    p.catch(() => bodyCache.delete(mod.id));
    bodyCache.set(mod.id, p);
  }
  return p;
}

export const moduleTitle = (id: string) => getModule(id)?.title ?? MODULE_INDEX.find((m) => m.id === id)?.title ?? id;
export const moduleSlug = (id: string) => getModule(id)?.slug ?? MODULE_INDEX.find((m) => m.id === id)?.slug ?? id;
export const modulePath = (id: string, section?: string) => `/learn/${moduleSlug(id)}${section ? `?s=${section}` : ''}`;

/** Chapter sections tracked for progress = H2 headings. */
export const chapterSections = (m: { sections: Section[] }) => m.sections.filter((s) => s.level === 2);
