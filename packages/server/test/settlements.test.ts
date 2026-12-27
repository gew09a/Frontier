import { beforeAll, describe, expect, it } from 'vitest';
import { CONTINENT, FRONTIER, PLACES, TALES, waterAt, type CivicAct, type ServerMsg, holdOn } from '@frontier/shared';
import { ACTIVITY, BUILDINGS, CHARTER_COST, canFound, DAY_MS, STAGE_DEFS, foundingSites, isOpen, planOf, type Stage } from '@frontier/shared/settlements';
import type { PlayerEntity } from '../src/sim/entities.ts';
import { createEnemy } from '../src/sim/entities.ts';
import { createWorld, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import { ENEMIES } from '@frontier/shared';
import { die, respawn } from '../src/sim/combat/death.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { addEntity, type Zone } from '../src/sim/zone.ts';
import { installRealLand } from '../src/world/land.ts';
import { changePurse } from '../src/world/purse.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';
import { reportActivity } from '../src/world/realm/activity.ts';
import { civic } from '../src/world/settlements/acts.ts';
import { faresFrom, taxSale } from '../src/world/settlements/counter.ts';
import { heldByRegion } from '../src/world/settlements/regions.ts';
import { raiseNow } from '../src/world/settlements/raise.ts';
import { startRaid } from '../src/world/settlements/raid.ts';
import { checkStewards, countDeed, folkOf, forceStage, forgetCharacter, passTime, takeChanges, townAt } from '../src/world/settlements/towns.ts';
import type { Town, TownChange, Towns } from '../src/world/settlements/types.ts';
import { boardAt } from '../src/world/settlements/work.ts';

// The first world of a process works out where every region has its things. That is no part of any test here.
beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);

const HOLLOW = 'hollowdown_founding';
interface Game { world: World; zone: Zone; w: Towns; saves: { change: TownChange; characters: readonly string[] }[]; step(ticks?: number): void; join(name: string, at: { x: number; z: number }, coins?: number): PlayerEntity }
function game(snapshot: Parameters<typeof createWorld>[3] = {}): Game {
  const saves: Game['saves'] = [], store = { load: () => Promise.resolve(null), save: () => {}, count: () => {}, saveTowns: (change: TownChange, characters: readonly string[] = []) => { saves.push({ change, characters }); } };
  const world = createWorld([FRONTIER, CONTINENT], 7, 0, { start: 'continent', store, ...snapshot }), zone = world.zones.get('continent')!;
  // Every founding site has a camp of the Host on it (war.test.ts). Here they have left already, and are not coming back.
  for (const h of zone.war!.holds.values()) if (h.def.site) { h.s = { owner: 'free', strength: 1, since: 0, held: 0 }; h.backAt = null; }
  let now = 0;
  return {
    world, zone, w: zone.towns!, saves,
    step(n = 1) { for (let i = 0; i < n; i++) tickWorld(world, now += 50); },
    join(name, at, coins = 0) {
      const p = spawnPlayer(zone, name, 'warrior');
      p.characterId = `00000000-0000-4000-8000-${[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(16).padStart(12, '0')}`;
      p.inv = changePurse(p.inv, coins - p.inv.coins);
      p.god = true;
      teleportPlayer(zone, p, at.x, at.z);
      return p;
    },
  };
}
const said = (p: PlayerEntity, t: ServerMsg['t'] = 'notice'): string => p.outbox.filter((m) => m.t === t).map((m) => JSON.stringify(m)).join('\n');
const act = (g: Game, p: PlayerEntity, a: CivicAct): string => { p.outbox.length = 0; civic(g.zone, p, a); return said(p); };
/** Somebody everybody knows there. */
const known = (t: Town, p: PlayerEntity, total = 500): void => { t.deeds.set(p.characterId!, { town: t.s.id, characterId: p.characterId!, name: p.name, total, day: 0, today: 0 }); };
const grown = (g: Game, id: string, stage: Stage): Town => { const t = g.w.all.get(id)!; forceStage(g.w, t, stage); raiseNow(g.w, t); return t; };
const near = (g: Game, t: Town, title: string): { x: number; z: number } => { const e = [...g.zone.npcs.values()].find((n) => n.town?.town === t.s.id && (n.person?.title === title || n.name === title)); if (!e) throw new Error(`nobody called ${title}: ${[...g.zone.npcs.values()].filter((n) => n.town).map((n) => n.person?.title ?? n.name).join()}`); return { x: e.move.x + 1, z: e.move.z + 1 }; };

