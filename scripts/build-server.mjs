#!/usr/bin/env node
/**
 * The second half of `npm run build`: the server as plain JavaScript, in packages/server/dist. `npm start` runs that
 * instead of the sources: it starts sooner, and needs no compiler beside it in memory.
 */
import { rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { bundleServer } from './bundle.mjs';
import { root } from './run-lib.mjs';

const out = join(root, 'packages', 'server', 'dist');
rmSync(out, { recursive: true, force: true });
await bundleServer({ out, app: '../../../' });
console.log(`[build] the server: ${(statSync(join(out, 'server.mjs')).size / 1e6).toFixed(1)} MB in packages/server/dist`);
