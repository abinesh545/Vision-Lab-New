/// <reference types="vite/client" />

declare module 'virtual:module-sections' {
  import type { Section } from '@/content/types';
  const sections: Record<string, Section[]>;
  export default sections;
}
