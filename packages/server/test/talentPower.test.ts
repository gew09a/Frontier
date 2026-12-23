import { TREES, type ClassId, type TreeDef } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { alone, mending, output, prepare, survival } from '../../../tests/bots/talentLab.ts';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';

/**
 * What talents are worth, held in place. The same careful player plays every build (see
 * tests/bots/talentLab.ts). Bands are wide enough for dice and for tuning, not for accidents.
 * Contract, docs/BIG_WORLD.md: a finished tree is worth +35 to 45 % at level 50, growing evenly
 * from level 5, and enemies above level 10 answer, so a fight of equals does not get shorter.
 */
const DAMAGE = (['warrior', 'mage', 'ranger'] as ClassId[]).flatMap((c) => TREES[c].filter((t) => t.role === 'damage'));
const close = (t: TreeDef): boolean => t.id === 'briarfoot';
const bare = new Map<string, number>();
const without = (c: ClassId, level: number): number => { const k = `${c}${level}`; let v = bare.get(k); if (v === undefined) bare.set(k, v = output(c, level, null, { runs: 4 })); return v; };
const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

describe('the power of a finished tree', () => {
  it('is worth between a third and a half more damage at 50, and all of them end up close together', () => {
    const at50 = DAMAGE.map((t) => ({ t, dps: output(t.classId, 50, t, { runs: 4, close: close(t) }) })), avg = mean(at50.map((x) => x.dps));
    console.log(at50.map((x) => `${x.t.name} ${x.dps.toFixed(0)} (+${((x.dps / without(x.t.classId, 50) - 1) * 100).toFixed(0)}%)`).join(', '));
    for (const { t, dps } of at50) {
      const gain = dps / without(t.classId, 50) - 1;
      expect(gain, `${t.name} gains`).toBeGreaterThan(0.3);
      expect(gain, `${t.name} gains`).toBeLessThan(0.6);
      expect(Math.abs(dps / avg - 1), `${t.name} beside the others`).toBeLessThan(0.12);
    }
  });

  it('grows with the points: little at 10, a good part at 30, never backwards', () => {
    for (const t of DAMAGE) {
      const gain = (level: number): number => output(t.classId, level, t, { runs: 3, close: close(t) }) / without(t.classId, level) - 1, [ten, thirty] = [gain(10), gain(30)];
      expect(ten, `${t.name} at 10`).toBeGreaterThan(-0.1);
      expect(ten, `${t.name} at 10`).toBeLessThan(0.2);
      expect(thirty, `${t.name} at 30`).toBeGreaterThan(0.08);
      expect(thirty, `${t.name} at 30`).toBeLessThan(0.45);
    }
  });

  it('makes a guard last a third to a half longer, and hit no softer', () => {
    const tree = TREES.warrior[0]!, longer = survival(50, null) / survival(50, tree) - 1;
    console.log(`Bulwark lasts +${(longer * 100).toFixed(0)}%`);
    expect(longer).toBeGreaterThan(0.25);
    expect(longer).toBeLessThan(0.65);
    expect(output('warrior', 50, tree, { runs: 3 }) / without('warrior', 50)).toBeGreaterThan(0.95);
  });

  it('lets a healer keep up: a sixth of a warrior a second at 5, not more than a third at 50', () => {
    const share = (level: number): number => { const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0, level }]), 3), s = a.join('warrior', 0, 14); prepare(a, s, level, null); return mending(level, 60) / s.p.stats.maxHp; };
    const [early, late] = [share(5), share(50)];
    console.log(`a healer mends ${(early * 100).toFixed(0)}% of a warrior a second at 5, ${(late * 100).toFixed(0)}% at 50`);
    expect(early).toBeGreaterThan(0.1);
    expect(late).toBeGreaterThan(early);
    expect(late).toBeLessThan(0.4);
    // Whoever mends for a living does not also hit like the others.
    expect(output('mage', 50, TREES.mage[2]!, { runs: 3 }) / without('mage', 50)).toBeLessThan(1.32);
  });
});

describe('enemies answer above level 10', () => {
  it('a fight of equals takes as long at 45 as at 5, and costs about as much', () => {
    const at = (level: number): { seconds: number; left: number } => { const all = DAMAGE.map((t) => alone(t.classId, level, t, 'skirmisher', 3)); for (const [i, d] of all.entries()) expect(d.wins, `${DAMAGE[i]!.name} at ${level}`).toBe(1); return { seconds: mean(all.map((d) => d.seconds)), left: mean(all.map((d) => d.left)) }; };
    const early = at(5), late = at(45), middle = at(25);
    console.log([early, middle, late].map((d) => `${d.seconds.toFixed(1)} s, ${Math.round(d.left * 100)}% left`).join(' | '));
    for (const later of [middle, late]) {
      expect(later.seconds / early.seconds).toBeGreaterThan(0.75);
      expect(later.seconds / early.seconds).toBeLessThan(1.35);
      expect(Math.abs(later.left - early.left)).toBeLessThan(0.15);
    }
  });
});