describe('a place that nobody runs', () => {
  it('begins at a founding site by what is done around it, and stands there with people in it', () => {
    const g = game(), site = foundingSites().find((s) => s.id === HOLLOW)!, p = g.join('Ann', site), t = g.w.all.get(HOLLOW)!;
    g.step(5);
    expect(t.s.stage).toBe(0);
    for (let i = 0; i < 25; i++) countDeed(g.zone, p, 'kill', { x: site.x + 60, z: site.z - 40 }, 10);
    expect(t.s.stage).toBe(1);
    for (let i = 0; i < 12; i++) countDeed(g.zone, p, 'quest');
    expect(t.s.stage).toBe(3);
    g.step(400);
    expect(t.layout?.stage).toBe(3);
    const folk = [...g.zone.npcs.values()].filter((n) => n.town?.town === HOLLOW);
    expect(folk.some((n) => n.town!.job === 'board')).toBe(true); expect(folk.some((n) => n.town!.job === 'crier')).toBe(true);
    expect(folk.filter((n) => n.town!.job === 'villager').length).toBeGreaterThan(2);
    // The people have dug a well, everybody has heard of it, and the walls are walls.
    expect(isOpen(t.s, 'well')).toBe(true);
    expect(said(p, 'towns')).toContain('"stage":3');
    const house = t.layout!.structures.find((q) => q.kind === 'cottage' || q.kind === 'longhouse')!;
    expect(g.zone.collision.query(house.x, house.z, 1).length).toBeGreaterThan(0);
    expect(g.saves.some((s) => s.change.towns.some((q) => q.id === HOLLOW && q.stage === 3))).toBe(true);
    expect(g.saves.flatMap((s) => s.change.deeds).some((d) => d.characterId === p.characterId && d.total > 200)).toBe(true);
  });
  it('counts the quests of the regions, and the work from their boards', () => {
    const g = game(), site = foundingSites().find((s) => s.id === HOLLOW)!, p = g.join('Ann', site), t = g.w.all.get(HOLLOW)!, tales = Object.values(TALES).filter((d) => d.region === 'hollowdown');
    reportActivity(g.zone, p, tales.find((d) => d.repeat === undefined)!);
    expect(t.s.xp).toBeCloseTo(ACTIVITY.quest); reportActivity(g.zone, p, tales.find((d) => d.repeat !== undefined)!);
    expect(t.s.xp).toBeCloseTo(ACTIVITY.quest + ACTIVITY.task);
  });
  it('only counts what happens in its own country', () => {
    const g = game(), p = g.join('Ann', { x: 0, z: 0 }), far = foundingSites().find((s) => s.id === HOLLOW)!;
    countDeed(g.zone, p, 'boss', { x: far.x + 4000, z: far.z });
    expect(g.w.all.get(HOLLOW)!.s.xp).toBe(0);
    expect(townAt(g.w, far.x, far.z)?.s.id).toBe(HOLLOW);
  });
  it('empties again when nobody comes, and a chartered one disappears altogether', () => {
    const g = game(), t = grown(g, HOLLOW, 3);
    passTime(g.w, t, 300);
    expect(t.s.stage).toBe(0); expect(g.w.all.has(HOLLOW)).toBe(true);
  });
  it('is one where nobody hostile walks about between the houses', () => {
    const g = game(), t = grown(g, HOLLOW, 4), p = g.join('Ann', t.layout!.plan.greens.wake);
    g.step(200);
    const { x, z } = t.layout!.plan.centre;
    expect([...g.zone.enemies.values()].filter((e) => e.state !== 'dead' && Math.hypot(e.move.x - x, e.move.z - z) < t.layout!.radius - 4)).toEqual([]);
    expect(p.state).not.toBe('dead');
  });
});

