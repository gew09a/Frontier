import { ENEMIES, TALES, THINGS, goalOpen, type EnemyId, type TaleDef, type TaleGoal } from '@frontier/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { damage } from '../src/sim/combat/damage.ts';
import { die } from '../src/sim/combat/death.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { createEnemy, createNpc, type EnemyEntity, type NpcEntity, type PlayerEntity } from '../src/sim/entities.ts';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import { addEntity, type Zone } from '../src/sim/zone.ts';
import { creditFind } from '../src/world/finds/meet.ts';
import { gain } from '../src/world/crafts/gather.ts';
import { partyCommand } from '../src/world/party/parties.ts';
import { useTool } from '../src/world/realm/tools.ts';
import { finishThing } from '../src/world/vale/talk.ts';
import { creditTalk, isShared } from '../src/world/vale/tales.ts';
import { flatZone } from './helpers.ts';

type Kind = TaleGoal['t'];
type Goal<K extends Kind> = Extract<TaleGoal, { t: K }>;
let world: World, zone: Zone, ann: PlayerEntity, ben: PlayerEntity, cid: PlayerEntity, sue: PlayerEntity;
/** Ann does it. Ben of her party is forty metres off, Cid of her party eighty, and Sue beside her is nobody's friend. */
beforeEach(() => {
  world = createWorld([flatZone()], 3, 1000); zone = world.startZone;
  [ann, ben, cid, sue] = ['Ann', 'Ben', 'Cid', 'Sue'].map((n) => spawnPlayer(zone, n, 'warrior')) as [PlayerEntity, PlayerEntity, PlayerEntity, PlayerEntity];
  for (const p of [ben, cid]) { partyCommand(world, ann, { k: 'invite', name: p.name }); partyCommand(world, p, { k: 'accept' }); }
  for (const [p, x] of [[ann, 0], [ben, 40], [cid, 80], [sue, 3]] as const) { p.move.x = x; p.move.z = 0; p.god = true; }
});
/** The first quest there is with such a goal in it that counts from the beginning. */
function quest<K extends Kind>(t: K, fits: (g: Goal<K>, d: TaleDef) => boolean = () => true): { d: TaleDef; i: number; g: Goal<K> } {
  for (const d of Object.values(TALES)) for (const [i, g] of d.goals.entries()) if (g.t === t && goalOpen(d, d.goals.map(() => 0), i) && fits(g as Goal<K>, d)) return { d, i, g: g as Goal<K> };
  throw new Error(`no quest with ${t}`);
}
const take = (d: TaleDef, ...who: readonly PlayerEntity[]): void => { for (const p of who) p.tales = { ...p.tales, active: [{ id: d.id, parts: d.goals.map(() => 0) }] } as PlayerEntity['tales']; };
const all = (): PlayerEntity[] => [ann, ben, cid, sue];
const have = (i: number): (number | undefined)[] => all().map((p) => p.tales.active[0]?.parts[i]);
const thing = (id: string, x = 1): NpcEntity => { const e = createNpc(zone.nextId(), 'thing', id, null, x, 0, 0, zone.collision, { thing: THINGS[id as keyof typeof THINGS] }); addEntity(zone, e); return e; };
const foe = (id: EnemyId, level: number, x = 1): EnemyEntity => { const e = createEnemy(zone.nextId(), ENEMIES[id], level, x, 0, 0, 0, null, zone.collision); addEntity(zone, e); return e; };
const hits = (p: PlayerEntity, e: EnemyEntity): void => { damage(zone, { ...snapshotAttacker(p), power: 1, crit: 0 }, e, { base: 1, coeff: 0, school: 'physical', abil: null, kind: 'direct' }); };

