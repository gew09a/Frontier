#!/usr/bin/env node
/**
 * The middle of `npm run build`: beside every script and page of the built client the same once more, packed. Whoever has a
 * slow line waits for a third of it (packages/server/src/http/static.ts hands it out). Pictures and the land are packed already.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { root } from './run-lib.mjs';

const dist = join(root, 'packages', 'client', 'dist'), WORTH = 1000;
const br = promisify(brotliCompress), gz = promisify(gzip), sum = { plain: 0, br: 0 };
const files = (await readdir(dist, { recursive: true })).filter((f) => /\.(js|css|html|json|svg)$/.test(f));
// All at once: Node spreads them over its threads.
await Promise.all(files.map(async (f) => {
  const path = join(dist, f), text = await readFile(path);
  if (text.length < WORTH) return;
  const [small, older] = await Promise.all([br(text, { params: { [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT, [constants.BROTLI_PARAM_QUALITY]: 10, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: text.length } }), gz(text, { level: 9 })]);
  await Promise.all([writeFile(`${path}.br`, small), writeFile(`${path}.gz`, older)]);
  sum.plain += text.length; sum.br += small.length;
}));
console.log(`[build] the client's scripts: ${(sum.plain / 1e6).toFixed(1)} MB, packed ${(sum.br / 1e6).toFixed(1)} MB`);
