/**
 * The client as players get it: bundled and minified, not the dev server's few hundred separate
 * modules. Pages open in a fraction of the time on a slow machine, and what is tested is what ships.
 *
 *   node tests/e2e/serve.mjs build            bundle once per test run
 *   node tests/e2e/serve.mjs                  serve that bundle on CLIENT_PORT, game server on PORT
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';

const root = fileURLToPath(new URL('../../packages/client', import.meta.url));
const outDir = process.env.E2E_DIST;
if (!outDir) throw new Error('E2E_DIST says where the bundle goes');

if (process.argv.includes('build')) {
  // Not "production": the switches only tests use (the slow line) stay in.
  const eyesShut = { name: 'eyes-shut', transformIndexHtml: () => [{ tag: 'script', children: readFileSync(new URL('eyesShut.js', import.meta.url), 'utf8'), injectTo: 'head-prepend' }] };
  await build({ root, mode: 'e2e', logLevel: 'warn', plugins: process.env.E2E_DRAW === '1' ? [] : [eyesShut], build: { outDir, emptyOutDir: true, ...(process.env.E2E_PLAIN === '1' ? { minify: false } : {}) } });
}
if (!process.argv.includes('build') || process.argv.includes('serve')) {
  const server = await preview({ root, mode: 'e2e', logLevel: process.env.E2E_VERBOSE ? 'info' : 'silent', build: { outDir } });
  server.httpServer.on('error', (err) => { console.error(err); process.exit(1); });
  console.log(`client on ${server.resolvedUrls?.local[0]}`);
}