describe('a charter', () => {
  /** Somewhere the land allows it, whatever it looks like today. */
  let spot = { x: 0, z: 0 };
  beforeAll(() => { for (let x = -4200; x < 4200; x += 90) for (let z = -4200; z < 4200; z += 90) if (canFound(x, z, foundingSites().map((s) => ({ id: s.id, x: s.x, z: s.z, stage: 3 as Stage, name: s.id }))).ok && !heldByRegion(x, z) && !holdOn(x, z, 190)) { spot = { x, z }; return; } throw new Error('no room anywhere'); });
  it('costs, and wants ground, distance and a name', () => {
    const g = game(), p = g.join('Ann', spot, 100);
    expect(act(g, p, { k: 'found', name: 'New Haven' })).toContain('That costs');
    expect(act(g, p, { k: 'found', name: '§$%' })).not.toContain('That costs');
    p.inv = changePurse(p.inv, CHARTER_COST);
    const site = foundingSites()[0]!; teleportPlayer(g.zone, p, site.x + 80, site.z);
    grown(g, site.id, 3);
    expect(act(g, p, { k: 'found', name: 'New Haven' })).toMatch(/close|near|away|already/i);
    expect(p.inv.coins).toBe(CHARTER_COST + 100);
  });
  it('is not for the ground of a region\'s towns, nor for the middle of a place with a name', () => {
    const g = game(), hub = Object.values(PLACES).find((q) => q.region === 'hollowdown' && q.hub)!, wild = Object.values(PLACES).find((q) => q.region === 'hollowdown' && !q.hub && q.levels)!;
    expect(heldByRegion(hub.x + 40, hub.z)).toContain(hub.name); expect(heldByRegion(wild.x, wild.z)).toContain(wild.name);
    const p = g.join('Ann', { x: wild.x, z: wild.z }, CHARTER_COST); act(g, p, { k: 'found', name: 'New Haven' }); expect(p.inv.coins).toBe(CHARTER_COST);
  });
  it('plants a camp there, in one go with the coins it took', () => {
    const g = game(), p = g.join('Ann', spot, CHARTER_COST + 40), before = g.w.all.size;
    act(g, p, { k: 'found', name: 'New Haven' });
    expect(p.inv.coins).toBe(40); expect(g.w.all.size).toBe(before + 1);
    const t = [...g.w.all.values()].find((q) => q.s.name === 'New Haven')!;
    expect(t.s).toMatchObject({ origin: 'charter', stage: 2, founder: { name: 'Ann' } });
    g.step(2);
    const save = g.saves.find((s) => s.change.towns.some((q) => q.id === t.s.id))!;
    expect(save.characters).toContain(p.characterId);
    // The same name twice, and the same ground twice, are once too often.
    p.inv = changePurse(p.inv, CHARTER_COST);
    expect(act(g, p, { k: 'found', name: 'Newhaven' })).not.toBe(''); expect(g.w.all.size).toBe(before + 1); expect(p.inv.coins).toBe(CHARTER_COST + 40);
    // Nobody else may have it before its founder has had a word.
    forceStage(g.w, t, 3);
    const other = g.join('Bob', t.s, 1e7); known(t, other); known(t, p);
    expect(act(g, other, { k: 'claim', id: t.s.id })).toContain('Ann');
    act(g, p, { k: 'claim', id: t.s.id });
    expect(t.s.steward?.name).toBe('Ann');
    expect(p.inv.coins).toBe(CHARTER_COST + 40);
    passTime(g.w, t, 400);
    expect(g.w.all.has(t.s.id) && t.s.stage > 0).toBe(false);
    g.step(120);
    expect(g.saves.some((s) => s.change.gone.includes(t.s.id))).toBe(true);
  });
});

