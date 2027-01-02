import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NodeId } from '@frontier/shared/frontline';
import type { NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { FrontWar } from '../src/world/frontline/war/state.ts';

/** What a second pair of eyes has found in the war for the Far Shore (28 December): each of these was wrong once. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), c: await import('@frontier/shared/crafts'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), zone: await import('../src/sim/zone.ts'), death: await import('../src/sim/combat/death.ts'),
  st: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), hands: await import('../src/world/frontline/war/hands.ts'), purse: await import('../src/world/purse.ts'), parts: await import('../src/world/frontline/parts.ts'), act: await import('../src/world/interact.ts'), arms: await import('../src/world/frontline/gear/arms.ts'),
  make: await import('../src/world/crafts/make.ts'), halls: await import('../src/world/frontline/halls/state.ts'), trouble: await import('../src/world/frontline/incidents/state.ts'), doTrouble: await import('../src/world/frontline/incidents/run.ts'), dev: await import('../src/dev/frontCommands.ts'), saver: await import('../src/db/worldSaver.ts'), rows: await import('../src/db/rows.ts'), state: await import('../src/db/state.ts'), settle: await import('../src/world/frontline/settle.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

function game() {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f: FrontWar = m.st.warIn(zone)!, people: PlayerEntity[] = [], /** Whoever was stored with the war, save by save. */ saved: string[][] = [];
  let now = 0;
  f.save = () => { saved.push([...f.bound]); };
  const join = (name: string, id = `id-${name}`): PlayerEntity => { const p = m.world.spawnPlayer(zone, name, 'warrior'); p.god = true; p.characterId = id; people.push(p); return p; }, p = join('Orla');
  const g = {
    world, zone, f, p, people, join, saved, node: (id: string) => f.war.nodes[id as NodeId], d: (id: string) => m.f.nodeOf(f.plan, id as NodeId),
    step(ms: number, careful = true) { for (let t = 0; t < ms; t += 50) { for (const q of people) q.lastInputAt = now; m.world.tickWorld(world, now += 50); if (careful) for (const z of world.zones.values()) for (const q of z.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } },
    until(ok: () => boolean, ms: number) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
    to(x: number, z: number, q = p) { m.tele.teleportPlayer(zone, q, x, z); },
    ours(id: string) { m.run.act(f, { t: 'phase', node: id as NodeId, to: 'front' }); Object.assign(f.war.nodes[id as NodeId], { growth: 2, garrison: 10, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 } }); },
    thing: (job: string, id: string): NpcEntity | undefined => [...zone.npcs.values()].find((e) => { const r = m.st.roleOf(e); return r?.job === job && r.node === id; }),
    bench: (id: string): NpcEntity | undefined => [...zone.npcs.values()].find((e) => e.craft?.station?.id.startsWith(`front:${id}:`)),
    told: (q = p) => q.outbox.splice(0).flatMap((o) => (o.t === 'notice' ? [o.text] : [])), horn: (q = p) => m.hands.askedOf(zone, q, { t: 'front', do: 'horn' }),
  };
  return g;
}
type Game = ReturnType<typeof game>;
/** The step in which something happens: whoever had a hand in it is stored with the war in that very step. */
const boundIn = (g: Game, what: () => void): string[] => { g.step(100); g.saved.length = 0; what(); g.step(50); expect(g.saved.length).toBeGreaterThan(0); return g.saved[0]!; };

