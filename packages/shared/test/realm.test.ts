import { describe, expect, it } from 'vitest';
import { BOOKS, PEOPLE, PLACES, TALES, enemyFrom, fightsOf, goalOpen, isTaleReady, placeAt, realmId, realmTaleId, regionOf, stageOf, takenName, taleXp, uglyIn, xpToNext, type EnemyDraft, type TaleDef } from '../src/index.ts';
import { REALM_ABILITIES } from '../src/realm/abilities.ts';
import { by, collect, kill, region, sentAfter, use } from '../src/realm/author.ts';
import { sitesOf, siteNamed } from '../src/realm/ground.ts';
import { edgeAt, outlineOf, reachIn } from '../src/realm/outline.ts';
import { evenly, lengthOf } from '../src/realm/ways.ts';

describe('names', () => {
  it('carry their region, and what has one already is left alone', () => {
    expect(realmId('skerrow', 'wolf')).toBe('skerrow:wolf'); expect(realmId('skerrow', 'hollowdown:wolf')).toBe('hollowdown:wolf');
    expect(realmTaleId('skerrow', 'rum')).toBe('tale:skerrow:rum'); expect(regionOf('tale:skerrow:rum')).toBe('skerrow'); expect(regionOf('tale:welcome')).toBeNull(); expect(regionOf('boar')).toBeNull();
  });
  it('a region means its own things first, and shared ones otherwise', () => {
    const r = region({ id: 'skerrow', hubs: {}, areas: { a: { name: 'A', blurb: 'b', levels: [16, 17], at: by('town'), r: 150, packs: [{ who: ['crab', 'wolf'] }] } }, wild: { packs: [] }, people: {}, things: {}, enemies: { crab: { name: 'Crab', kind: 'brute', level: 16, body: 'boar', abilities: ['e_rend', 'nip'], carries: 'none' } }, abilities: { nip: REALM_ABILITIES.e_rend! }, tales: {} });
    expect(r.places['skerrow:a']!.packs[0]!.who).toEqual(['skerrow:crab', 'wolf']); expect(r.enemies['skerrow:crab']!.abilities).toEqual(['e_rend', 'skerrow:nip']);
  });
});

describe('alone or not', () => {
  const foe = (kind: EnemyDraft['kind'], abilities: string[] = []): EnemyDraft => ({ name: 'X', kind, level: 16, body: 'boar', abilities, carries: 'none' });
  const words = { text: '', wait: '', done: '' }, r = (tales: Parameters<typeof region>[0]['tales'], who: string[]) => region({ id: 'skerrow', hubs: {}, areas: { a: { name: 'A', blurb: 'b', levels: [16, 17], at: by('town'), r: 150 } }, wild: { packs: [] }, people: {}, things: { sack: { name: 'Sack', verb: 'v', doing: 'd', look: 'crate', area: 'a' } }, enemies: { thief: foe('fighter', ['help', 'help_two']), bow: foe('archer'), rat: foe('swarm') }, camps: [{ area: 'a', look: 'bandits', who, things: { sack: 1 } }],
    abilities: { help: { ...REALM_ABILITIES.e_rend!, effects: [{ t: 'summon', enemy: 'skerrow:rat', count: 1 }] }, help_two: { ...REALM_ABILITIES.e_rend!, effects: [{ t: 'summon', enemy: 'skerrow:rat', count: 1 }], ai: { minRange: 0, maxRange: 9, weight: 1, minFoes: 3 } } }, tales });
  const sacks = { level: 16, name: 'Sacks', giver: 'isa', ...words, goals: [use('sack', 2, 'Sacks', 'a')] }, thieves = { level: 16, name: 'Thieves', giver: 'isa', ...words, goals: [kill('thief', 3, 'Thieves', 'a')] };
  it('whoever is sent into a camp of three is told to bring somebody, and a camp of two is none', () => {
    expect(r({ sacks }, ['thief', 'thief', 'bow']).tales[0]!.hard).toBe(true); expect(r({ sacks }, ['thief', 'bow']).tales[0]!.hard).toBeUndefined(); expect(r({ sacks }, ['thief', 'bow', 'rat', 'rat']).tales[0]!.hard, 'two rats are one more').toBe(true); expect(r({ sacks }, ['rat', 'rat', 'rat']).tales[0]!.hard).toBeUndefined();
  });
  it('unless somebody is sent there alone after the same people: then they stand one by one', () => {
    const b = r({ sacks, thieves }, ['thief', 'thief', 'bow']); expect(b.tales.map((t) => t.hard)).toEqual([undefined, undefined]); expect(sentAfter(b, 'skerrow:a', ['skerrow:bow', 'skerrow:thief'])).toBe(true); expect(sentAfter(b, 'skerrow:a', ['skerrow:bow'])).toBe(false);
    expect(r({ sacks, thieves: { ...thieves, hard: true } }, ['thief', 'thief', 'bow']).tales.map((t) => t.hard)).toEqual([true, true]);
  });
  it('a call for help is for two and more, unless its author wants more still', () => { const b = r({}, ['thief']); expect(b.abilities['skerrow:help']!.ai.minFoes).toBe(2); expect(b.abilities['skerrow:help_two']!.ai.minFoes).toBe(3); });
  it('a fight is one of them, or three of the small ones', () => { expect(fightsOf(['a', 'r', 'b', 'r', 'r', 'r'], (e) => e === 'r')).toEqual([['a'], ['b'], ['r', 'r', 'r'], ['r']]); });
});

