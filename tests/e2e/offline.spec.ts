import { test, expect } from '@playwright/test';

test('PWA works offline after the first visit', async ({ page, context, browserName }) => {
  test.setTimeout(60_000);
  test.skip(browserName !== 'chromium', 'service worker offline test runs on Chromium');
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Reload so the page is controlled by the active service worker.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 20_000 }).toBe(true);
  // Make sure precaching has finished before cutting the network.
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (reg.installing || reg.waiting) await new Promise((r) => setTimeout(r, 2000));
  });

  await context.setOffline(true);
  await page.goto('./#/calculators/raw-image-size');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Raw image size' })).toBeVisible();
  await page.goto('./#/learn/adc');
  await expect(page.locator('main h1')).toBeVisible();
  await context.setOffline(false);
});

test('web app manifest is valid and icons resolve under the subpath', async ({ request }) => {
  const res = await request.get('manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest.name).toContain('VisionLab');
  for (const icon of manifest.icons) {
    const r = await request.get(icon.src);
    expect(r.ok(), icon.src).toBe(true);
  }
});
