# End-to-end tests

Playwright drives a real browser through the real frontend and backend. Everything runs locally on a throwaway Postgres: the suite never touches the production database.

## Run

Needs Docker (OrbStack or Docker Desktop) and the `node_modules` of `backend/` and `frontend/`.

```bash
cd e2e
npm install
npx playwright install chromium   # once
npm test                          # everything: starts the servers, runs the tests, stops the servers
```

A cold run takes about a minute: about 20 s for the database, 15–20 s for the frontend build, then the tests.

Other commands:
- `npm run test:ui`: Playwright's UI mode, to watch and debug tests.
- `npm run report`: opens the last HTML report (traces of failed tests included).
- `npx playwright test tests/auth.spec.ts`: one file. `--project=mobile` runs only the phone layout.

### Quicker reruns while writing tests

```bash
npm run serve                          # terminal 1: keeps the servers up (Ctrl+C stops them and removes the DB)
E2E_SKIP_BUILD=1 npm run serve         # the same, reusing the last frontend build
npm test                               # terminal 2: reuses the running servers
```

Rebuild (plain `npm run serve`) after changing frontend code.

## What runs

`scripts/serve.mjs` starts, in this order:

| Part | Where | Notes |
|---|---|---|
| Postgres 18 | Docker, `127.0.0.1:54329` (`compose.yml`) | Data in memory. Every start migrates it and seeds the 71 topics and the 53 sample words (`backend/prisma/seed/`). |
| Backend | `http://localhost:4399/api` | Compiled into `backend/.e2e-dist`, never `dist/` (which `npm run start:dev` runs from). Runs from a folder without a `.env`, and gets every variable overridden (`scripts/env.mjs`): local DB, no Google, no SMTP. |
| Frontend | `http://localhost:3399` | A production build (`next build`) in `frontend/.next-e2e` (`NEXT_DIST_DIR`), so it can run beside `npm run dev`. |

The ports differ from the dev servers' (3300/4300), so the suite can run while you develop.

**Mail:** without SMTP the backend writes each mail to its log. `serve.mjs` copies that log to `.logs/backend.log`, and `lastMailTo(email)` in `tests/fixtures.ts` reads the newest mail to an address (verification and password-reset links).

**Rate limits:** every test signs up from `127.0.0.1`, so the `page` fixture empties `rate_limits` before each test.

## Writing tests

- Import `test` and `expect` from `./fixtures`, not from `@playwright/test`.
- The `user` fixture gives a fresh, signed-in user (English UI). `newUser()` and `register(page, user)` are there for tests that need more control.
- Use English pages (`/en/...`) and English text from `frontend/messages/en.json`.
- Add `@mobile` to a test's title to run it on the phone layout too (the `mobile` project, Pixel 7).
- Prefer `getByRole` to `getByLabel` after a client-side navigation. Next 16 keeps the previous page in the DOM, hidden; `getByRole` skips hidden elements, while `getByLabel` can find two fields.
- Next also renders an empty `role="alert"` (its route announcer): look for a form's alert inside `getByRole('main')`.
