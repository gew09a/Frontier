import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { STYLES, canEquip, describeLook, gearStats, playerStats, ratingShare, swapFor, wearProblem, type ItemInstance, type ItemStats } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createCharacterStore } from '../../packages/server/src/db/characters.ts';
import { openDatabase } from '../../packages/server/src/db/database.ts';
import { MIGRATIONS_DIR, migrate } from '../../packages/server/src/db/migrate.ts';
import { cleanup, createDatabase, sql } from './support.ts';

/** A database as the first version left it, with people in it, brought up to date by the real migration. */
interface OldItem { uid: string; base: string; name: string; slot: 'weapon' | 'armor' | 'trinket'; rarity: string; ilvl: number; stats: ItemStats; location: 'bag' | 'gear' | 'bank'; bag_pos: number | null }
const old = (base: string, slot: OldItem['slot'], ilvl: number, rarity: string, stats: ItemStats, location: OldItem['location'], bag_pos: number | null = null): OldItem => ({ uid: randomUUID(), base, name: `Old ${base} ${ilvl}`, slot, rarity, ilvl, stats, location, bag_pos });

async function upToSeven(url: string): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), 'frontier-007-'));
  cleanup(() => rm(dir, { recursive: true, force: true }));
  for (const f of (await readdir(MIGRATIONS_DIR)).filter((n) => /^00[1-7]_/.test(n))) await cp(join(MIGRATIONS_DIR, f), join(dir, f));
  expect(await migrate(url, { dir })).toHaveLength(7);
}

