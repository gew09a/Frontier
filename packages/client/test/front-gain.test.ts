import { afterAll, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const g = globalThis as { frontierWorld?: string }, was = g.frontierWorld; g.frontierWorld = 'frontline'; return was; });
afterAll(() => { (globalThis as { frontierWorld?: string }).frontierWorld = before; });

import type { Gain } from '@frontier/shared/frontline';
import { leadOf, leadTone, playOf, restOf } from '../src/ui/logic/gain.ts';

const g = (o: Partial<Gain>): Gain => ({ strength: 14, was: 12, off: [], hit: 0, stand: 0, mend: 0, mine: 100, then: 100, from: 'shield', to: 'shield', bare: false, ...o });
it('says first how strong it is, against what is there', () => {
  expect(leadOf(g({}))).toBe('Power 120, was 100');
  expect(leadOf(g({ was: null }))).toBe('Power 120, and nothing there yet');
  expect([leadOf(g({ was: 14 })), leadTone(g({ was: 14 })), leadTone(g({ was: 15 })), leadTone(g({}))]).toEqual(['Power 120, as now', 'even', 'down', 'up']);
});
it('then what one would notice, in words, and nothing that nobody would', () => {
  expect(playOf(g({ hit: 0.031, stand: 0.02 }))).toBe('You hit 3% harder and stand 2% longer');
  expect(playOf(g({ hit: 0.04, stand: -0.04 }))).toBe('You hit 4% harder, but fall 4% sooner');
  expect(playOf(g({ stand: 0.004 }))).toBe('You stand a little longer');
  expect(playOf(g({ mend: 0.05, hit: 0.01 }), 'heal')).toBe('You mend 5% more');
  expect(playOf(g({}))).toBe('');
});
it('and what else changes with it', () => {
  expect(restOf(g({ from: 'shield', to: 'greataxe', then: 105.1 }))).toEqual(['Brings Hook and Haul and Fell, for Shield Bash and Shield Slam', 'Your power: 100 now, 105.1 with it']);
  expect(restOf(g({ bare: true }))).toEqual(['Your other hand is empty with it']);
});
