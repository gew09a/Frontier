/** The PostgreSQL container described in docker-compose.yml. */
import { spawn, spawnSync } from 'node:child_process';
import { portState, root } from './run-lib.mjs';

/** docker is a real program on every system, so no shell is needed. */
const ask = (args) => spawnSync('docker', args, { cwd: root, encoding: 'utf8', timeout: 20_000, windowsHide: true });
const show = (args) => new Promise((resolve, reject) => {
  const child = spawn('docker', args, { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
  child.once('error', reject);
  child.once('exit', (code) => resolve(code ?? 1));
});

/** 'ready', or why not: 'missing' (no Docker, or one without compose), 'stopped' (installed, but its engine is not running). */
export function dockerState() {
  if (ask(['compose', 'version']).status !== 0) return 'missing';
  return ask(['info', '--format', '{{.ServerVersion}}']).status === 0 ? 'ready' : 'stopped';
}

// The same names and defaults as in docker-compose.yml.
const setting = (name, fallback) => process.env[name] || fallback;
const port = () => Number(setting('POSTGRES_PORT', '5432'));
export const dockerUrl = () => {
  const [user, password, database] = [setting('POSTGRES_USER', 'frontier'), setting('POSTGRES_PASSWORD', 'frontier'), setting('POSTGRES_DB', 'frontier')].map(encodeURIComponent);
  return `postgres://${user}:${password}@127.0.0.1:${port()}/${database}`;
};

export const dockerRunning = () => Boolean(ask(['compose', 'ps', '--status', 'running', '--quiet', 'postgres']).stdout?.trim());

/** Starts the container and waits until it is healthy. `started` is false when it was already running. */
export async function startDocker() {
  if (dockerRunning()) return { url: dockerUrl(), started: false, stop: stopDocker };
  const state = await portState(port());
  if (state === 'busy') throw new Error(`Port ${port()} is already in use, probably by another PostgreSQL. Either set DATABASE_URL in .env to use that one, or set POSTGRES_PORT in .env to a free port, for example ${port() + 1}.`);
  if (state === 'reserved') throw new Error(`Windows has reserved port ${port()}. Set POSTGRES_PORT in .env to another one, for example ${port() + 10000}.`);
  if (await show(['compose', 'up', '--detach', '--wait', 'postgres']) !== 0) throw new Error('Docker could not start PostgreSQL. The reason is in the lines above; `docker compose logs postgres` may say more.');
  return { url: dockerUrl(), started: true, stop: stopDocker };
}

/** Keeps the data. */
export async function stopDocker() {
  if (await show(['compose', 'stop', 'postgres']) !== 0) throw new Error('Docker could not stop PostgreSQL.');
}

/** Deletes the container and its volume. */
export async function resetDocker() {
  if (await show(['compose', 'down', '--volumes']) !== 0) throw new Error('Docker could not remove the database.');
}