describe('stages', () => {
  const t = region({ id: 'skerrow', hubs: {}, areas: {}, wild: { packs: [] }, people: { isa: { name: 'Isa', title: 'x', look: 'folk_fisher', at: 'a', lines: ['x'] } }, things: { keg: { name: 'Keg', verb: 'v', doing: 'd', look: 'powder_keg', area: 'a' } }, enemies: {},
    tales: { rum: { level: 16, name: 'Rum', giver: 'isa', text: '', wait: '', done: '', goals: [[use('keg', 2, 'Kegs', 'a')], [kill('wolf', 3, 'Wolves', 'a'), collect('wolf', 1, 'Tail', 'a')]] } } }).tales[0] as TaleDef;
  it('one after the other, and all of the last one at once', () => {
    expect(stageOf(t, [0, 0, 0])).toBe(0); expect([0, 1, 2].map((i) => goalOpen(t, [1, 0, 0], i))).toEqual([true, false, false]);
    expect(stageOf(t, [2, 0, 0])).toBe(1); expect([0, 1, 2].map((i) => goalOpen(t, [2, 3, 0], i))).toEqual([false, false, true]);
    expect(isTaleReady(t, [2, 3, 0])).toBe(false); expect(isTaleReady(t, [2, 3, 1])).toBe(true);
  });
});