describe('running it', () => {
  const two = (stage: Stage = 5): { g: Game; t: Town; a: PlayerEntity; b: PlayerEntity } => { const g = game(), t = grown(g, HOLLOW, stage), a = g.join('Ann', t.s, 5_000_000), b = g.join('Bob', t.s, 5_000_000); known(t, a); known(t, b); return { g, t, a, b }; };
  it('goes to one of two who ask in the same moment, and only that one pays', () => {
    const { g, t, a, b } = two();
    a.control.actions.push({ afterSeq: 0, at: 0, msg: { t: 'civic', act: { k: 'claim', id: HOLLOW } } });
    b.control.actions.push({ afterSeq: 0, at: 0, msg: { t: 'civic', act: { k: 'claim', id: HOLLOW } } });
    g.step(2);
    const paid = [a, b].filter((p) => p.inv.coins < 5_000_000);
    expect(paid).toHaveLength(1); expect(t.s.steward?.name).toBe(paid[0]!.name);
    expect(5_000_000 - paid[0]!.inv.coins).toBe(STAGE_DEFS[5]!.claim);
    expect(g.saves.filter((s) => s.characters.includes(paid[0]!.characterId!)).length).toBeGreaterThan(0);
  });
  it('is for the steward, a little for helpers, and for nobody else', () => {
    const { g, t, a, b } = two();
    act(g, a, { k: 'claim', id: HOLLOW });
    t.s.treasury = 1_000_000;
    expect(act(g, b, { k: 'tax', id: HOLLOW, pct: 20 })).toContain('no say'); expect(t.s.tax).toBe(5);
    expect(act(g, b, { k: 'build', id: HOLLOW, kind: 'smithy' })).toContain('no say');
    act(g, a, { k: 'helper', id: HOLLOW, name: 'bob', on: true });
    expect(t.s.helpers.map((h) => h.name)).toEqual(['Bob']);
    act(g, b, { k: 'tax', id: HOLLOW, pct: 9 }); expect(t.s.tax).toBe(9);
    act(g, b, { k: 'build', id: HOLLOW, kind: 'smithy' }); expect(t.s.works.map((q) => q.kind)).toEqual(['smithy']);
    expect(act(g, b, { k: 'raze', id: HOLLOW, kind: 'inn' })).toContain('steward'); expect(isOpen(t.s, 'inn')).toBe(true);
    expect(act(g, b, { k: 'rename', id: HOLLOW, name: 'Bobtown' })).toContain('steward');
    act(g, a, { k: 'rename', id: HOLLOW, name: 'Anntown' }); expect(t.s.name).toBe('Anntown');
  });
  it('builds: paid from the treasury, done with time, and then it does what it says', () => {
    const { g, t, a } = two();
    act(g, a, { k: 'claim', id: HOLLOW });
    t.s.treasury = BUILDINGS.smithy.cost + 5;
    act(g, a, { k: 'build', id: HOLLOW, kind: 'smithy' });
    expect(t.s.treasury).toBe(5);
    expect(act(g, a, { k: 'build', id: HOLLOW, kind: 'stables' })).toMatch(/treasury|hands/);
    raiseNow(g.w, t); expect(t.layout!.structures.some((q) => q.kind === 'worksite')).toBe(true);
    passTime(g.w, t, (BUILDINGS.smithy.minutes + 1) / 1440);
    expect(isOpen(t.s, 'smithy')).toBe(true);
    raiseNow(g.w, t); g.step(40);
    const smith = [...g.zone.npcs.values()].find((n) => n.town?.job === 'smith');
    expect(smith?.person?.vendor).toBe('weapons');
    // The town has its share of whatever he sells.
    const had = t.s.treasury; t.s.tax = 10; taxSale(g.zone, smith!.id, a, 1000);
    expect(t.s.treasury - had).toBe(100);
  });
  it('ends when they give it up, are gone for a month, are deleted, or do not pay', () => {
    const { g, t, a, b } = two();
    const again = (p: PlayerEntity): void => { act(g, p, { k: 'claim', id: HOLLOW }); expect(t.s.steward?.name).toBe(p.name); };
    again(a); act(g, a, { k: 'leave', id: HOLLOW }); expect(t.s.steward).toBeNull();
    again(b); t.s.steward = { ...t.s.steward!, seenAt: -31 * DAY_MS }; checkStewards(g.w, new Set()); expect(t.s.steward).toBeNull();
    again(a); forgetCharacter(g.w, a.characterId!); expect(t.s.steward).toBeNull();
    known(t, b); again(b); t.s.treasury = 0; t.s.tax = 0; passTime(g.w, t, 9); expect(t.s.steward).toBeNull();
  });
  it('lets somebody run one place only', () => {
    const { g, t, a } = two(), other = grown(g, 'sunscar_founding_2', 4);
    act(g, a, { k: 'claim', id: HOLLOW }); known(other, a); teleportPlayer(g.zone, a, other.s.x, other.s.z);
    expect(act(g, a, { k: 'claim', id: other.s.id })).toContain(t.s.name); expect(other.s.steward).toBeNull();
  });
  it('cannot be asked from the other end of the world, nor paid with money one does not have', () => {
    const { g, t, a } = two(); a.move.x += 900;
    expect(act(g, a, { k: 'claim', id: HOLLOW })).toContain('faces'); expect(t.s.steward).toBeNull(); expect(a.inv.coins).toBe(5_000_000);
    a.move.x -= 900; act(g, a, { k: 'claim', id: HOLLOW });
    const left = a.inv.coins; expect(act(g, a, { k: 'give', id: HOLLOW, coins: left + 1 })).toContain('That costs'); expect(a.inv.coins).toBe(left);
    act(g, a, { k: 'give', id: HOLLOW, coins: 1000 }); expect(a.inv.coins).toBe(left - 1000);
  });
});