describe('gear from the first version', () => {
  it('is all still there: worn, in the bag and in the bank, with every point it had', async () => {
    const url = await createDatabase('gearmigration');
    await upToSeven(url);
    const account = (await sql<{ id: string }>(url, "insert into accounts (username, username_key, password_hash) values ('Old', 'old', 'x') returning id"))[0]!.id;
    const person = async (name: string, classId: string, level: number): Promise<string> => (await sql<{ id: string }>(url, "insert into characters (account_id, name, name_key, class_id, level, zone, x, z, yaw, hp) values ($1, $2, lower($2), $3, $4, 'briarvale', 1, 2, 0, 50) returning id", [account, name, classId, level]))[0]!.id;
    const put = async (owner: string, items: readonly OldItem[]): Promise<void> => {
      for (const i of items) await sql(url, 'insert into character_items (uid, character_id, base, name, slot, rarity, ilvl, stats, location, bag_pos) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)', [i.uid, owner, i.base, i.name, i.slot, i.rarity, i.ilvl, JSON.stringify(i.stats), i.location, i.bag_pos]);
    };
    const warrior = [
      old('sword', 'weapon', 10, 'epic', { power: 29, hp: 40 }, 'gear'), old('plate', 'armor', 8, 'uncommon', { armor: 61, hp: 60 }, 'gear'), old('ember', 'trinket', 8, 'rare', { power: 9, crit: 0.016 }, 'gear'),
      // Things of every class turn up in a bag: siege rewards and drops were for the class, but the bank is old.
      old('staff', 'weapon', 1, 'common', { power: 3 }, 'bag', 0), old('charm', 'trinket', 20, 'rare', { power: 15, hp: 94 }, 'bag', 1), old('bow', 'weapon', 16, 'rare', { power: 36, crit: 0.037 }, 'bag', 2),
      ...Array.from({ length: 48 }, (_, n) => old(['robe', 'leather', 'plate', 'sword'][n % 4]!, n % 4 === 3 ? 'weapon' : 'armor', 1 + (n % 24), ['common', 'uncommon', 'rare', 'epic'][n % 4]!, { armor: n + 1, hp: 3 }, 'bank', n)),
    ];
    const mage = [old('staff', 'weapon', 24, 'epic', { power: 81 }, 'gear'), old('robe', 'armor', 5, 'common', { armor: 9, hp: 21, power: 2 }, 'gear')];
    const [w, m, naked] = [await person('Hild', 'warrior', 8), await person('Quill', 'mage', 20), await person('Bare', 'ranger', 1)];
    await put(w, warrior);
    await put(m, mage);

    expect((await migrate(url)).at(0)).toMatch(/^008_/);
    expect((await sql(url, 'select count(*)::int as n from character_items'))[0]!.n).toBe(warrior.length + mage.length);

    const logs: string[] = [], db = openDatabase({ url, log: (l) => logs.push(l) });
    cleanup(() => db.close());
    const store = createCharacterStore(db, (l) => logs.push(l));
    const load = async (id: string) => (await store.open(account, id))!;
    /** Whatever else an item has become, it is that item and gives what it gave. A critical share comes to the same share at its own level. */
    const same = (now: ItemInstance | null | undefined, was: OldItem): void => {
      expect(now, was.name).toMatchObject({ uid: was.uid, base: was.base, name: was.name, rarity: was.rarity, ilvl: was.ilvl });
      const { crit, ...plain } = now!.stats, { crit: share, ...before } = was.stats;
      expect(plain).toEqual(before);
      if (share) expect(ratingShare('crit', crit!, was.ilvl)).toBeCloseTo(share, 2); else expect(crit).toBeUndefined();
      // The look is one the wardrobe knows, for the place it is in.
      const [place, style] = now!.look.split('/');
      expect(STYLES[style!], now!.look).toBeDefined();
      expect(describeLook(now!.look).slot).toBe(place);
    };

    const hild = await load(w), g = hild.state.inv.gear;
    same(g.mainhand, warrior[0]!); same(g.chest, warrior[1]!); same(g.trinket1, warrior[2]!);
    expect(Object.values(g).filter(Boolean)).toHaveLength(3);
    expect(hild.state.inv.bag).toHaveLength(3);
    hild.state.inv.bag.forEach((i, n) => same(i, warrior[3 + n]!));
    expect(hild.state.bank).toHaveLength(48);
    hild.state.bank.forEach((i, n) => same(i, warrior[6 + n]!));
    expect(hild.gaps).toBe(false);
    // What they wore they may go on wearing, also after taking it off.
    for (const i of Object.values(g)) if (i) { expect(canEquip(i, 'warrior')).toBe(true); expect(wearProblem(i, 'warrior', 8), i.name).toBeNull(); expect(g[swapFor(g, i).place]?.uid ?? i.uid).toBe(i.uid); }

    const quill = await load(m);
    same(quill.state.inv.gear.mainhand, mage[0]!);
    expect(quill.state.inv.gear.mainhand!.slot).toBe('twohand');
    // As strong as before, to the point.
    expect(playerStats('mage', 20, { gear: Object.values(quill.state.inv.gear) }).power).toBeCloseTo(12 + 3.4 * 19 + 83, 5);
    expect(gearStats(Object.values(quill.state.inv.gear))).toEqual({ power: 83, armor: 9, hp: 21 });
    expect((await load(naked)).state.inv).toMatchObject({ bag: [], total: {} });

    // Nothing was put away as unreadable, and the first save of what was loaded goes through.
    expect((await sql(url, 'select count(*)::int as n from quarantine'))[0]!.n).toBe(0);
    expect(logs.filter((l) => /quarantined/.test(l))).toEqual([]);
    const { state } = hild, all = await sql(url, 'select uid from character_items where character_id = $1', [w]);
    expect(await store.save({ id: w, lease: hild.lease, version: hild.version + 1, state: { ...state, level: 50 }, items: { remove: [], put: [] }, quests: { remove: [], put: [] }, tales: { remove: [], put: [] }, claims: [] })).toBe(true);
    expect(all).toHaveLength(warrior.length);
  });

  it('the database itself refuses a thing in a place it was not made for, and two in one place', async () => {
    const url = await createDatabase('gearplaces');
    await migrate(url);
    const account = (await sql<{ id: string }>(url, "insert into accounts (username, username_key, password_hash) values ('A', 'a', 'x') returning id"))[0]!.id;
    const id = (await sql<{ id: string }>(url, "insert into characters (account_id, name, name_key, class_id, zone) values ($1, 'A', 'a', 'mage', 'briarvale') returning id", [account]))[0]!.id;
    const wear = (base: string, slot: string, place: string): Promise<unknown> => sql(url, "insert into character_items (uid, character_id, base, name, slot, rarity, ilvl, req, stats, look, location, gear_place) values ($1, $2, $3, 'x', $4, 'rare', 1, 1, '{}', 'a/b/c', 'gear', $5)", [randomUUID(), id, base, slot, place]);
    await wear('ring', 'finger', 'finger1');
    await wear('ring', 'finger', 'finger2');
    await expect(wear('ring', 'finger', 'finger2')).rejects.toThrow(/one_per_gear_place/);
    await expect(wear('ring', 'finger', 'head')).rejects.toThrow(/worn_right/);
    await expect(wear('staff', 'twohand', 'offhand')).rejects.toThrow(/worn_right/);
    await wear('staff', 'twohand', 'mainhand');
  });
});