const bookTales = (id: string) => BOOKS.find((b) => b.id === id)!.tales;
describe('numbers', () => {
  it('an enemy grows steadily, and ranks keep their distance', () => {
    const d = (level: number, rank?: EnemyDraft['rank']) => enemyFrom('skerrow', 'x', { name: 'X', kind: 'fighter', level, rank, body: 'wolf', abilities: [], carries: 'none' });
    for (let l = 8; l < 50; l++) { expect(d(l + 1).hp).toBeGreaterThan(d(l).hp); expect(d(l + 1).power).toBeGreaterThan(d(l).power); expect(d(l, 'elite').hp).toBeGreaterThan(d(l).hp * 2); expect(d(l, 'champion').hp).toBeGreaterThan(d(l, 'elite').hp * 1.4); }
    // Made at one level and met at the next it is what it would have been, made there.
    expect(d(20).hp + d(20).hpPerLevel * 3).toBeCloseTo(d(23).hp, -1);
  });
  it('a quest is worth a share of its level, all the way up, and never suddenly less: at first what Briarvale pays, seven to the level, and eighteen in the end', () => {
    const share = (l: number): number => taleXp(l) / xpToNext(l);
    for (let l = 8; l < 50; l++) { expect(share(l), `level ${l}`).toBeGreaterThan(0.05); expect(share(l), `level ${l}`).toBeLessThan(l < 19 ? 0.145 : 0.0605); if (l > 8) { expect(share(l) / share(l - 1), `level ${l}`).toBeGreaterThan(0.87); expect(share(l) / share(l - 1), `level ${l}`).toBeLessThan(1.01); } }
    expect(taleXp(8)).toBe(110 + 115 * 8);
  });
  it('offers can be read standing up', () => {
    const words = (t: string): number => t.split(/\s+/).length;
    for (const region of ['hollowdown', 'sallowfen', 'elderwood', 'skerrow', 'dawnreach', 'highmarch', 'gloamwood', 'palewaste', 'stormcrown'] as const) {
      const all = bookTales(region).filter((t) => !t.repeat);
      for (const t of all) { expect(words(t.text), t.id).toBeLessThanOrEqual(44); expect(words(t.done), t.id).toBeLessThanOrEqual(46); expect(t.calls?.length ?? 0, t.id).toBeGreaterThan(8); expect(t.calls!.length, t.id).toBeLessThan(95); }
      expect(all.reduce((n, t) => n + words(t.text), 0) / all.length, region).toBeLessThan(38);
    }
  });
});

describe('ground', () => {
  it('has a site of every kind for every region, whatever the land offers', () => { for (const b of BOOKS) { const kinds = new Set(sitesOf(b.id).map((s) => s.kind)); for (const k of ['village', 'dungeon', 'camp', 'ruin', 'landmark'] as const) expect(kinds.has(k), `${b.id} ${k}`).toBe(true); expect(siteNamed(b.id, 'town')).toBeDefined(); expect(siteNamed(b.id, 'village#2')).not.toBe(siteNamed(b.id, 'village')); } });
  it('no outline is a circle', () => { for (const id of ['a', 'mill', 'osiers', 'tor']) { const o = outlineOf(id, { x: 10, z: -20 }, 100), e = Array.from({ length: 64 }, (_, i) => edgeAt(o, (i / 64) * Math.PI * 2)); expect(Math.max(...e) / Math.min(...e)).toBeGreaterThan(1.25); expect(reachIn(o, 10, -20)).toBe(0); expect(reachIn(o, 10 + Math.sin(1) * edgeAt(o, 1), -20 + Math.cos(1) * edgeAt(o, 1))).toBeCloseTo(1); } });
  it('a way keeps its length when it is cut into even steps', () => { const way = [{ x: 0, z: 0 }, { x: 30, z: 0 }, { x: 30, z: 55 }], cut = evenly(way, 7); expect(lengthOf(cut)).toBeGreaterThan(80); expect(cut.at(-1)).toEqual(way.at(-1)); });
});

describe('Briarvale is still Briarvale', () => {
  it('its people, places and tales go by their old names, in the same book as everybody else', () => {
    expect(PEOPLE.alda.name).toBe('Reeve Alda Marrin'); expect(TALES['tale:king']!.region).toBeNull(); expect(PLACES.larkwell).toMatchObject({ zone: 'briarvale', name: 'Larkwell', hub: true }); expect(placeAt('briarvale', 0, 120)).toBe('larkwell'); expect(placeAt('frontier', 0, 0)).toBeNull();
  });
});

describe('words', () => {
  it('knows whose names they are, and does not mind ordinary words', () => {
    for (const t of ['the road to Stormwind', 'a murloc', 'Hogger was here', 'for the Horde']) expect(takenName(t), t).not.toBeNull();
    for (const t of ['a hoard of pennies', 'the storm and the wind', 'he was thralldom itself', 'an alliance of geese']) expect(takenName(t), t).toBeNull();
    expect(uglyIn('It came \u2014 slowly')).toBe('a long dash'); expect(uglyIn('Well...')).toBe('three dots'); expect(uglyIn('It came. Slowly.')).toBeNull();
  });
});
