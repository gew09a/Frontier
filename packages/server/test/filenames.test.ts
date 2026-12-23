import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';

// Windows and macOS keep one file where Linux keeps two.
it('no two files differ only in capitals', () => {
  const files = execFileSync('git', ['ls-files'], { cwd: new URL('../../..', import.meta.url), encoding: 'utf8' }).split('\n').filter(Boolean), seen = new Map<string, string>(), twice: string[] = [];
  for (const f of files) { const k = f.toLowerCase(), was = seen.get(k); if (was) twice.push(`${was} and ${f}`); else seen.set(k, f); }
  expect(twice).toEqual([]);
});