describe('two of a party, and what one of them does for a quest that both have', () => {
  it('counts for the friend near by where it is used up: a thing', () => {
    const { d, i, g } = quest('use', (o) => isShared(o) && o.count > 1); take(d, ...all());
    expect(finishThing(zone, ann, thing(g.thing))).toBe(true); expect(have(i)).toEqual([1, 1, 0, 0]);
    // He works on another one: that counts for her as well, and one that is gone counts for nobody.
    const one = thing(g.thing, 38); ben.move.x = 38; expect(finishThing(zone, ben, one)).toBe(true); expect(have(i)).toEqual([2, 2, 1, 0]);
    expect(finishThing(zone, ann, one)).toBe(false); expect(have(i).slice(0, 2)).toEqual([2, 2]);
  });
  it('needs no more of them than one alone does', () => {
    const { d, i, g } = quest('use', (o, t) => isShared(o) && o.count >= 4 && t.goals.length === 1); take(d, ann, ben);
    let used = 0; while (have(i)[0]! < g.count && used < 50) { finishThing(zone, used % 2 ? ben : ann, thing(g.thing, used % 2 ? 38 : 1)); used++; if (used % 2) ben.move.x = 38; }
    expect(used).toBe(g.count); expect(have(i).slice(0, 2)).toEqual([g.count, g.count]);
    // Enough is enough.
    expect(finishThing(zone, ann, thing(g.thing))).toBe(false); expect(have(i)[1]).toBe(g.count);
  });
  it('counts for the friend where somebody gives up before a tool of the quest, who does so only once', () => {
    const { d, i, g } = quest('useOn', (o) => o.when === 'weak' && isShared(o) && o.count > 1); take(d, ...all());
    const e = foe(g.enemies[0]!, d.level); hits(ann, e); e.hp = e.stats.maxHp * 0.1;
    useTool(zone, ann, d.id, e.id); expect(have(i)).toEqual([1, 1, 0, 0]); expect(e.state).toBe('dead');
  });
  it('counts for the friend where somebody is seen to who lies there, and once for each body', () => {
    const { d, i, g } = quest('useOn', (o) => o.when === 'dead' && isShared(o) && o.count > 1); take(d, ...all());
    const e = foe(g.enemies[0]!, d.level); hits(ann, e); die(zone, e, ann.id);
    useTool(zone, ann, d.id, e.id); expect(have(i)).toEqual([1, 1, 0, 0]);
    tickWorld(world, world.now + 1000); ben.move.x = 2; zone.now += 1000; useTool(zone, ben, d.id, e.id); expect(have(i).slice(0, 2)).toEqual([1, 1]);
    // Whoever is nobody's friend has it to himself still.
    useTool(zone, sue, d.id, e.id); expect(have(i)[3]).toBe(1);
  });
  it('counts for the friend where it falls, as ever, and what it has on it is for each of them to find', () => {
    const k = quest('kill', (o) => o.count > 1 && !o.inside); take(k.d, ...all());
    const e = foe(k.g.enemies[0]!, k.d.level); hits(ann, e); die(zone, e, ann.id); expect(have(k.i)).toEqual([1, 1, 0, 0]);
    const c = quest('collect', (o) => o.count > 1 && !o.inside); take(c.d, ...all());
    // Nobody has bad luck more than four times in a row.
    for (let n = 0; n < 5; n++) { const f = foe(c.g.from[0]!, c.d.level); hits(ann, f); die(zone, f, ann.id); }
    expect(have(c.i)[0]).toBeGreaterThan(0); expect(have(c.i)[1]).toBeGreaterThan(0); expect(have(c.i).slice(2)).toEqual([0, 0]);
  });
  it('is each one\'s own affair where nothing is taken from the other: a word, a find, what goes into the stores', () => {
    const t = quest('talk', (o) => o.who !== undefined && !o.say); take(t.d, ...all()); creditTalk(ann, t.g.who!); expect(have(t.i)).toEqual([1, 0, 0, 0]);
    const f = quest('find'); take(f.d, ...all()); creditFind(ann, f.g.id); expect(have(f.i)).toEqual([1, 0, 0, 0]);
    const s = quest('gather', (o) => o.count > 1); take(s.d, ...all()); gain(zone, ann, s.g.of[0]!, 1, 'node', ann.move); expect(have(s.i)).toEqual([1, 0, 0, 0]);
  });
  it('decides nothing for the other, where one of several is enough', () => {
    // Nobody has written one with a thing yet: that is no reason to decide it for his friend on the day somebody does.
    const lamp = { t: 'use', thing: 'fern_print', count: 1, label: 'The lamp lit', area: 'larkwell' } as Goal<'use'>;
    expect([isShared(lamp), isShared({ ...lamp, or: 'lamp', mark: 'lit' }), isShared({ ...lamp, mark: 'lit' })]).toEqual([true, false, false]);
    for (const d of Object.values(TALES)) for (const g of d.goals) if (g.or !== undefined || g.mark !== undefined) expect(isShared(g), d.id).toBe(false);
  });
});
