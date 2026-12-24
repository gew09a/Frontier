import { describe, expect, it } from 'vitest';
import { growing } from '../src/realm/builtTown.ts';
import { mulberry32 } from '../src/rng.ts';
import { buildTown, faultsOf, type Placed, type Town, type TownInput, type TownLand, type TownStage } from '../src/town/index.ts';

/** A land nobody has ever seen: hills, one to four roads that come from somewhere, now and then a lake. */
function someLand(seed: number): TownLand {
  const r = mulberry32(seed), waves = Array.from({ length: 5 }, () => ({ a: r() * 6.283, l: 60 + r() * 160, h: r() * 2.4, p: r() * 6.283 })), slope = { x: (r() - 0.5) * 0.07, z: (r() - 0.5) * 0.07 }, lake = r() < 0.35 ? { a: r() * 6.283, d: 45 + r() * 60 } : null;
  const roads = Array.from({ length: Math.floor(r() * 5) }, () => { const a = r() * 6.283, bend = (r() - 0.5) * 0.9; return { half: 2.4 + r(), paved: r() < 0.5, points: Array.from({ length: 52 }, (_, i) => { const d = i * 6, t = a + bend * Math.sin(d / 90); return { x: Math.sin(t) * d, z: Math.cos(t) * d }; }) }; });
  return { height: (x, z) => 20 + slope.x * x + slope.z * z + waves.reduce((s, w) => s + w.h * Math.sin((x * Math.sin(w.a) + z * Math.cos(w.a)) / w.l * 6.283 + w.p), 0), wet: (x, z) => lake !== null && x * Math.sin(lake.a) + z * Math.cos(lake.a) > lake.d, roads };
}
const WANTED: Readonly<Record<number, readonly string[]>> = {
  3: ['campfire', 'notice_board', 'longhouse'], 4: ['well', 'notice_board', 'inn', 'smithy', 'store', 'chapel', 'cottage*6'], 5: ['well', 'statue', 'notice_board', 'market*3', 'guildhall', 'inn', 'store', 'smithy', 'armory', 'chapel', 'storehouse', 'mage_tower', 'stables', 'watch_house', 'cottage*9'],
  6: ['fountain', 'statue', 'notice_board', 'market*5', 'guildhall', 'inn*2', 'store*2', 'smithy*2', 'armory', 'chapel*2', 'storehouse', 'warehouse', 'mage_tower', 'stables', 'watch_house*2'],
};
const town = (seed: number, stage: TownStage, land: TownLand): Town => { const o: TownInput = { id: `test ${seed}`, x: 0, z: 0, yaw: seed, stage, most: stage, style: seed % 3 ? { front: 'low_wall', side: 'hedge' } : { front: 'fence', side: 'fence' }, wanted: WANTED[stage]!, wall: stage >= 5 ? (seed % 2 ? 'palisade' : 'stone_wall') : null }; return buildTown(o, land, { culture: 'vale', region: null }); };

describe('towns out of rules', () => {
  it.each([3, 4, 5, 6] as const)('holds its rules whatever the land is like (stage %i)', (stage) => {
    const bad: string[] = [];
    for (let seed = 1; seed <= (stage === 6 ? 14 : 28); seed++) { const land = someLand(seed * 7 + stage), t = town(seed, stage, land), f = faultsOf(t, land); if (f.length) bad.push(`${seed}: ${f.length} (${t.plots.length} plots): ${f.slice(0, 3).join('; ')}`); }
    expect(bad).toEqual([]);
  }, 240_000);
  it('keeps what is there when it grows: streets, borders, and every house that somebody has built since it is a town', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const land = someLand(seed * 7 + 5), at = (stage: TownStage): Town => buildTown({ id: `growing ${seed}`, x: 0, z: 0, yaw: seed, stage, most: 6, style: { front: 'low_wall', side: 'hedge' }, wanted: growing(6), wall: null }, land, { culture: 'vale', region: null }), [four, five, six] = [at(4), at(5), at(6)];
      const spot = (s: { kind: string; x: number; z: number }): string => `${s.kind} ${s.x.toFixed(1)} ${s.z.toFixed(1)}`, all = (t: Town): Set<string> => new Set(t.structures.map(spot));
      // A city has put a higher house where the old one was: the same plot, the same front, only deeper than some.
      const higher = (s: Placed, t: Town): boolean => s.plot !== undefined && t.structures.some((o) => o.kind === 'high_house' && o.plot === s.plot && Math.hypot(o.x - s.x, o.z - s.z) < 2), lost = (a: Town, b: Town, which: (kind: string) => boolean): string[] => { const has = all(b); return a.structures.filter((s) => which(s.kind) && !has.has(spot(s)) && !higher(s, b)).map(spot); };
      for (const [a, b] of [[four, five], [five, six]] as const) for (const s of a.streets) expect(b.streets.some((o) => o.id === s.id), `street ${s.id} of ${seed}`).toBe(true);
      expect(lost(four, five, (k) => ['inn', 'smithy', 'chapel', 'store', 'tithe_barn'].includes(k)), `${seed}, 4 to 5`).toEqual([]);
      expect(lost(five, six, (k) => ['gable_house', 'townhouse', 'cottage', 'inn', 'smithy', 'chapel', 'guildhall'].includes(k)).length, `${seed}, 5 to 6`).toBeLessThan(3);
      expect(six.structures.filter((s) => s.kind === 'high_house').length, `${seed}: a city is higher than a town`).toBeGreaterThan(20);
      expect(four.structures.length).toBeLessThan(five.structures.length); expect(five.structures.length).toBeLessThan(six.structures.length);
    }
  }, 240_000);
  it('comes out the same whoever asks', () => { const land = someLand(5); expect(JSON.stringify(town(5, 5, land).structures)).toBe(JSON.stringify(town(5, 5, someLand(5)).structures)); }, 60_000);
});
