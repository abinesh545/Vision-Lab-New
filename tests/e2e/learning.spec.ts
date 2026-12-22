import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { go } from './helpers';

test.describe('personal learning data', () => {
  test('section completion persists and backup export/import round-trips', async ({ page, isMobile }) => {
    test.skip(isMobile, 'TOC completion controls are in the desktop right sidebar');
    await page.setViewportSize({ width: 1440, height: 900 });
    await go(page, '/learn/image-size');
    const aside = page.getByRole('complementary', { name: 'Chapter tools' });
    const firstToggle = aside.getByRole('button', { name: /^Mark “.+” complete$/ }).first();
    const label = (await firstToggle.getAttribute('aria-label'))!;
    await firstToggle.click();
    await expect(aside.getByRole('button', { name: label.replace('Mark', 'Unmark') })).toBeVisible();
    await page.reload();
    await expect(aside.getByRole('button', { name: label.replace('Mark', 'Unmark') })).toBeVisible();

    // Notes autosave
    await aside.getByLabel('Personal notes').fill('Remember: stride ≠ width × bytes per pixel');
    await expect(aside.getByText(/^Saved /)).toBeVisible();

    // Export
    await go(page, '/settings');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export backup/ }).click()]);
    const path = await download.path();
    const backup = JSON.parse(await readFile(path!, 'utf8'));
    expect(backup.format).toBe('visionlab-backup');
    expect(Object.keys(backup.data.completed).length).toBe(1);
    expect(backup.data.notes.m13.text).toContain('stride');

    // Reset then import
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: /Reset all local data/ }).click();
    await expect(page.getByText('All local data cleared.')).toBeVisible();
    await page.getByLabel('Backup file').setInputFiles(path!);
    await expect(page.getByText(/imported \(merge\)/)).toBeVisible();
    await go(page, '/learn/image-size');
    await expect(aside.getByRole('button', { name: label.replace('Mark', 'Unmark') })).toBeVisible();
  });

  test('importing an invalid file reports an error', async ({ page }) => {
    await go(page, '/settings');
    await page.getByLabel('Backup file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
    await expect(page.getByText(/Import failed/)).toBeVisible();
  });

  test('module quiz can be completed', async ({ page }) => {
    await go(page, '/learn/adc');
    await page.getByRole('tab', { name: /Revision quiz/ }).click();
    const quiz = page.getByTestId('quiz');
    for (;;) {
      await quiz.getByRole('radio').first().click();
      const next = quiz.getByRole('button', { name: /Next question|Finish/ });
      const finish = (await next.textContent())?.includes('Finish');
      await next.click();
      if (finish) break;
    }
    await expect(page.getByTestId('quiz-finished')).toBeVisible();
  });

  test('bookmarks appear on the dashboard', async ({ page }) => {
    await go(page, '/learn/bandwidth');
    await page.getByRole('button', { name: 'Bookmark', exact: true }).click();
    await go(page, '/');
    await expect(page.getByRole('link', { name: 'Camera Bandwidth Calculations' }).first()).toBeVisible();
  });
});
