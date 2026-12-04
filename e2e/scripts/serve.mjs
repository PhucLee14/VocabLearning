/**
 * Starts everything the e2e suite runs against, then stays in the foreground
 * until it is stopped (Playwright's `webServer` starts and stops it):
 *
 * 1. a fresh Postgres in Docker, migrated and seeded (db.mjs);
 * 2. the backend, compiled into backend/.e2e-dist (never dist/, which
 *    `npm run start:dev` runs from), on port 4399 with only local settings;
 * 3. the frontend, a production build in frontend/.next-e2e (beside a running
 *    `npm run dev`, which owns .next), served by `next start` on port 3399.
 *
 * E2E_SKIP_BUILD=1 reuses the last frontend build (quicker reruns while
 * writing tests; rebuild after changing frontend code).
 */
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, createWriteStream, existsSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dbDown, dbUp } from './db.mjs';
import { API_URL, BACKEND_LOG, backendEnv, frontendEnv, WEB_PORT } from './env.mjs';

const backend = fileURLToPath(new URL('../../backend', import.meta.url));
const frontend = fileURLToPath(new URL('../../frontend', import.meta.url));
const children = [];

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
  // The database goes too: the next run starts from a clean one anyway.
  try {
    dbDown();
  } catch (error) {
    console.error(error);
  }
  process.exit(code);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

function start(name, cmd, args, options, log) {
  const child = spawn(cmd, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (chunk) => {
      process.stdout.write(`[${name}] ${chunk}`);
      log?.write(chunk);
    });
  }
  child.on('exit', (code) => {
    console.error(`[${name}] exited with ${code}`);
    stop(1);
  });
  children.push(child);
  return child;
}

async function waitFor(url, seconds) {
  const until = Date.now() + seconds * 1000;
  while (Date.now() < until) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`e2e: ${url} did not answer within ${seconds} s`);
}

/**
 * `next build` with another distDir rewrites next-env.d.ts (and may add its
 * types folder to tsconfig.json): put both back, so the editor and
 * `npm run typecheck` keep using the dev server's types.
 */
function buildFrontend() {
  const kept = ['next-env.d.ts', 'tsconfig.json'].filter((file) => existsSync(`${frontend}/${file}`));
  for (const file of kept) copyFileSync(`${frontend}/${file}`, `${frontend}/.e2e-${file}.bak`);
  try {
    execFileSync('npx', ['next', 'build'], { cwd: frontend, env: { ...process.env, ...frontendEnv }, stdio: 'inherit' });
  } finally {
    for (const file of kept) {
      copyFileSync(`${frontend}/.e2e-${file}.bak`, `${frontend}/${file}`);
      rmSync(`${frontend}/.e2e-${file}.bak`);
    }
  }
}

dbUp();

execFileSync(
  'npx',
  ['tsc', '-p', 'tsconfig.build.json', '--outDir', '.e2e-dist', '--incremental', 'false', '--declaration', 'false', '--sourceMap', 'false'],
  { cwd: backend, stdio: 'inherit' },
);
mkdirSync(new URL('../.logs', import.meta.url), { recursive: true });
const log = createWriteStream(BACKEND_LOG, { flags: 'w' });
// cwd .e2e-dist: no .env there, so nothing from backend/.env is read.
start('api', process.execPath, ['main.js'], { cwd: `${backend}/.e2e-dist`, env: { ...process.env, ...backendEnv } }, log);
await waitFor(`${API_URL}/health`, 60);

if (process.env.E2E_SKIP_BUILD !== '1' || !existsSync(`${frontend}/.next-e2e/BUILD_ID`)) buildFrontend();
start('web', 'npx', ['next', 'start', '-p', String(WEB_PORT)], { cwd: frontend, env: { ...process.env, ...frontendEnv } });
