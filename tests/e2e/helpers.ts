import { expect, type Page } from '@playwright/test';

/** Collects uncaught page errors and console errors for later assertion. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

/** Navigate to a hash route under the configured subpath base URL. */
export async function go(page: Page, route: string) {
  await page.goto(`./#${route}`);
  await expect(page.locator('main')).toBeVisible();
}

/** Fails if the document is wider than the viewport (horizontal scroll). */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'page should not scroll horizontally').toBeLessThanOrEqual(1);
}
