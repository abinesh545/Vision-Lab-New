import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './app/App';
import './index.css';

// Apply the stored theme before first paint to avoid a light/dark flash.
try {
  const stored = JSON.parse(localStorage.getItem('visionlab-user') ?? '{}')?.state?.theme;
  const dark = stored === 'dark' || ((!stored || stored === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
} catch {
  /* storage unavailable: fall back to light */
}

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
