import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { expectNoHorizontalOverflow, go, trackErrors } from './helpers';

/** Collect hash routes linked from an index page (e.g. all calculators). */
async function collectRoutes(page: Page, indexRoute: string, prefix: string) {
  await go(page, indexRoute);
  // Index pages are lazy routes: wait until their links have rendered.
  await page.locator(`main a[href^="#${prefix}"]`).first().waitFor();
  const hrefs = await page.locator(`main a[href^="#${prefix}"]`).evaluateAll((els) => els.map((e) => e.getAttribute('href')!));
  return [...new Set(hrefs.map((h) => h.slice(1)))];
}

test.describe('every page renders without runtime errors', () => {
  test.describe.configure({ timeout: 240_000 });

  test('all modules', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop crawl');
    const routes = await collectRoutes(page, '/learn', '/learn/');
    expect(routes.length).toBe(25);
    const errors = trackErrors(page);
    for (const r of routes) {
      await go(page, r);
      await expect(page.locator('main h1'), r).toBeVisible();
      await expect(page.locator('.vl-prose h2').first(), r).toBeVisible();
      // No unresolved widgets
      await expect(page.getByText(/is not available\.|Unknown widget/), r).toHaveCount(0);
      // KaTeX rendered with no parse errors
      expect(await page.locator('.katex-error').count(), `${r} katex errors`).toBe(0);
    }
    expect(errors).toEqual([]);
  });

  test('all calculators compute', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop crawl');
    const routes = await collectRoutes(page, '/calculators', '/calculators/');
    expect(routes.length).toBe(30);
    const errors = trackErrors(page);
    for (const r of routes) {
      await go(page, r);
      await expect(page.getByTestId('calc-result').first(), r).toBeVisible();
      // Every preset button produces a result without an error banner
      const presets = page.getByTestId('calc-preset');
      const n = await presets.count();
      expect(n, `${r} presets`).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        await presets.nth(i).click();
        await expect(page.getByRole('alert'), `${r} preset ${i}`).toHaveCount(0);
        await expect(page.getByTestId('calc-result').first(), `${r} preset ${i}`).toBeVisible();
      }
    }
    expect(errors).toEqual([]);
  });

  test('all simulations', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop crawl');
    const routes = await collectRoutes(page, '/simulations', '/simulations/');
    expect(routes.length).toBeGreaterThanOrEqual(12);
    const errors = trackErrors(page);
    for (const r of routes) {
      await go(page, r);
      await expect(page.getByText('Model limitations'), r).toBeVisible();
      await expect(page.getByText('Loading simulation…'), r).toHaveCount(0, { timeout: 15_000 });
    }
    expect(errors).toEqual([]);
  });

  test('reference and practice pages', async ({ page }) => {
    const errors = trackErrors(page);
    for (const r of ['/graph', '/formulas', '/troubleshooting', '/glossary', '/practice/quiz', '/practice/flashcards', '/practice/revision', '/practice/exercises', '/notes', '/settings', '/playground']) {
      await go(page, r);
      await expect(page.locator('main h1'), r).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});

test.describe('calculator behaviour', () => {
  test('inputs update results and invalid input is reported', async ({ page }) => {
    await go(page, '/calculators/raw-image-size');
    const calc = page.getByTestId('calc-raw-image-size');
    await calc.getByLabel('Width').fill('1600');
    await calc.getByLabel('Height').fill('720');
    await calc.getByLabel('Pixel format').selectOption('RGB8');
    await expect(calc.getByTestId('calc-result').first()).toHaveText(/3\.456\s*MB/);
    await calc.getByLabel('Width').fill('-3');
    await expect(calc.getByText('Minimum is 1')).toBeVisible();
    await calc.getByLabel('Width').fill('');
    await expect(calc.getByText('Enter a valid number')).toBeVisible();
  });

  test('preset and reverse mode', async ({ page }) => {
    await go(page, '/calculators/raw-image-size');
    await page.getByRole('button', { name: '1000×1000 BayerRG10p' }).click();
    await expect(page.getByTestId('calc-result').first()).toHaveText(/1\.25\s*MB/);
  });
});

test.describe('responsive layout', () => {
  for (const r of ['/', '/learn/image-size', '/calculators/camera-bandwidth', '/simulations/optical-bench', '/playground', '/graph', '/formulas']) {
    test(`no horizontal overflow: ${r}`, async ({ page }) => {
      await go(page, r);
      await page.waitForTimeout(300);
      await expectNoHorizontalOverflow(page);
    });
  }
});

test.describe('accessibility (axe, WCAG 2 A/AA)', () => {
  for (const r of ['/', '/learn/adc', '/calculators/camera-bandwidth', '/formulas', '/troubleshooting', '/settings']) {
    for (const theme of ['light', 'dark'] as const) {
      test(`${r} (${theme})`, async ({ page, isMobile }) => {
        test.skip(isMobile, 'run axe on desktop');
        await page.addInitScript((t) => localStorage.setItem('visionlab-user', JSON.stringify({ state: { theme: t }, version: 1 })), theme);
        await go(page, r);
        await page.waitForTimeout(300);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa'])
          // KaTeX MathML and third-party math markup are excluded from contrast checks.
          .exclude('.katex')
          .analyze();
        const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
      });
    }
  }
});
