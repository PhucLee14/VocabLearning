/**
 * The e2e database: `node scripts/db.mjs up` starts a fresh Postgres in Docker
 * (compose.yml), applies the migrations and seeds the topics and the 53 sample
 * words; `down` removes it.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { assertLocalDb, DB_URL } from './env.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const backend = fileURLToPath(new URL('../../backend', import.meta.url));

/** `docker` from PATH, or OrbStack's when its bin folder is not on PATH. */
function docker() {
  const orb = `${homedir()}/.orbstack/bin/docker`;
  try {
    execFileSync('docker', ['--version'], { stdio: 'ignore' });
    return 'docker';
  } catch {
    if (existsSync(orb)) return orb;
    throw new Error('e2e: Docker is needed for the test database (OrbStack or Docker Desktop)');
  }
}

function run(cmd, args, options = {}) {
  execFileSync(cmd, args, { stdio: 'inherit', ...options });
}

export function dbDown() {
  run(docker(), ['compose', '-f', 'compose.yml', 'down', '--volumes'], { cwd: root });
}

export function dbUp() {
  assertLocalDb(DB_URL);
  dbDown();
  run(docker(), ['compose', '-f', 'compose.yml', 'up', '--detach', '--wait'], { cwd: root });
  const env = { ...process.env, DATABASE_URL: DB_URL, DIRECT_URL: DB_URL };
  run('npx', ['prisma', 'migrate', 'deploy'], { cwd: backend, env });
  run('npx', ['prisma', 'db', 'seed'], { cwd: backend, env });
  run('npx', ['tsx', 'scripts/words/import.ts', 'prisma/seed/words-sample.enriched.json'], { cwd: backend, env });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const command = process.argv[2];
  if (command === 'up') dbUp();
  else if (command === 'down') dbDown();
  else throw new Error('Usage: node scripts/db.mjs up|down');
}