describe('living there', () => {
  it('has work on the board that is paid once', () => {
    const g = game(), t = grown(g, HOLLOW, 4), p = g.join('Ann', t.layout!.plan.greens.board); g.step(40);
    const at = near(g, t, 'Notice Board'); teleportPlayer(g.zone, p, at.x, at.z); g.step(2);
    const q = boardAt(g.w, t).find((x) => x.kind === 'patrol' || x.kind === 'scout')!;
    act(g, p, { k: 'task', do: 'take', task: q.id });
    expect(folkOf(g.w, p).tasks).toHaveLength(1);
    expect(act(g, p, { k: 'task', do: 'hand', task: q.id })).toContain('not done');
    for (const s of q.spots) { teleportPlayer(g.zone, p, s.x, s.z); g.step(12); }
    expect(folkOf(g.w, p).tasks[0]!.have).toBe(q.need);
    teleportPlayer(g.zone, p, at.x, at.z); g.step(2);
    const coins = p.inv.coins, xp = t.s.xp;
    act(g, p, { k: 'task', do: 'hand', task: q.id });
    expect(p.inv.coins).toBeGreaterThan(coins); expect(t.s.xp).toBeGreaterThan(xp); expect(folkOf(g.w, p).tasks).toHaveLength(0);
    act(g, p, { k: 'task', do: 'take', task: q.id }); expect(folkOf(g.w, p).tasks).toHaveLength(0);
    g.step(2);
    expect(g.saves.some((s) => s.characters.includes(p.characterId!) && s.change.folk.some((f) => f.characterId === p.characterId && Object.keys(f.done).length === 1))).toBe(true);
  });
  it('counts what is hostile in its country for a notice', () => {
    const g = game(), t = grown(g, HOLLOW, 3), p = g.join('Ann', t.s), q = boardAt(g.w, t).find((x) => x.kind === 'cull')!;
    g.w.folk.set(p.characterId!, { characterId: p.characterId!, home: null, done: {}, tasks: [{ task: q, have: 0 }] });
    const e = createEnemy(g.zone.nextId(), ENEMIES.wolf, q.level, t.s.x + 90, t.s.z, 0, 0, null, g.zone.collision); addEntity(g.zone, e); e.credit.add(p.id); die(g.zone, e, p.id);
    expect(folkOf(g.w, p).tasks[0]!.have).toBe(1);
  });
  it('is where one wakes up, once one has moved in', () => {
    const g = game(), t = grown(g, HOLLOW, 3), p = g.join('Ann', t.s); g.step(2);
    act(g, p, { k: 'home', id: HOLLOW }); expect(folkOf(g.w, p).home).toBe(HOLLOW);
    teleportPlayer(g.zone, p, t.s.x + 700, t.s.z + 500); die(g.zone, p, null); respawn(g.zone, p);
    expect(Math.hypot(p.move.x - t.s.x, p.move.z - t.s.z)).toBeLessThan(40);
  });
  it('sends coaches between places that have stables', () => {
    const g = game(), t = grown(g, HOLLOW, 5), o = grown(g, 'hollowdown_founding_2', 5), p = g.join('Ann', t.s, 100_000);
    for (const q of [t, o]) { q.s.built = [...q.s.built, { kind: 'stables', lot: q.layout!.plan.lots.find((l) => l.kind === 'm' && l.from <= 5 && !q.s.built.some((b) => b.lot === l.name))!.name }]; raiseNow(g.w, q); }
    g.step(60);
    const at = near(g, t, 'Coachman'); teleportPlayer(g.zone, p, at.x, at.z); g.step(1);
    const [fare] = faresFrom(g.w, p, t, 'stables'); expect(fare?.to).toBe(o.s.id);
    act(g, p, { k: 'ride', to: o.s.id }); g.step(1);
    expect(p.inv.coins).toBe(100_000 - fare!.cost); expect(Math.hypot(p.move.x - o.s.x, p.move.z - o.s.z)).toBeLessThan(40);
  });
});

