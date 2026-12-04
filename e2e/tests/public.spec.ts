import { expect, test } from './fixtures';

test.describe('public pages', () => {
  test('landing page in English and Vietnamese @mobile', async ({ page }) => {
    await page.goto('/en');
    await expect(page.getByRole('heading', { level: 1, name: 'Learn English words and keep them' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign up free' }).first()).toBeVisible();

    await page.goto('/vi');
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('the root address picks a locale', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/(en|vi)$/);
  });

  test('unknown address shows our 404 page @mobile', async ({ page }) => {
    const res = await page.goto('/en/no-such-page/at-all');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Back to the home page' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Learn English words and keep them' })).toBeVisible();
  });

  test('app pages send a signed-out visitor to sign in, then back', async ({ page }) => {
    await page.goto('/en/flashcards');
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fflashcards/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });
});
