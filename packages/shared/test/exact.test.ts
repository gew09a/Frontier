import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { asin, atan, atan2, cos, exp, hypot, log, pow, sin, sq, tan } from '../src/exact.ts';
import { mulberry32 } from '../src/rng.ts';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const files = (path: string): string[] => (statSync(SRC + path).isDirectory() ? readdirSync(SRC + path).flatMap((f) => files(`${path}/${f}`)) : [path]);

describe('sines of our own', () => {
  it('are sines: as good as the ones of the language, to the last digits', () => {
    const r = mulberry32(7), near = (a: number, b: number, what: string): void => { expect(Math.abs(a - b) <= 6e-15 * Math.max(1e-3, Math.abs(b)), `${what}: ${a}, not ${b}`).toBe(true); };
    for (let i = 0; i < 20000; i++) {
      const a = (r() - 0.5) * 10 ** (r() * 7 - 3), b = (r() - 0.5) * 2000, c = r() * 40 + 1e-6;
      near(sin(a), Math.sin(a), `sin ${a}`); near(cos(a), Math.cos(a), `cos ${a}`); near(atan(a), Math.atan(a), `atan ${a}`); near(atan2(a, b), Math.atan2(a, b), `atan2 ${a} ${b}`); const u = r() * 2 - 1; near(asin(u), Math.asin(u), `asin ${u}`);
      near(hypot(a, b), Math.hypot(a, b), `hypot ${a} ${b}`); near(hypot(a, b, c), Math.hypot(a, b, c), `hypot ${a} ${b} ${c}`); near(exp(-c), Math.exp(-c), `exp ${-c}`); near(log(c), Math.log(c), `log ${c}`); near(pow(c, 1.7), c ** 1.7, `pow ${c}`); expect(sq(a)).toBe(a * a);
      if (Math.abs(Math.cos(a)) > 0.05) near(tan(a), Math.tan(a), `tan ${a}`);
    }
  });
  it('know the corners', () => {
    expect([sin(0), cos(0), atan2(0, 1), atan2(1, 0), atan2(0, -1), asin(1), exp(0), log(1), pow(2, 10), hypot(3, 4), hypot(0, 0)]).toEqual([0, 1, 0, Math.PI / 2, Math.PI, Math.PI / 2, 1, 0, 1024, 5, 0]);
  });
  /** What both sides work out for themselves must not ask the language for a sine: no two of them promise the same last digit, and a tree or a house stands where it stands by such digits. */
  it('are the only ones where it is decided what stands where', () => {
    const bad = ['town', 'realm', 'continent', 'finds', 'sense', 'war'].flatMap(files).filter((f) => f.endsWith('.ts')).flatMap((f) => readFileSync(SRC + f, 'utf8').split('\n').flatMap((l, i) => (/Math\.(sin|cos|tan|asin|acos|atan2?|exp|log|pow|hypot|cbrt|sinh|cosh|tanh)\b/.test(l) ? [`${f}:${i + 1}`] : [])));
    expect(bad, 'take them from shared/src/exact.ts').toEqual([]);
  });
});
