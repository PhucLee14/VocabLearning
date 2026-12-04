import { expect, test } from './fixtures';

test.describe('word bank', () => {
  test('topics list, a topic and one of its words @mobile', async ({ page, user }) => {
    void user;
    await page.goto('/en/topics');
    await expect(page.getByRole('heading', { level: 1, name: 'Topics' })).toBeVisible();
    await page.getByRole('link', { name: /People & Family/ }).first().click();
    await expect(page).toHaveURL(/\/en\/topics\/people-family$/);
    await expect(page.getByRole('heading', { level: 1, name: /People & Family/ })).toBeVisible();

    await page.getByRole('link', { name: /^mother\b/ }).first().click();
    await expect(page).toHaveURL(/\/en\/words\/mother-noun-1$/);
    await expect(page.getByRole('heading', { level: 1, name: 'mother' })).toBeVisible();
  });

  test('an unknown word shows the 404 page', async ({ page, user }) => {
    void user;
    await page.goto('/en/words/no-such-word-noun-1');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });

  test('a note on a word is kept', async ({ page, user }) => {
    void user;
    await page.goto('/en/words/friend-noun-1');
    const note = page.getByRole('textbox').first();
    await note.fill('My best friend is Lan.');
    await page.getByRole('button', { name: 'Save note' }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('textbox').first()).toHaveValue('My best friend is Lan.');
  });
});