describe('nothing twice, nothing lost', () => {
  it('what somebody gives to a place, or has of it, is stored together with it', () => {
    const g = game(), { p, f, zone } = g, d = g.d('shore.1'); g.ours('shore.1'); g.to(d.yard.x, d.yard.z); expect(g.until(() => !!g.thing('yard', 'shore.1'), 8000)).toBe(true);
    const yard = g.thing('yard', 'shore.1')!; g.to(yard.move.x + 1.2, yard.move.z); g.step(200);
    const iron = m.f.FRONT_MATERIALS.find((q) => q.family === 'metal' && q.needs === 1)!.id; p.inv = m.purse.changePurse(p.inv, 0, { [iron]: 8 });
    expect(boundIn(g, () => { m.hands.askedOf(zone, p, { t: 'front', do: 'give', npc: yard.id, id: iron, n: 8 }); })).toEqual(['id-Orla']);
    const piece = m.s.rollItem('sword', 17, 'epic', m.s.mulberry32(4), 'spare1'); p.inv = { ...p.inv, bag: [...p.inv.bag, piece] };
    expect(boundIn(g, () => { m.hands.askedOf(zone, p, { t: 'front', do: 'spare', npc: yard.id, uid: 'spare1' }); })).toEqual(['id-Orla']);
    expect(boundIn(g, () => { f.saveAt = 0; })).toEqual([]);
    // Trouble that is over, and what he has for it.
    const h = m.trouble.troubleIn(zone)!, spot = /* None of theirs opens on ground of ours. */ f.plan.wilds.filter((w) => w.kind === 'rift').sort((a, b) => Math.hypot(b.x - f.plan.portal.x, b.z - f.plan.portal.z) - Math.hypot(a.x - f.plan.portal.x, a.z - f.plan.portal.z))[0]!; g.ours(spot.near); g.step(100);
    m.doTrouble.doTrouble(h, { t: 'open', kind: 'rift', place: spot.id, stage: 0, by: 'master' }); const t = h.q.list.at(-1)!; m.doTrouble.liveOf(h, t.id).hands.set(p.id, zone.now);
    const shut = p.front!.did.gate ?? 0; expect(boundIn(g, () => { for (let i = 0; i < 40 && h.q.list.some((o) => o.id === t.id); i++) { const o = h.q.list.find((q) => q.id === t.id)!; if (o.parts.includes(1)) m.doTrouble.doTrouble(h, { t: 'part', id: t.id, i: o.parts.indexOf(1) }); else m.doTrouble.doTrouble(h, { t: 'keeper', id: t.id }); } })).toEqual(['id-Orla']);
    expect(p.front!.did.gate).toBe(shut + 1);
  }, 120_000);
  it('people seen on two days, while the database is busy, are both written down', async () => {
    const taken: { front?: { about?: unknown; caches?: unknown; history?: unknown } }[] = [], up: ((up: boolean) => void)[] = [], fake = { players: [], onTicked: null as (() => void) | null, link() {}, linkedBusy: () => null, claimLinked: () => ({ saves: [], circles: [], done() {} }) };
    const s = m.saver.createWorldSaver({ db: { up: true, onChange: (f: (up: boolean) => void) => { up.push(f); } } as never, rows: { save: async (c: (typeof taken)[number]) => { taken.push(c); return { world: true, characters: [] }; } } as never, saver: fake as never, world: { lease: 'x', version: 1, counterBatch: 0, day: 1, clockMs: 0, dayMs: 1, nodes: [] } as never, log: () => {} });
    const w = m.f.newWar(m.f.FRONT_PLAN, 0), some = (about: string[]) => ({ lands: w.lands, budget: w.budget, now: 1, next: 1, about: about.map((character) => ({ character, day: 3 })), history: [{ node: null, kind: 'x', text: about.join() }] });
    s.saveFront!(some(['a'])); s.saveFront!(some(['b'])); fake.onTicked!(); await new Promise((r) => { setTimeout(r, 20); });
    expect(taken).toHaveLength(1); expect(taken[0]!.front!.about).toEqual([{ character: 'a', day: 3 }, { character: 'b', day: 3 }]); expect(taken[0]!.front!.history).toHaveLength(2);
  });
  it('one part that breaks takes neither the others along nor what is saved', () => {
    const g = game(), part = m.parts.PARTS.find((q) => q.id === 'halls')!, run = vi.spyOn(part, 'run').mockImplementation(() => { throw new Error('broken'); }), after = vi.spyOn(m.parts.PARTS.find((q) => q.id === 'tales')!, 'run');
    after.mockClear(); g.saved.length = 0; g.f.saveAt = 0; g.step(50, false);
    expect(g.zone.faults.map((q) => q.what)).toEqual(['the halls of the second world']); expect(after).toHaveBeenCalledTimes(1); expect(g.saved).toHaveLength(1);
    run.mockRestore(); after.mockRestore();
    const leave = vi.spyOn(m.parts.PARTS.find((q) => q.id === 'war')!, 'leave').mockImplementation(() => { throw new Error('broken'); }); g.saved.length = 0; m.settle.leaveFront(g.zone); leave.mockRestore(); expect(g.saved).toHaveLength(1);
  }, 60_000);
  it('a mark somebody walked away from is not put on when he makes something else', () => {
    const g = game(), { p, zone } = g, bench = (): NpcEntity => g.bench('shore.0')!; g.step(2500); g.to(bench().move.x + 1, bench().move.z); g.step(200);
    const mark = m.f.MARK_LIST.find((q) => q.part === 'weapon')!, sword = m.s.rollItem('sword', 15, 'rare', m.s.mulberry32(4), 'mine'); p.inv = m.purse.changePurse({ ...p.inv, bag: [...p.inv.bag, sword] }, 0, { [mark.of]: 1, [m.f.BEST_STUFF[0]!]: 6, ...Object.fromEntries(m.f.FRONT_MATERIALS.map((q) => [q.id, 60])) });
    m.make.craftAction(zone, p, { t: 'craft', do: 'mark', npc: bench().id, uid: 'mine', mark: mark.id }, zone.now); expect(p.casting, g.told().join()).not.toBeNull();
    // A step aside, and he thinks of something else.
    p.casting = null; const of = m.f.FRONT_MATERIALS.find((q) => q.family === 'metal' && q.needs === 1)!, pat = m.c.PATTERNS ? Object.values(m.c.PATTERNS).find((q) => m.c.craftProblem({ pattern: q.id, of: of.id, cut: Object.keys(m.s.PROFILES)[0]!, crafts: p.crafts, goods: p.inv.goods, coins: p.inv.coins, room: 5 }) === null)! : null!;
    const had = p.inv.bag.length; m.make.craftAction(zone, p, { t: 'craft', do: 'make', npc: bench().id, pattern: pat.id, of: of.id, cut: Object.keys(m.s.PROFILES)[0]! }, zone.now); expect(p.casting, g.told().join()).not.toBeNull();
    expect(g.until(() => p.casting === null, 20_000)).toBe(true); expect(p.inv.bag.find((i) => i.uid === 'mine')!.mark).toBeUndefined(); expect(p.inv.goods[mark.of]).toBe(1); expect(p.inv.bag).toHaveLength(had + 1);
  }, 60_000);
  it('a thing whose mark has come off is another thing on the trading table', () => {
    const i = m.s.rollItem('sword', 15, 'rare', m.s.mulberry32(4), 'mine'), offer = { things: [{ uid: 'mine' }], coins: 0 }, bag = (x: typeof i) => ({ bag: [x] });
    expect(m.s.otherwise(bag(m.f.withMark(i, 'x')), bag(i), offer)).toBe(true); expect(m.s.otherwise(bag(i), bag({ ...i, worn: 5 }), offer)).toBe(true); expect(m.s.otherwise(bag(i), bag({ ...i, bound: true }), offer)).toBe(false); expect(m.s.otherwise(bag(i), { bag: [i] }, offer)).toBe(false);
  });
  it('who has made a thing is still looked at when it is read, and what a thing nobody made has been through', () => {
    const i = m.s.rollItem('sword', 15, 'rare', m.s.mulberry32(4), 'mine'), row = (made: unknown) => m.rows.itemProblem({ ...m.state.itemRow(i, { location: 'bag', bag_pos: 0, gear_place: null }), made } as never);
    for (const ok of [null, { by: 'Orla', of: 'x', cut: 'y' }, { by: 'Orla', of: 'x', cut: 'y', worn: 5, mark: 'z' }, { worn: 5 }, { mark: 'z' }]) expect(row(ok), JSON.stringify(ok)).toBeNull();
    for (const bad of [{ by: 5, of: 'x', cut: 'y' }, { by: 'Orla' }, { worn: -1 }, { worn: 'x' }, { mark: 5 }]) expect(row(bad), JSON.stringify(bad)).not.toBeNull();
  });
});

