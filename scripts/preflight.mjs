/** What has to be right before anything can start. Every check returns problems as { what, fix }. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
// Not `{ parseEnv }`: an old Node has none, and would stop here instead of being told that it is old.
import util from 'node:util';
import { root } from './run-lib.mjs';

const WANTED = [22, 12];

export function nodeProblem() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major > WANTED[0] || (major === WANTED[0] && minor >= WANTED[1])) return null;
  return { what: `Node ${process.versions.node} is too old. The game needs ${WANTED.join('.')} or newer.`, fix: 'Install the LTS version from https://nodejs.org, open a new terminal, and run: npm install' };
}

const json = (...path) => { try { return JSON.parse(readFileSync(join(root, ...path), 'utf8')); } catch { return null; } };

/** `stale`: it may work anyway. */
export function packageProblem() {
  const installed = (name) => existsSync(join(root, 'node_modules', name));
  if (!['vite', 'tsx', 'pg', 'ws', 'zod', 'three', '@frontier/shared'].every(installed)) return { what: 'The packages the game is built on are not installed yet.', fix: 'npm install' };
  // Copied from another machine, or installed inside WSL. Programs for one system do not run on another.
  if (installed('@esbuild') && !installed(`@esbuild/${process.platform}-${process.arch}`)) {
    return { what: `The folder node_modules was made on another system, not on ${process.platform}-${process.arch}.`, fix: 'Delete the folder node_modules, then run: npm install' };
  }
  const want = json('package-lock.json')?.packages ?? {}, have = json('node_modules', '.package-lock.json')?.packages;
  if (!have) return null;
  const old = Object.entries(want).filter(([path, p]) => path.startsWith('node_modules/') && !p.link && !p.optional && !p.peer && have[path]?.version !== p.version);
  return old.length > 0 ? { stale: true, what: `${old.length} package(s) have changed since the last npm install.`, fix: 'npm install' } : null;
}

/** Reads .env into process.env. Real environment variables win. Returns a problem, or null. */
export function loadEnv() {
  const file = join(root, '.env');
  if (!existsSync(file)) {
    // Windows hides the ending, so this happens to everybody once.
    return existsSync(`${file}.txt`) ? { what: 'There is a file .env.txt, but no .env, so your settings are not read.', fix: 'Rename .env.txt to .env (in Explorer, turn on View > Show > File name extensions).' } : null;
  }
  const bytes = readFileSync(file);
  if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) {
    return { what: 'The file .env is saved as UTF-16, which nothing here can read.', fix: 'Open it in Notepad, choose Save as, and pick UTF-8 as the encoding.' };
  }
  // The decoder removes the mark that some editors put in front of UTF-8.
  for (const [name, value] of Object.entries(util.parseEnv(new TextDecoder().decode(bytes)))) process.env[name] ??= value;
  return null;
}

/** For the scripts that start something: ends with an explanation, or returns with everything in place. */
export function preflight(fail) {
  const stop = (p) => fail(`${p.what} Do this first:\n\n    ${p.fix}`);
  const node = nodeProblem();
  if (node) stop(node);
  const packages = packageProblem();
  if (packages && !packages.stale) stop(packages);
  if (packages) console.warn(`Note: ${packages.what} If something behaves strangely, run: ${packages.fix}`);
  const env = loadEnv();
  if (env) stop(env);
}
