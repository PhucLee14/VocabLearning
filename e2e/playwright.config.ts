import { defineConfig, devices } from '@playwright/test';
import { WEB_URL } from './scripts/env.mjs';

/**
 * End-to-end tests: a real browser against the real frontend and backend,
 * on a throwaway local Postgres (scripts/serve.mjs). Nothing here touches
 * production. Run with `npm test` in e2e/ (see README.md).
 */
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'on-failure' }]],
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    // Phone layout (top bar + bottom bar instead of the sidebar): the tests tagged @mobile.
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
  webServer: {
    command: 'node scripts/serve.mjs',
    url: `${WEB_URL}/en/login`,
    // Docker + migrations + two builds on the first run.
    timeout: 600_000,
    // Locally a suite already running from `npm run serve` is reused (quick reruns).
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
    stderr: 'pipe',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
});
