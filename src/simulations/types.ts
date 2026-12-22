/**
 * Each simulation lives in src/simulations/<id>/ with:
 *   meta.ts    — `export default` a SimulationMeta (loaded eagerly for listings/search)
 *   index.tsx  — `export default` the React component (lazy-loaded)
 * Registration is automatic (see src/simulations/registry.ts).
 */
export interface SimulationMeta {
  /** kebab-case id, equals the folder name under src/simulations/. */
  id: string;
  title: string;
  description: string;
  category: 'optics' | 'sensor' | 'data' | 'interfaces' | '3d' | 'image';
  /** Module ids this simulation supports. */
  relatedModules: string[];
  /** Honest statement of what the model simplifies. */
  limitations: string[];
}

export interface SimulationProps {
  /** True when rendered inline inside a chapter (use a compact layout). */
  embedded?: boolean;
}
