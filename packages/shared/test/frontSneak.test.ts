import { describe, expect, it } from 'vitest';
import { DEEP, coverStep, forgets, gathered, listed, lostOn, newTrip, seenStep, sightOf, surer, tripGoesOn, type Hiding, type Looking, type Trip } from '../src/frontline/index.ts';

/** "Behind the lines", the second half: who sees how far, and what one loses (src/frontline/deep/sneak.ts, trip.ts). No server, no land. */
const OPEN: Hiding = { cover: 0, dark: 0, moves: true }, AT: Looking = { off: 0, alert: false, asleep: false }, REACH = 18;
describe('how far somebody sees one who crouches', () => {
  it('less than one who walks, and less again for everything that hides him', () => {
    const open = sightOf(REACH, OPEN, AT); expect(open).toBeLessThan(REACH); expect(open).toBeGreaterThan(REACH * 0.5);
    for (const h of [{ ...OPEN, cover: 1 }, { ...OPEN, dark: 1 }, { ...OPEN, moves: false }]) expect(sightOf(REACH, h, AT)).toBeLessThan(open);
    for (let c = 0; c < 1; c += 0.1) expect(sightOf(REACH, { ...OPEN, cover: c + 0.1 }, AT)).toBeLessThan(sightOf(REACH, { ...OPEN, cover: c }, AT));
  });
  it('from behind late, and as far to the left as to the right', () => {
    const at = (off: number): number => sightOf(REACH, OPEN, { ...AT, off }); expect(at(Math.PI)).toBeLessThan(at(0) * 0.5); expect(at(0.9)).toBeCloseTo(at(0)); let was = Infinity; for (let o = 0; o <= 3.1; o += 0.1) { expect(at(o)).toBeLessThanOrEqual(was + 1e-9); was = at(o); }
  });
  it('whoever has heard a fight sees further, and nobody is behind him; whoever sleeps sees next to nothing, until it gets loud', () => {
    expect(sightOf(REACH, OPEN, { ...AT, alert: true })).toBeGreaterThan(sightOf(REACH, OPEN, AT)); expect(sightOf(REACH, OPEN, { off: Math.PI, alert: true, asleep: false })).toBe(sightOf(REACH, OPEN, { ...AT, alert: true }));
    const asleep = { ...AT, asleep: true }; expect(sightOf(REACH, OPEN, asleep)).toBeLessThan(5); expect(sightOf(REACH, OPEN, { ...asleep, alert: true })).toBeGreaterThan(10);
  });
  it('never further than one who walks upright, and nobody is overlooked at arm\'s length', () => {
    for (const reach of [4.5, 10, 19, 40]) for (const cover of [0, 0.5, 1]) for (const dark of [0, 1]) for (const off of [0, 1.5, 3.1]) for (const alert of [false, true]) { const s = sightOf(reach, { cover, dark, moves: false }, { off, alert, asleep: false }); expect(s).toBeLessThanOrEqual(reach); expect(s).toBeGreaterThanOrEqual(DEEP.sneak.least); }
  });
});
describe('until he is sure', () => {
  const until = (far: number): number => { let seen = 0, t = 0; while (seen < 1 && t < 60_000) { seen += surer(far, 10, 150); t += 150; } return t; };
  it('takes the longer the further off one is, and out of sight for ever', () => { expect(until(1)).toBeLessThan(600); expect(until(9.9)).toBeGreaterThan(1200); expect(until(5)).toBeLessThan(until(9)); expect(until(10)).toBe(60_000); });
  it('is forgotten again when one is out of his sight', () => { let s = 0.9, t = 0; while (s > 0) { s = forgets(s, 200); t += 200; } expect(t).toBeGreaterThan(2000); expect(t).toBeLessThan(5000); });
  it('comes to the page in steps', () => { expect([0, 0.01, 0.1, 0.55, 1].map(seenStep)).toEqual([0, 1, 1, 6, 10]); expect([0, 0.3, 0.9].map(coverStep)).toEqual([0, 1, 2]); });
});
describe('what one loses out there', () => {
  const dig = (t: Trip, bag: Record<string, number>, id: string, n: number): Trip => { const had = bag[id] ?? 0; bag[id] = had + n; return gathered(t, id, n, had); }, sum = (l: Record<string, number>): number => Object.values(l).reduce((a, b) => a + b, 0);
  it('a third of what has been gathered on this trip, and never more', () => {
    for (let n = 0; n <= 40; n++) { const bag = { iron: 50 }; let t = newTrip(0); for (let i = 0; i < n; i++) t = dig(t, bag, 'iron', 1); expect(lostOn(t, bag).iron ?? 0).toBe(Math.floor(n / 3)); }
    const bag: Record<string, number> = {}; let t = newTrip(0); t = dig(t, bag, 'iron', 5); t = dig(t, bag, 'oak', 4); t = dig(t, bag, 'flax', 3); t = dig(t, bag, 'hide', 1); const l = lostOn(t, bag); expect(sum(l)).toBe(Math.floor(13 / 3)); for (const [id, n] of Object.entries(l)) expect(n).toBeLessThanOrEqual(Math.ceil(bag[id]! / 3));
  });
  it('never anything that was in the bag before', () => {
    const bag: Record<string, number> = { iron: 20, oak: 9 }; expect(lostOn(newTrip(0), bag)).toEqual({}); let t = dig(newTrip(0), bag, 'iron', 6); expect(lostOn(t, bag)).toEqual({ iron: 2 });
    // What he uses up on the way comes off what he has gathered first.
    bag.iron! -= 4; expect(lostOn(t, bag)).toEqual({}); t = dig(t, bag, 'iron', 4); expect(lostOn(t, bag)).toEqual({ iron: 2 });
    bag.iron = 3; expect(lostOn(t, bag)).toEqual({}); t = dig(t, bag, 'iron', 3); expect(lostOn(t, bag)).toEqual({ iron: 1 });
  });
  it('nothing a quest still asks for', () => { const bag: Record<string, number> = {}; let t = dig(newTrip(0), bag, 'iron', 9); t = dig(t, bag, 'oak', 9); expect(lostOn(t, bag, (id) => id === 'iron')).toEqual({ oak: 3 }); });
  it('a trip is over on ground of ours, or a while on the near side of their line', () => {
    let t: Trip | null = newTrip(0); expect(tripGoesOn(t, 1000, true, false)).toBe(t); t = tripGoesOn(t, 1000, false, false)!; expect(t.outAt).toBe(1000); expect(tripGoesOn(t, 1000 + DEEP.loss.overMs - 1, false, false)).toBe(t); expect(tripGoesOn(t, 1000 + DEEP.loss.overMs, false, false)).toBeNull();
    expect(tripGoesOn(t, 5000, true, false)).toMatchObject({ outAt: null, since: 0 }); expect(tripGoesOn(t, 2000, false, true)).toBeNull();
  });
  it('is said in plain words', () => { const n = (id: string): string => ({ iron: 'Iron', oak: 'Oak', flax: 'Flax' })[id]!; expect(listed({ iron: 3, oak: 2, flax: 1 }, n)).toBe('3 Iron, 2 Oak and 1 Flax'); expect(listed({ iron: 1 }, n)).toBe('1 Iron'); expect(listed({}, n)).toBe(''); });
});
