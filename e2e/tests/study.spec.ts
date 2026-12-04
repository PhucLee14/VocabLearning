import { expect, test } from './fixtures';

test.describe('studying', () => {
  test('learn five new words, then practise them as flashcards @mobile', async ({ page, user }) => {
    void user;
    await page.goto('/en/learn?start=1&limit=5');

    // Intro cards: learn every word.
    for (let i = 1; i <= 5; i++) {
      await expect(page.getByText(`New word ${i}/5`)).toBeVisible();
      await page.getByRole('button', { name: 'Learn this word' }).click();
    }

    // Quiz: one answer per word, right or wrong.
    for (let i = 1; i <= 5; i++) {
      await expect(page.getByText(`Quiz ${i}/5`)).toBeVisible();
      await page.getByRole('main').getByRole('button', { name: /^1 / }).click();
      await expect(page.getByRole('status')).toBeVisible();
      await page.getByRole('button', { name: 'Continue' }).click();
    }

    await expect(page.getByRole('heading', { name: 'Session complete!' })).toBeVisible();
    await expect(page.getByRole('definition').first()).toHaveText('5');

    // The five words are now "learned": practise them (the schedule stays as it is).
    await page.goto('/en/flashcards?mode=practice&start=1');
    for (let i = 0; i < 5; i++) {
      await page.getByRole('button', { name: 'Show answer' }).click();
      await page.getByRole('button', { name: /^Good/ }).click();
    }
    await expect(page.getByRole('heading', { name: 'All done!' })).toBeVisible();
  });

  test('"I know this" skips words without a quiz', async ({ page, user }) => {
    void user;
    await page.goto('/en/learn?start=1&limit=5');
    for (let i = 1; i <= 5; i++) {
      await expect(page.getByText(`New word ${i}/5`)).toBeVisible();
      await page.getByRole('button', { name: 'I know this' }).click();
    }
    await expect(page.getByRole('heading', { name: 'Session complete!' })).toBeVisible();
    await expect(page.getByRole('definition').nth(1)).toHaveText('5');
  });

  test('the dashboard counts what was studied today', async ({ page, user }) => {
    void user;
    await page.goto('/en/learn?start=1&limit=5');
    for (let i = 1; i <= 5; i++) {
      await expect(page.getByText(`New word ${i}/5`)).toBeVisible();
      await page.getByRole('button', { name: 'Learn this word' }).click();
    }
    await expect(page.getByText('Quiz 1/5')).toBeVisible();

    await page.goto('/en/dashboard');
    await expect(page.getByRole('heading', { name: 'Recently studied' })).toBeVisible();
    await expect(page.getByText("You haven't studied any words yet.")).toHaveCount(0);
  });
});