describe('trust nothing', () => {
  it('whoever goes and comes back cannot blow the horn sooner for it', () => {
    const g = game(), d = g.d('shore.1'); g.ours('shore.1'); g.to(d.yard.x, d.yard.z); g.step(3000); g.horn(); expect(g.f.squads.size).toBe(1); g.horn(); g.told();
    expect(g.until(() => g.f.squads.size === 0, 240_000)).toBe(true);
    m.world.despawnPlayer(g.zone, g.p); g.people.length = 0; const again = g.join('Orla'); g.to(d.yard.x, d.yard.z, again); g.step(200); g.told(again); g.horn(again);
    expect(g.told(again)[0]).toMatch(/^The war horn is on cooldown/); expect(g.f.squads.size).toBe(0);
    // And in three weeks nobody remembers him, nor whoever walked beside a wagon.
    g.f.hands.set('convoy:77', new Map([[again.id, g.zone.now]])); g.f.farAt.set(999_999, g.zone.now); g.until(() => false, m.f.HORN.againMs + 90_000);
    expect([g.f.hornAt.size, g.f.hands.has('convoy:77'), g.f.farAt.has(999_999)]).toEqual([0, false, false]);
  }, 240_000);
  it('a maul has its eight blows in a hall as well, and not one more', () => {
    const g = game(), { p, zone } = g, h = m.halls.hallsIn(zone)!, hall = m.f.HALLS[0]!, { at } = hall;
    g.to(at.x + Math.sin(at.yaw) * 2, at.z + Math.cos(at.yaw) * 2); g.step(200); m.arms.takeUp(zone, p, m.arms.layArms(zone, 'brutes_maul', p.move.x, p.move.z)); expect(m.arms.armsHeld(p)?.id).toBe('brutes_maul');
    m.act.interact(zone, p, m.halls.doorOfHall(h, hall.id)!.id, zone.now); expect(g.until(() => m.world.zoneOf(g.world, p).dungeon !== null, 8000)).toBe(true);
    const inside = m.world.zoneOf(g.world, p), left = (): number => p.activeAuras.find((a) => a.def.id === 'arms_brutes_maul')?.stacks ?? 0; expect(left()).toBe(8);
    for (let i = 7; i >= 0; i--) { m.arms.strikeWithArms(inside, p, { id: 'maul_crush', impactDelayMs: 100 }); g.step(200); expect(left()).toBe(i); }
    expect(m.arms.armsHeld(p)).toBeNull();
  }, 60_000);
  it('nobody who comes back after a start waits while places are laid out: it has been done', () => {
    const g = game(), t = performance.now(); expect(g.f.ahead).toEqual([]);
    for (const s of g.f.sites.values()) { const { state, more } = m.f.seenOf(s.wire); m.f.layout(g.d(s.id), state, more); }
    // Remembered, all of them: the first time it takes more than a second.
    expect(performance.now() - t).toBeLessThan(150);
  }, 60_000);
  it('a dev command with half of it left out changes nothing', () => {
    const g = game(), was = g.node('shore.1').phase; expect(m.dev.runFrontCommand(g.world, g.p, { k: 'node', do: 'phase', id: 'shore.1' }).ok).toBe(false); expect(g.node('shore.1').phase).toBe(was);
  }, 60_000);
});
