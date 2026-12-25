import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Server and browser work out towns, hills and woods each for itself, and must come to the same to the last digit. No language promises that of
 * `Math.sin`, so whatever decides where something stands has functions of its own (shared/src/exact.ts). Here the others are bent: two fifths
 * of all sines, powers and distances come out one digit off, and nothing may notice. Whoever has used `Math.sin` where a town is laid out is told so.
 */
const root = fileURLToPath(new URL('../..', import.meta.url));
const prints = (...args: string[]): string[] => execFileSync(process.execPath, ['--import', 'tsx', 'scripts/realm/print.ts', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 24 }).trim().split('\n');

describe('what both sides work out', () => {
  it('is the same with other sines: all towns, the lie of the land, what grows there, and all plans', () => {
    const one = prints('--plans'), two = prints('--plans', '--nudge', '0.4');
    expect(one.filter((l) => l.startsWith('plan ')).length).toBe(16); expect(one.filter((l) => l.includes(':')).length).toBeGreaterThan(50); expect(one.length).toBeGreaterThan(140);
    expect(two.filter((l) => !one.includes(l)), 'use shared/src/exact.ts there').toEqual([]); expect(two.length).toBe(one.length);
  }, 1_200_000);
});
