import { readFileSync } from 'node:fs';
import { test as base, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { assertLocalDb, BACKEND_LOG, DB_URL } from '../scripts/env.mjs';

assertLocalDb(DB_URL);
const pool = new pg.Pool({ connectionString: DB_URL, max: 2 });

export type User = { name: string; email: string; password: string };

/** The dashboard greets by the given name, the last word of the full name (Vietnamese order). */
export const greeting = (user: User) => `Hi ${user.name.split(' ').at(-1)}!`;

/** A user nobody has registered yet (unique per call, so tests can run in parallel). */
export function newUser(): User {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return { name: `Tester ${id}`, email: `e2e-${id}@example.test`, password: `pass-${id}-word` };
}

/**
 * The newest mail the backend "sent" to `to`. Without SMTP the backend writes
 * each mail to its log (MailerService), and serve.mjs copies that log to
 * e2e/.logs/backend.log. Polls, since the mail is written after the response.
 */
export async function lastMailTo(to: string): Promise<string> {
  for (let attempt = 0; attempt < 40; attempt++) {
    const log = readFileSync(BACKEND_LOG, 'utf8');
    const start = log.lastIndexOf(`To: ${to} |`);
    if (start !== -1) {
      // A mail runs until the next log line of the backend (they start with "[Nest]").
      const end = log.indexOf('[Nest]', start);
      return log.slice(start, end === -1 ? undefined : end);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No mail to ${to} in ${BACKEND_LOG.pathname}`);
}

/** Signs up through the API (quicker than the form) with the page's cookies. */
export async function register(page: Page, user: User, locale: 'en' | 'vi' = 'en') {
  const res = await page.request.post('/api/auth/register', { data: { ...user, locale } });
  expect(res.status(), await res.text()).toBe(201);
}

type Fixtures = {
  /** A fresh, signed-in user (English UI). */
  user: User;
};

export const test = base.extend<Fixtures>({
  page: async ({ page }, use) => {
    // Every test signs up or in from 127.0.0.1; the per-IP limits would trip
    // after a few dozen tests. The limits themselves are tested on their own.
    await pool.query('DELETE FROM rate_limits');
    await use(page);
  },
  user: async ({ page }, use) => {
    const user = newUser();
    await register(page, user);
    await use(user);
  },
});

export { expect };
