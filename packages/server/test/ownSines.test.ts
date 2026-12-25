import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('../../shared/src/', import.meta.url));
const files = (path: string): string[] => (statSync(SRC + path).isDirectory() ? readdirSync(SRC + path).flatMap((f) => files(`${path}/${f}`)) : [path]);

describe('sines of our own', () => {
  /** What both sides work out for themselves must not ask the language for a sine: no two of them promise the same last digit, and a tree or a house stands where it stands by such digits. */
  it('are the only ones where it is decided what stands where', () => {
    const bad = ['town', 'realm', 'continent', 'finds', 'sense', 'war', 'settlements', 'vale'].flatMap(files).filter((f) => f.endsWith('.ts') && !/* asked once by the server alone, and has to answer as it always has */ f.startsWith('settlements/before/')).flatMap((f) => readFileSync(SRC + f, 'utf8').split('\n').flatMap((l, i) => (/Math\.(sin|cos|tan|asin|acos|atan2?|exp|log|pow|hypot|cbrt|sinh|cosh|tanh)\b/.test(l) ? [`${f}:${i + 1}`] : [])));
    expect(bad, 'take them from shared/src/exact.ts').toEqual([]);
  });
});
