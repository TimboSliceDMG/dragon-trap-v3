import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('loads title screen without errors or WCAG AA violations', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => {
    pageErrors.push(error);
  });

  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: /dragon trap/i })).toBeVisible({ timeout: 15_000 });

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(pageErrors, 'Expected zero uncaught page errors').toEqual([]);
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
});
