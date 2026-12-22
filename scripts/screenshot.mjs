// Dev helper: capture screenshots of routes for visual review.
// Usage: node scripts/screenshot.mjs <baseUrl> <outDir> <route> [route…] [--dark] [--mobile]
import { chromium } from '@playwright/test';

const [base, outDir, ...rest] = process.argv.slice(2);
const dark = rest.includes('--dark');
const mobile = rest.includes('--mobile');
const routes = rest.filter((r) => !r.startsWith('--'));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, colorScheme: dark ? 'dark' : 'light' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
for (const r of routes) {
  await page.goto(`${base}#${r}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const name = r.replace(/[^a-z0-9]+/gi, '_') || 'home';
  await page.screenshot({ path: `${outDir}/${name}${dark ? '_dark' : ''}${mobile ? '_m' : ''}.png` });
}
await browser.close();
if (errors.length) console.log('PAGE ERRORS:\n' + errors.join('\n'));
console.log('done');
