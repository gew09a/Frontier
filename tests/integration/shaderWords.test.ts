import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Every shader text of ours lies between two of these. */
const TEXT = /\/\*\s*glsl\s*\*\/\s*`((?:\\.|[^`\\])*)`/g;
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.ts') ? [join(dir, e.name)] : []));

describe('shader texts', () => {
  // GLSL keeps every name with two underscores in a row for itself. A program with one is refused by the card, and whatever it draws is simply not there.
  it('have no name with two underscores in a row', () => {
    const bad: string[] = []; let texts = 0;
    for (const f of files(join(import.meta.dirname, '../../packages/client/src'))) for (const m of readFileSync(f, 'utf8').matchAll(TEXT)) { texts++; for (const w of m[1]!.matchAll(/\b\w*__\w*\b/g)) bad.push(`${f.split('/src/')[1]}: ${w[0]}`); }
    expect(texts).toBeGreaterThan(60);
    expect(bad).toEqual([]);
  });
});
