import { randomUUID } from 'node:crypto';
import { GEAR_SLOTS, NO_TALENTS, TREES, defaultBar, fillTree, fullSet, goodEntry, moved, mulberry32, playerStats, startingKnown, talentPoints, type Talents } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { boot, createDatabase, createHero, play, sleep, sql, until, type Hero, type TestServer } from './support.ts';

let db: string;
beforeAll(async () => { db = await createDatabase('talents'); });

const entity = (s: TestServer, h: Hero): PlayerEntity => {
  const p = [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((e) => e.characterId === h.character.id);
  if (!p) throw new Error('not in the world');
  return p;
};
const row = async (h: Hero): Promise<any> => (await sql(db, 'select level, talents, action_bar from characters where id = $1', [h.character.id]))[0];
const put = (h: Hero, level: number, talents: unknown, bar: unknown): Promise<unknown> => sql(db, 'update characters set level = $2, talents = $3, action_bar = $4 where id = $1', [h.character.id, level, JSON.stringify(talents), bar === null ? null : JSON.stringify(bar)]);

describe('talents and the action bar, saved', () => {
  it('come back as they were: the build, what it teaches, and every place of the bar', async () => {
    const s = await boot(db, { lingerMs: 0 }), hero = await createHero(s.api, 'mage');
    let b = await play(s.url, hero), p = entity(s, hero);
    b.send({ t: 'dev', cmd: { k: 'level', level: 30 } });
    await b.waitFor('level 30', () => p.level === 30);
    const want = fillTree(TREES.mage[2]!, talentPoints(30));
    b.send({ t: 'talents', talents: want });
    await b.waitFor('the talents', () => p.build.known.arcane_mend !== undefined);
    const bar = moved(moved(p.self.bar, 'arcane_mend', null, 0), goodEntry('bread'), null, 23);
    b.send({ t: 'bar', bar: [...bar] });
    await b.waitFor('the bar', () => p.self.bar[23] === goodEntry('bread'));
    const before = { talents: p.talents, known: p.build.known, bar: p.self.bar, stats: p.stats };
    await b.close();
    await until('the last save', async () => (await row(hero)).level === 30);
    expect(await row(hero)).toEqual({ level: 30, talents: want, action_bar: bar });

    b = await play(s.url, hero);
    p = entity(s, hero);
    expect({ talents: p.talents, known: p.build.known, bar: p.self.bar, stats: p.stats }).toEqual(before);
    expect(b.messages.find((m) => m.t === 'welcome')).toMatchObject({ self: { talents: want, bar } });
    await b.close();
  });

  it('a full character of 50: every place worn, every point spent, and both count after the next login', async () => {
    const s = await boot(db, { lingerMs: 0 }), hero = await createHero(s.api, 'warrior');
    let b = await play(s.url, hero), p = entity(s, hero);
    b.send({ t: 'dev', cmd: { k: 'level', level: 50 } });
    await b.waitFor('level 50', () => p.level === 50);
    const set = fullSet('warrior', 50, 'rare', mulberry32(7), () => randomUUID(), { role: 'tank' }), pieces = GEAR_SLOTS.flatMap((g) => (set[g] ? [set[g]] : []));
    p.inv = { ...p.inv, bag: pieces };
    // One after the other, as a hand does it: sixteen at once would be taken for a machine.
    for (const i of pieces) { b.send({ t: 'equip', uid: i.uid }); await b.waitFor(`${i.name} on`, () => Object.values(p.inv.gear).some((g) => g?.uid === i.uid)); await sleep(150); }
    expect(Object.values(p.inv.gear).filter(Boolean)).toHaveLength(pieces.length);
    const talents = fillTree(TREES.warrior[0]!, talentPoints(50));
    b.send({ t: 'talents', talents });
    await b.waitFor('the talents', () => p.build.known.last_stone !== undefined);
    const worn = Object.values(p.inv.gear), want = playerStats('warrior', 50, { gear: worn, talents });
    expect(p.stats).toEqual(want);
    expect(want.maxHp).toBeGreaterThan(playerStats('warrior', 50, { gear: worn }).maxHp);
    expect(want.maxHp).toBeGreaterThan(playerStats('warrior', 50, { talents }).maxHp);
    await b.close();
    await until('the last save', async () => (await row(hero)).level === 50);

    b = await play(s.url, hero);
    p = entity(s, hero);
    expect(p.stats).toEqual(want);
    expect(Object.values(p.inv.gear).map((i) => i?.uid)).toEqual(worn.map((i) => i?.uid));
    expect(b.messages.find((m) => m.t === 'welcome')).toMatchObject({ self: { talents }, you: { mhp: Math.round(want.maxHp) } });
    await b.close();
  });

  it('an old character has the usual layout, no talents and all its points', async () => {
    const s = await boot(db, { lingerMs: 0 }), hero = await createHero(s.api, 'warrior');
    // As migration 008 leaves everybody.
    await put(hero, 9, {}, null);
    await sql(db, 'update characters set skills = $2 where id = $1', [hero.character.id, JSON.stringify(startingKnown('warrior'))]);
    const b = await play(s.url, hero), p = entity(s, hero);
    expect(p.talents).toEqual(NO_TALENTS);
    expect(p.self.bar).toEqual(defaultBar(startingKnown('warrior')));
    // Looking at it is not arranging it: whoever never touched the bar gets whatever is usual later on.
    await b.close();
    await until('the last save', () => ![...s.world.zones.values()].some((z) => z.players.size > 0));
    expect((await row(hero)).action_bar).toBeNull();
  });

  it('whatever does not add up is forgotten, its points are free again, and nobody is kept out', async () => {
    const s = await boot(db, { lingerMs: 0 });
    const full = fillTree(TREES.ranger[0]!, 46), last = TREES.ranger[0]!.talents.at(-1)!.id;
    const bad: [string, number, unknown, unknown][] = [
      ['more points than levels', 12, full, null],
      ['a capstone out of nothing', 50, { [last]: 1 }, null],
      ['somebody else\'s talents', 50, fillTree(TREES.mage[0]!, 10), null],
      ['talents that no longer exist', 50, { ...full, yesterdays_news: 3 }, null],
      ['nonsense for ranks', 50, { good_eye: 'five', dry_string: -2 }, null],
      ['half a bar of nonsense', 20, {}, ['quick_shot', 7, 'fireball', null, { a: 1 }, 'savage_strike']],
      ['a bar as long as the day', 20, {}, Array.from({ length: 400 }, () => 'quick_shot')],
    ];
    for (const [what, level, talents, bar] of bad) {
      const hero = await createHero(s.api, 'ranger');
      await put(hero, level, talents, bar);
      const b = await play(s.url, hero), p = entity(s, hero);
      expect(p.talents, what).toEqual({});
      expect(p.self.bar, what).toHaveLength(24);
      expect(p.self.bar, what).toContain('quick_shot');
      for (const e of p.self.bar) expect(e === null || typeof e === 'string', what).toBe(true);
      expect(p.self.bar, what).not.toContain('savage_strike');
      // And they can start over.
      const fresh: Talents = fillTree(TREES.ranger[1]!, Math.min(5, talentPoints(level)));
      b.send({ t: 'talents', talents: fresh });
      await b.waitFor(`new talents after ${what}`, () => p.talents !== NO_TALENTS);
      expect(p.talents).toEqual(fresh);
      await b.close();
    }
  });
});
