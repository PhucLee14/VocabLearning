/**
 * Ports, URLs and the environment of the e2e servers. Everything is local:
 * the suite must never reach the production database, so the backend gets
 * every variable of backend/.env overridden here (process env wins over .env
 * in both @nestjs/config and dotenv) and runs from a folder without a .env.
 */
export const DB_URL = 'postgresql://godee:godee@127.0.0.1:54329/godee_e2e';
export const API_PORT = 4399;
export const WEB_PORT = 3399;
export const WEB_URL = `http://localhost:${WEB_PORT}`;
export const API_URL = `http://localhost:${API_PORT}/api`;
/** Shared with the tests (fixtures read mail from the backend's log). */
export const BACKEND_LOG = new URL('../.logs/backend.log', import.meta.url);

export const backendEnv = {
  NODE_ENV: 'test',
  DATABASE_URL: DB_URL,
  DIRECT_URL: DB_URL,
  PORT: String(API_PORT),
  FRONTEND_URL: WEB_URL,
  // Google sign-in off; no SMTP, so mail is written to the log instead of sent.
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
  SMTP_HOST: '',
  SMTP_PORT: '',
  SMTP_SECURE: '',
  SMTP_USER: '',
  SMTP_PASS: '',
  MAIL_FROM: 'Godee e2e <e2e@localhost>',
  CRON_SECRET: 'e2e-cron-secret',
};

export const frontendEnv = {
  API_URL,
  NEXT_DIST_DIR: '.next-e2e',
  NEXT_TELEMETRY_DISABLED: '1',
};

/** Refuses anything but the local test database. */
export function assertLocalDb(url) {
  const host = new URL(url).hostname;
  if (host !== '127.0.0.1' && host !== 'localhost') throw new Error(`e2e: refusing to use a non-local database (${host})`);
}
