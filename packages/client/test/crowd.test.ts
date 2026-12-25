import { describe, expect, it } from 'vitest';
import type { GameContext } from '../src/contracts.ts';
import { createMatter } from '../src/render/vfx/matter.ts';
import { createThinning, plateFade } from '../src/ui/logic/plates.ts';

interface Somebody { id: number; x: number; z: number; state: string; cast: null; hostile: boolean; target: number | null }
/** Me at the origin, my target 7, my friend 8, and so many strangers further and further away who all fight. */
function battle(strangers: number) {
  const one = (id: number, x: number, o: Partial<Somebody> = {}): Somebody => ({ id, x, z: 0, state: 'combat', cast: null, hostile: false, target: null, ...o });
  const all = [one(1, 0), one(7, 5, { hostile: true, target: 1 }), one(8, 4), one(9, 30, { hostile: true, target: 1 }), ...Array.from({ length: strangers }, (_, i) => one(100 + i, 3 + i))];
  const state = { entities: new Map(all.map((e) => [e.id, e])), me: all[0], targetId: 7, party: { members: [{ id: 1 }, { id: 8 }] } };
  const m = createMatter({ state } as unknown as Pick<GameContext, 'state'>);
  m.update();
  return m;
}

describe('whose effects matter', () => {
  it('is everybody\'s while a handful fight', () => {
    const m = battle(6);
    for (const id of [1, 7, 8, 9, 100, 105]) expect(m.of(id)).toBe(1);
    expect(m.between(105, 104)).toBe(1);
  });
  it('is mine, my target\'s, my friends\' and those of whoever is after me in a battle, and strangers\' the less the further off they are', () => {
    const m = battle(60);
    for (const id of [1, 7, 8, 9]) expect(m.of(id), String(id)).toBe(1);
    expect(m.between(1, 7)).toBe(1); expect(m.between(150, 1)).toBe(1); expect(m.between(8, 7)).toBe(1);
    const row = [100, 115, 130, 145].map((id) => m.of(id));
    for (let i = 1; i < row.length; i++) expect(row[i]!).toBeLessThanOrEqual(row[i - 1]!);
    expect(row[0]!).toBeLessThan(0.45); expect(row[0]!).toBeGreaterThan(0.2); expect(row[3]!).toBeLessThan(0.15); expect(row[3]!).toBeGreaterThan(0);
    // Sixty people beat on what I am beating on: my own blows stand out.
    expect(m.between(130, 7)).toBeLessThan(0.6); expect(m.between(130, 7)).toBeGreaterThan(m.between(130, 131));
  });
  it('changes little by little as more join in', () => {
    let was = 1;
    for (let n = 0; n <= 80; n++) { const now = battle(n).of(110) || 1; if (n > 10) { expect(Math.abs(now - was)).toBeLessThan(0.16); was = now; } }
  });
});

describe('names in a throng', () => {
  it('stay with the nearest, and fade away at the edge of the crowd instead of blinking', () => {
    const t = createThinning(14, 42), shown = (): number => { let n = 0; for (let i = 0; i < 60; i++) if (plateFade(2 + i * 0.6, 22 * t.share, 42 * t.share) > 0.02) n++; return n; };
    expect(shown()).toBe(60); expect(t.crowded).toBe(false);
    let was = 1, most = 0;
    for (let f = 0; f < 120; f++) { t.begin(); for (let i = 0; i < 60; i++) t.count(2 + i * 0.6); t.end(1 / 60); most = Math.max(most, Math.abs(t.share - was)); was = t.share; }
    expect(shown()).toBeLessThanOrEqual(14); expect(shown()).toBeGreaterThan(9); expect(t.crowded).toBe(true); expect(most).toBeLessThan(0.045);
    // They go home, and everybody has a name again.
    for (let f = 0; f < 120; f++) { t.begin(); for (let i = 0; i < 10; i++) t.count(2 + i); t.end(1 / 60); }
    expect(t.share).toBe(1);
  });
});
