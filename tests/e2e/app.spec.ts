import { test, expect } from '@playwright/test';
import { go, trackErrors } from './helpers';

test.describe('shell, routing and GitHub Pages subpath', () => {
  test('dashboard loads under the /visionlab/ subpath with assets resolved', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('./');
    await expect(page).toHaveTitle(/VisionLab/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('From Photons to Pixels');
    expect(page.url()).toContain('/visionlab/');
    expect(errors).toEqual([]);
  });

  test('deep link survives a hard refresh', async ({ page }) => {
    await page.goto('./#/calculators/raw-image-size');
    await expect(page.getByRole('heading', { level: 1, name: 'Raw image size' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Raw image size' })).toBeVisible();
  });

  test('unknown route shows a 404 page inside the app', async ({ page }) => {
    await go(page, '/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });

  test('theme toggle switches dark mode and persists', async ({ page }) => {
    await go(page, '/settings');
    await page.getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('radio', { name: 'Light' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });

  test('global search opens with Ctrl+K and navigates', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard shortcut is a desktop interaction');
    await go(page, '/');
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Search VisionLab' });
    await expect(dialog).toBeVisible();
    await page.getByLabel('Search query').fill('raw image size');
    await expect(dialog.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#\/calculators\/raw-image-size/);
  });

  test('search button works on touch devices', async ({ page }) => {
    await go(page, '/');
    await page.getByRole('button', { name: 'Open search' }).click();
    await page.getByLabel('Search query').fill('glossary');
    await page.getByRole('option').first().click();
    await expect(page.locator('main h1')).toBeVisible();
  });
});

test.describe('mobile navigation', () => {
  test('hamburger toggles the sidebar', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await go(page, '/');
    const toggle = page.getByRole('button', { name: 'Toggle navigation' });
    await toggle.click();
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Calculator laboratory' }).click();
    await expect(page).toHaveURL(/#\/calculators$/);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });
});
