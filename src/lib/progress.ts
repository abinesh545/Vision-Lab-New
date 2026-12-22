import { MODULES, chapterSections } from '@/content/registry';
import type { UserState } from '@/lib/store/learning';

export interface ModuleProgress {
  done: number;
  total: number;
  ratio: number;
}

export function moduleProgress(moduleId: string, completed: UserState['completed']): ModuleProgress {
  const m = MODULES.find((x) => x.id === moduleId);
  if (!m) return { done: 0, total: 0, ratio: 0 };
  const sections = chapterSections(m);
  const done = sections.filter((s) => completed[`${m.id}/${s.id}`]).length;
  return { done, total: sections.length, ratio: sections.length ? done / sections.length : 0 };
}

export function overallProgress(completed: UserState['completed']): ModuleProgress {
  let done = 0;
  let total = 0;
  for (const m of MODULES) {
    const p = moduleProgress(m.id, completed);
    done += p.done;
    total += p.total;
  }
  return { done, total, ratio: total ? done / total : 0 };
}
