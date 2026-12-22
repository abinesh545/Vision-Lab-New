import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { SimulationMeta, SimulationProps } from './types';

const metaModules = import.meta.glob<{ default: SimulationMeta }>('./*/meta.ts', { eager: true });
const componentModules = import.meta.glob<{ default: ComponentType<SimulationProps> }>('./*/index.tsx');

const folderOf = (path: string) => path.split('/')[1];

export const SIMULATIONS: SimulationMeta[] = Object.entries(metaModules)
  .map(([path, m]) => ({ ...m.default, id: folderOf(path) }))
  .sort((a, b) => a.title.localeCompare(b.title));

const cache = new Map<string, LazyExoticComponent<ComponentType<SimulationProps>>>();

export function getSimulationComponent(id: string) {
  const loader = componentModules[`./${id}/index.tsx`];
  if (!loader) return undefined;
  if (!cache.has(id)) cache.set(id, lazy(loader));
  return cache.get(id)!;
}

export const getSimulationMeta = (id: string) => SIMULATIONS.find((s) => s.id === id);
