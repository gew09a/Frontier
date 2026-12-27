import { describe, expect, it } from 'vitest';
import { CLASS_IDS, CLASS_ROLES, ENEMIES, ITEM_BASES, PROFILES, LOOT_TABLES, SETS, STYLES, UNIQUES, makeUnique, madeFor, mulberry32, namedPool, rollLoot, makerOf, sharesFor, type EnemyId, type ProfileId } from '../src/index.ts';
import { NAMED_FINDS, NAMED_SUITS, NAMED_UNIQUES } from '../src/items/uniques/named_items.ts';

/** Who is meant to have them, by list: the ids do not change, so this is where one sees whether somebody could wear what they win. */
const FROM: Readonly<Record<keyof typeof NAMED_FINDS, readonly EnemyId[]>> = {
  skerrow_wreck: ['skerrow:constant_heart', 'skerrow:mr_lusk', 'skerrow:uncle_hawser'],
  skerrow_mourned: ['skerrow:late_thole', 'skerrow:chief_mourner', 'skerrow:man_next_door'],
  skerrow_weather: ['skerrow:mother_tongue', 'skerrow:wedding_gale', 'skerrow:the_gannet'],
  dawnreach_receipts: ['dawnreach:larder', 'dawnreach:farthing', 'dawnreach:lockkeeper', 'dawnreach:vat_nine'],
  dawnreach_post: ['dawnreach:stook', 'dawnreach:postmistress', 'dawnreach:perquisite'],
  dawnreach_ninth: ['dawnreach:vail', 'dawnreach:marl', 'dawnreach:gate_man', 'dawnreach:toll'],
  highmarch_grass: ['highmarch:old_argument', 'highmarch:ninth_cow', 'highmarch:umpires_goat'],
  highmarch_song: ['highmarch:refrain', 'highmarch:gorrin', 'highmarch:kell'],
  highmarch_top: ['highmarch:grandmother_gust', 'highmarch:ugmund', 'highmarch:old_upright'],
  palewaste_door: ['palewaste:officer_of_watch', 'palewaste:below_the_salt', 'palewaste:late_coach'],
  palewaste_trade: ['palewaste:rendle', 'palewaste:consignment', 'palewaste:mister_muff'],
  palewaste_roof: ['palewaste:interest', 'palewaste:toastmaster', 'palewaste:cushion'],
  stormcrown_waiting: ['stormcrown:headmaster', 'stormcrown:number_one', 'stormcrown:fine_day'],
  stormcrown_weather: ['stormcrown:aunt_hail', 'stormcrown:harl_dry_well', 'stormcrown:last_weeks_fog'],
  stormcrown_top: ['stormcrown:long_fold', 'stormcrown:the_mutter', 'stormcrown:her_upstairs', 'stormcrown:other_shoe'],
};
const ours = [...NAMED_SUITS.flatMap((s) => s.items), ...NAMED_UNIQUES], lists = Object.entries(NAMED_FINDS) as [keyof typeof NAMED_FINDS, readonly string[]][];

describe('named_items', () => {
  it('is signed in, and every piece of it is on exactly one list', () => {
    for (const u of ours) expect(UNIQUES[u.id], u.id).toBe(u);
    for (const s of NAMED_SUITS) expect(SETS[s.set.id]).toBe(s.set);
    expect(lists.flatMap(([, ids]) => [...ids]).sort()).toEqual(ours.map((u) => u.id).sort());
  });
  it('is dropped by those who are meant to have it, and gives nobody more epic pieces than any champion does', () => {
    const epics = (table: string, c: (typeof CLASS_IDS)[number]): number => LOOT_TABLES[table]!.reduce((sum, r) => { const pool = r.named ? namedPool(r.named, c) : null; return sum + r.chance * (r.times ?? 1) * (pool ? pool.filter((u) => UNIQUES[u]!.rarity === 'epic').length / pool.length : r.rarity!.epic ?? 0); }, 0);
    for (const [list] of lists) for (const e of FROM[list]) expect(ENEMIES[e]!.loot, e).toBe(ENEMIES[e]!.rank === 'elite' ? `${list}_seldom` : list);
    const all = lists.flatMap(([list]) => CLASS_IDS.map((c) => epics(list, c)));
    expect(all.reduce((a, b) => a + b, 0) / all.length).toBeLessThanOrEqual(epics('champion', 'mage') + 0.005);
    for (const [list] of lists) if (LOOT_TABLES[`${list}_seldom`]) for (const c of CLASS_IDS) expect(epics(`${list}_seldom`, c)).toBeCloseTo(epics('elite', c), 6);
  });
  it('can be worn by whoever has just beaten the weakest of those who carry it', () => {
    for (const [list, ids] of lists) {
      const level = Math.min(...FROM[list].map((e) => ENEMIES[e]!.level));
      for (const id of ids) expect(makeUnique(id, 'x').req, `${id} from ${list}`).toBeLessThanOrEqual(level);
    }
  });
  it('has something on every list that was made for each class, for a purpose that class has', () => {
    const good = (id: string, c: (typeof CLASS_IDS)[number]): boolean => {
      const base = ITEM_BASES[UNIQUES[id]!.base]!, roles = CLASS_ROLES[c];
      return madeFor(base, c) && (Object.keys(PROFILES) as ProfileId[]).some((p) => roles.includes(PROFILES[p].role) && JSON.stringify(sharesFor(PROFILES[p], makerOf(base))) === JSON.stringify(UNIQUES[id]!.shares));
    };
    for (const [list, ids] of lists) for (const c of CLASS_IDS) {
      expect(ids.filter((id) => good(id, c)).length, `${list} for a ${c}`).toBeGreaterThanOrEqual(2);
      // And what the dice pick out of it is never something they could not put on.
      for (let s = 0; s < 60; s++) for (const i of rollLoot([{ chance: 1, named: ids }], { level: 50, classId: c, rng: mulberry32(s), uid: () => 'u' })) expect(madeFor(ITEM_BASES[i.base]!, c), `${i.name} for a ${c}`).toBe(true);
    }
  });
  it('looks like something that is there already, in a colour it comes in', () => {
    for (const u of ours) { const [, style, palette] = makeUnique(u.id, 'x').look.split('/'); expect(STYLES[style!]!.palettes, `${u.id}: ${style}`).toContain(palette); }
  });
  it('fits on a label and speaks in the voice', () => {
    for (const u of ours) {
      expect(u.name.length, u.name).toBeLessThanOrEqual(34);
      expect(u.text.length, u.text).toBeLessThanOrEqual(110);
      expect(u.name + u.text, u.id).not.toMatch(/[\u2013\u2014\u2018\u2019\u201c\u201d\u2026!]|\.\.\./);
    }
  });
});
