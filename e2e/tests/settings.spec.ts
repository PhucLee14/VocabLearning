import { expect, test } from './fixtures';

test.describe('settings', () => {
  test('change the password', async ({ page, user }) => {
    await page.goto('/en/settings');
    await page.getByLabel('Current password').fill(user.password);
    await page.getByLabel('New password').fill('changed-password-1');
    await page.getByRole('button', { name: 'Change password' }).click();
    await expect(page.getByText('Password changed')).toBeVisible();

    const old = await page.request.post('/api/auth/login', { data: { email: user.email, password: user.password } });
    expect(old.status()).toBe(401);
    const fresh = await page.request.post('/api/auth/login', { data: { email: user.email, password: 'changed-password-1' } });
    expect(fresh.status()).toBe(200);
  });

  test('a wrong current password does not sign the user out', async ({ page, user }) => {
    void user;
    await page.goto('/en/settings');
    await page.getByLabel('Current password').fill('not-my-password');
    await page.getByLabel('New password').fill('changed-password-1');
    await page.getByRole('button', { name: 'Change password' }).click();
    await expect(page.getByText('Wrong password')).toBeVisible();
    await expect(page).toHaveURL(/\/en\/settings$/);
  });

  test('delete the account', async ({ page, user }) => {
    await page.goto('/en/settings');
    await page.getByRole('button', { name: 'Delete account…' }).click();
    // The delete form has its own "Current password" field, below the change-password one.
    await page.locator('#del-pw').fill(user.password);
    await page.getByRole('button', { name: 'Delete forever' }).click();
    await expect(page).not.toHaveURL(/\/settings/);

    const login = await page.request.post('/api/auth/login', { data: { email: user.email, password: user.password } });
    expect(login.status()).toBe(401);
  });
});
