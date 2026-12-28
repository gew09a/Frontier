import { describe, expect, it } from 'vitest';
import { REGIONS } from '../src/continent/regions.ts';
import { PEOPLE, TALES, closedDungeon, isLastWord, regionOf, type PersonId, type RegionId, type TaleDef } from '../src/index.ts';

const all = Object.values(TALES).filter((t) => !t.repeat && !closedDungeon(t));
const errand = (t: TaleDef): boolean => t.goals.every(isLastWord);
/** Everybody a quest makes one go and see. */
const seen = (t: TaleDef): string[] => [...(typeof t.ender === 'string' ? [t.ender] : Object.values(t.ender)), ...t.goals.flatMap((g) => (g.t === 'talk' && g.who ? [g.who] : []))];
const lands = Object.keys(REGIONS) as RegionId[];

describe('one place leads to the next', () => {
  // Hollowdown is where the coach out of Briarvale stops.
  it.each(lands.filter((r) => r !== 'hollowdown'))('somebody in another country sends one to %s, in time for its first quests', (r) => {
    const [low, high] = REGIONS[r].levels, ways = all.filter((t) => errand(t) && !t.after.length && regionOf(t.giver) !== null && regionOf(t.giver) !== r && seen(t).some((w) => regionOf(w) === r));
    expect(ways.length).toBeGreaterThan(0);
    for (const t of ways) {
      expect(t.minLevel, t.id).toBeGreaterThanOrEqual(low - 2); expect(t.minLevel, t.id).toBeLessThan(high);
      // Whoever arrives finds somebody with something to do.
      expect(all.some((q) => regionOf(q.giver) === r && !q.after.length && !errand(q) && q.minLevel <= t.level && q.level + 2 > t.minLevel), t.id).toBe(true);
    }
  });

  it('in the first six countries nobody with a quest sits in a village no one speaks of', () => {
    const lonely: string[] = [];
    for (const r of ['hollowdown', 'sallowfen', 'elderwood', 'skerrow', 'dawnreach', 'highmarch'] as const) {
      const givers = all.filter((t) => regionOf(t.giver) === r).map((t) => PEOPLE[t.giver].area);
      for (const place of new Set(givers)) if (!all.some((t) => PEOPLE[t.giver].area !== place && (seen(t).some((w) => PEOPLE[w as PersonId].area === place) || t.goals.some((g) => 'area' in g && g.area === place)))) lonely.push(place);
    }
    expect(lonely).toEqual([]);
  });
});

describe('the box nobody has signed for', () => {
  const box = all.filter((t) => t.id.split(':')[2]?.startsWith('hatbox')), carried = [...new Set(box.map((t) => t.region!))];
  it.each(carried)('%s: anybody can take it up there, it goes from hub to hub, and over the border', (r) => {
    const mine = box.filter((t) => t.region === r), first = mine.filter((t) => !t.after.some((a) => box.some((b) => b.id === a)));
    expect(first.map((t) => t.id)).toEqual([`tale:${r}:hatbox`]);
    // What comes before it brings one to whoever has the box: the country's first quest, or the page that ends there. Nobody is to be led past an open door.
    for (const a of first[0]!.after) expect([TALES[a]!.giver, TALES[a]!.ender], a).toContain(first[0]!.giver);
    // One after the other, and nobody has to have carried it in another country. Only the very last one also wants one to have met its Keeper.
    for (const t of mine) { expect(t.after.length, t.id).toBeLessThan(t.id === 'tale:riven:hatbox_relief' ? 3 : 2); for (const a of t.after) expect(TALES[a]!.region, t.id).toBe(r); }
    expect(new Set(mine.flatMap((t) => [PEOPLE[t.giver].area, ...seen(t).map((w) => PEOPLE[w as PersonId].area)]).filter((a) => regionOf(a) === r)).size).toBeGreaterThan(2);
    // The hard one of each country is worth a detour.
    const hard = mine.filter((t) => t.hard); expect(hard.length).toBeGreaterThan(0);
    for (const t of hard) expect([t.rewards.choice ?? []].flat().some((p) => p.rarity === 'rare' || p.rarity === 'epic'), t.id).toBe(true);
    const on = mine.find((t) => seen(t).some((w) => regionOf(w) !== r));
    if (on) expect(all.some((t) => t.id === `tale:${regionOf(seen(on)[0]!)}:hatbox`) || r === carried.at(-1), on.id).toBe(true); else expect(r).toBe('riven');
  });
});
