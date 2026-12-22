import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { compareBodyFiles, extractSections, joinBodyParts } from '../src/content/markdown';

/**
 * Exposes `virtual:module-sections`: { [moduleFolder]: Section[] }.
 *
 * Chapter bodies are large and lazy-loaded, but the sidebar, dashboard and
 * progress tracking need every module's H2/H3 outline up front. Extracting the
 * outline at build time keeps the markdown out of the initial bundle while
 * using exactly the same slugger as the renderer.
 */
export function moduleSections(): Plugin {
  const VIRTUAL = 'virtual:module-sections';
  const RESOLVED = '\0' + VIRTUAL;
  let modulesDir = '';

  return {
    name: 'visionlab-module-sections',
    configResolved(cfg) {
      modulesDir = resolve(cfg.root, 'src/content/modules');
    },
    resolveId(id) {
      return id === VIRTUAL ? RESOLVED : undefined;
    },
    load(id) {
      if (id !== RESOLVED) return;
      const out: Record<string, unknown> = {};
      if (existsSync(modulesDir)) {
        for (const dir of readdirSync(modulesDir, { withFileTypes: true })) {
          if (!dir.isDirectory()) continue;
          const files = readdirSync(join(modulesDir, dir.name))
            .filter((f) => f.endsWith('.md'))
            .sort(compareBodyFiles);
          const parts = files.map((f) => {
            const path = join(modulesDir, dir.name, f);
            this.addWatchFile(path);
            return readFileSync(path, 'utf8');
          });
          out[dir.name] = extractSections(joinBodyParts(parts));
        }
      }
      return `export default ${JSON.stringify(out)};`;
    },
    handleHotUpdate({ file, server }) {
      if (file.replace(/\\/g, '/').includes('/src/content/modules/') && file.endsWith('.md')) {
        const mod = server.moduleGraph.getModuleById(RESOLVED);
        if (mod) server.moduleGraph.invalidateModule(mod);
      }
    },
  };
}
