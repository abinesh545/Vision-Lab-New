import { defineConfig, devices } from '@playwright/test';

// E2E tests run against the production build served under a GitHub Pages-like
// subpath (/visionlab/) to verify subpath compatibility.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  retries: 0,
  use: { baseURL: 'http://localhost:4173/visionlab/', trace: 'retain-on-failure' },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort --base /visionlab/',
    url: 'http://localhost:4173/visionlab/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
