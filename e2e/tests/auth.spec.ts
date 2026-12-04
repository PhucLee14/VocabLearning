import { expect, greeting, lastMailTo, newUser, register, test } from './fixtures';

// The form's own alert: Next also renders an empty role="alert" (its route announcer).
const formAlert = (page: import('@playwright/test').Page) => page.getByRole('main').getByRole('alert');

test.describe('accounts', () => {
  test('sign up with the form lands on the dashboard @mobile', async ({ page }) => {
    const user = newUser();
    await page.goto('/en/register');
    await page.getByLabel('Your name').fill(user.name);
    await page.getByLabel('Email').fill(user.email);
    await page.getByLabel('Password').fill(user.password);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/en\/dashboard$/);
    await expect(page.getByRole('heading', { name: greeting(user) })).toBeVisible();
  });

  test('an email that already has an account cannot sign up again', async ({ page, user }) => {
    await page.context().clearCookies();
    await page.goto('/en/register');
    await page.getByLabel('Your name').fill('Someone else');
    await page.getByLabel('Email').fill(user.email);
    await page.getByLabel('Password').fill('another-password');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(formAlert(page)).toHaveText('This email already has an account. Please sign in.');
  });

  test('sign out, then sign in again (and a wrong password is refused)', async ({ page, user }) => {
    await page.goto('/en/dashboard');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/en\/login$/);

    await page.goto('/en/dashboard');
    await expect(page).toHaveURL(/\/en\/login\?next=/);

    await page.getByLabel('Email').fill(user.email);
    await page.getByLabel('Password').fill('not-the-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(formAlert(page)).toContainText('Wrong email or password.');

    await page.getByLabel('Password').fill(user.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/en\/dashboard$/);
    await expect(page.getByRole('heading', { name: greeting(user) })).toBeVisible();
  });

  test('sign out from the phone menu @mobile', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'the "More" menu is the phone layout');
    await register(page, newUser());
    await page.goto('/en/dashboard');
    await page.getByRole('button', { name: 'More' }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/en\/login$/);
  });

  test('verify the email with the link from the sign-up mail', async ({ page, user }) => {
    const mail = await lastMailTo(user.email);
    const link = mail.match(/https?:\/\/\S+\/verify-email#token=[\w-]+/)?.[0];
    expect(link, mail).toBeTruthy();

    await page.goto(link!);
    await page.getByRole('button', { name: 'Verify email' }).click();
    await expect(page.getByText('Your email is verified. Thank you!')).toBeVisible();
  });

  test('forgotten password: reset by mail, old password stops working', async ({ page, user }) => {
    await page.context().clearCookies();
    await page.goto('/en/login');
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect(page).toHaveURL(/\/en\/forgot-password$/);
    // By role, not label: after a client-side navigation Next keeps the login page in the DOM, hidden.
    await page.getByRole('textbox', { name: 'Email' }).fill(user.email);
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByText(`If ${user.email} has a Godee account`)).toBeVisible();

    const link = (await lastMailTo(user.email)).match(/https?:\/\/\S+\/reset-password#token=[\w-]+/)?.[0];
    expect(link).toBeTruthy();
    await page.goto(link!);
    await page.getByLabel('New password').fill('a-brand-new-password');
    await page.getByRole('button', { name: 'Save new password' }).click();
    await expect(page.getByText('Your password has been changed. Sign in with the new one.')).toBeVisible();

    const old = await page.request.post('/api/auth/login', { data: { email: user.email, password: user.password } });
    expect(old.status()).toBe(401);
    const fresh = await page.request.post('/api/auth/login', { data: { email: user.email, password: 'a-brand-new-password' } });
    expect(fresh.status()).toBe(200);
  });
});