describe('raids', () => {
  it('are not there unless somebody wants them, come by a road, and can be held', () => {
    const g = game(), t = grown(g, HOLLOW, 5), p = g.join('Ann', t.s); g.step(40);
    expect(g.w.raids).toBe(false); expect(startRaid(g.w, t)).toBeNull();
    g.step(20 * 14);
    const raiders = [...g.zone.enemies.values()].filter((e) => e.march?.siege === `raid:${HOLLOW}`);
    expect(raiders.length).toBeGreaterThan(5);
    for (let i = 0; i < 20 * 60 * 4 && t.raid; i++) { g.step(); for (const e of [...g.zone.enemies.values()]) if (e.march?.siege === `raid:${HOLLOW}` && e.state !== 'dead') { e.credit.add(p.id); die(g.zone, e, p.id); } }
    expect(t.raid).toBeNull(); expect(t.s.news[0]!.text).toContain('left without anything');
    expect(t.s.built.some((b) => b.harmed)).toBe(false);
  });
  it('leave something to mend when nobody holds them', () => {
    const g = game(), t = grown(g, HOLLOW, 5); g.join('Ann', { x: t.s.x + 160, z: t.s.z }); g.step(20);
    startRaid(g.w, t); g.step(20 * 13); t.raid!.until = g.zone.now + 100; t.raid!.left = 0; g.step(4);
    expect(t.raid).toBeNull(); expect(t.s.built.some((b) => b.harmed)).toBe(true);
    expect([...g.zone.enemies.values()].filter((e) => e.march?.siege === `raid:${HOLLOW}`)).toEqual([]);
    // Nobody runs the place: its people see to it themselves.
    passTime(g.w, t, 1); expect(t.s.built.some((b) => b.harmed)).toBe(false);
  });
});

describe('a restart', () => {
  it('gives back the same places, deeds and homes', () => {
    const g = game(), t = grown(g, HOLLOW, 5), p = g.join('Ann', t.s, 1e7); known(t, p); g.step(2);
    act(g, p, { k: 'claim', id: HOLLOW }); act(g, p, { k: 'home', id: HOLLOW }); act(g, p, { k: 'build', id: HOLLOW, kind: 'smithy' }); act(g, p, { k: 'tax', id: HOLLOW, pct: 11 });
    const all = takeChanges(g.w, true), kept = JSON.parse(JSON.stringify(all)) as TownChange;
    const h = game({ snapshot: { day: 0, clockMs: 1234, nodes: [], settlements: { ...kept, deeds: [...t.deeds.values()], folk: [...g.w.folk.values()] } } }), u = h.w.all.get(HOLLOW)!;
    expect(u.s).toEqual(t.s);
    expect(u.deeds.get(p.characterId!)).toEqual(t.deeds.get(p.characterId!)); expect(h.w.folk.get(p.characterId!)?.home).toBe(HOLLOW);
    raiseNow(h.w, u); raiseNow(g.w, t);
    expect(JSON.stringify(u.layout!.structures)).toBe(JSON.stringify(t.layout!.structures));
    // And the land has not suggested the same place twice.
    expect([...h.w.all.keys()].filter((id) => id === HOLLOW)).toHaveLength(1); expect(waterAt(u.s.x, u.s.z)).toBeNull();
  });
  it('finds in every save where the lots of a town lie, though nobody has been near it', () => {
    const g = game(), t = g.w.all.get('sunscar_founding_2')!; forceStage(g.w, t, 5); t.s.built = [...t.s.built.filter((b) => b.kind !== 'inn' && b.kind !== 'smithy'), { kind: 'inn', lot: 'm.1' }, { kind: 'smithy', lot: 'm.2' }];
    g.saves.length = 0; for (let i = 0; i < 3000 && !g.saves.some((s) => s.change.towns.some((q) => q.id === t.s.id && q.lay)); i++) g.step(); const kept = JSON.parse(JSON.stringify(g.saves.flatMap((s) => s.change.towns).findLast((q) => q.id === t.s.id))) as typeof t.s, lots = planOf(t.s).lots;
    for (const b of [...kept.built, ...kept.works]) { const l = lots.find((q) => q.name === b.lot); expect(kept.lay![b.lot]).toEqual(l ? [Math.round(l.x), Math.round(l.z)] : undefined); } expect(kept.lay!['m.1']).toBeDefined();
    // What has been built since goes into the next save of it.
    t.s.works = [{ kind: 'chapel', lot: 'm.3', left: 9e6, whole: 9e6 }]; const later = takeChanges(g.w, true).towns.find((q) => q.id === t.s.id)!; expect(later.lay!['m.3']).toBeDefined();
  });
});
