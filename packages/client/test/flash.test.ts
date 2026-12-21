import { describe, expect, it } from 'vitest';
import { flashLook, type FlashLook } from '../src/game/combat/flash.ts';

const look = (size: number, rank: 'normal' | 'elite' | 'champion' | 'boss', o: { self?: boolean; since?: number; calm?: boolean } = {}): FlashLook =>
  ({ ...flashLook(size, rank, o.self ?? false, o.since ?? Infinity, o.calm ?? false, { strength: 0, rim: 0 }) });

describe('hit flash', () => {
  it('fades with rank and moves to the outline', () => {
    expect(look(1, 'normal')).toEqual({ strength: 1, rim: 0 });
    expect(look(1, 'elite').strength).toBeCloseTo(0.6);
    expect(look(1, 'champion').strength).toBeCloseTo(0.3);
    expect(look(1, 'champion').rim).toBeGreaterThan(0.8);
    expect(look(1, 'boss').strength).toBeCloseTo(0.3);
  });
  it('grows with the hit', () => { expect(look(0.4, 'normal').strength).toBeLessThan(look(0.8, 'normal').strength); });
  it('allows about one full flash per 250 ms, however many people are hitting', () => {
    // Ten hits a second for a second.
    let total = 0, last = -Infinity;
    for (let t = 0; t < 1000; t += 100) { const s = look(1, 'normal', { since: t - last }).strength; if (s > 0) { total += s; last = t; } }
    expect(total).toBeLessThan(5);
    expect(look(1, 'normal', { since: 0 }).strength).toBe(0);
    expect(look(1, 'normal', { since: 250 }).strength).toBe(1);
  });
  it('is halved when flashing is reduced', () => { expect(look(1, 'normal', { calm: true }).strength).toBeCloseTo(0.5); });
});
