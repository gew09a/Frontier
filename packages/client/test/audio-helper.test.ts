// @ts-expect-error node types are not part of the client build
import { existsSync, readFileSync } from 'node:fs';
// @ts-expect-error node types are not part of the client build
import { dirname, resolve } from 'node:path';
// @ts-expect-error node types are not part of the client build
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const HELPER = fileURLToPath(new URL('../src/audio/render.worker.ts', import.meta.url));

/** Every file it takes along, and what it asks of other packages; what is only a type is gone once it is built. */
function baggage(from: string, files = new Set<string>(), others = new Set<string>()): { files: Set<string>; others: Set<string> } {
  if (files.has(from)) return { files, others };
  files.add(from);
  for (const [, what, path] of readFileSync(from, 'utf8').matchAll(/^(?:import|export)\s+(?:([^;]*?)\s+from\s+)?'([^']+)'/gm)) {
    if (/^type\b/.test(what ?? '')) continue;
    if (!path!.startsWith('.')) { others.add(path!); continue; }
    const at = resolve(dirname(from), path!); expect(existsSync(at), `${path} in ${from}`).toBe(true);
    baggage(at, files, others);
  }
  return { files, others };
}

/** Everybody fetches it with the first picture, on the slowest line there is. One wrong line made 4.3 MB out of 0.1. */
it('the helper that makes the sounds takes the recipes along and not the world', () => {
  const { files, others } = baggage(HELPER);
  expect(files.size).toBeGreaterThan(5);
  expect([...others].filter((o) => o === '@frontier/shared')).toEqual([]);
  expect([...files].filter((f) => f.includes('/render/'))).toEqual([]);
});
