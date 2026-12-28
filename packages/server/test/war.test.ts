import { beforeAll, describe, expect, it } from 'vitest';
import { ARRIVAL_PROTECTION_MS, CONTINENT, FRONTIER, HOLDS, HOLD_RULES, KILN, askedAt, emptyGear, holdBuilt, holdDef, holdLayout, gripOn, holdsOf, levelsNear, regionAt, type HoldId, type ServerMsg } from '@frontier/shared';
import type { LoadedCharacter } from '../src/db/state.ts';
import { die } from '../src/sim/combat/death.ts';
import { enqueueCommands } from '../src/sim/control.ts';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, spawnCharacter, spawnPlayer, tickWorld, type World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';
import { interact } from '../src/world/interact.ts';
import { installRealLand } from '../src/world/land.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';
import { countDeed } from '../src/world/settlements/towns.ts';
import { arrivedLongAgo, sendParty } from '../src/world/war/columns.ts';
import { holdSpawn } from '../src/world/war/life.ts';
import { EMPTY_QUESTS } from '../src/world/types.ts';
import { NO_TALES } from '../src/world/vale/tales.ts';
import { pointAt } from '../src/world/war/ways.ts';
import { marchNow, runWar } from '../src/world/war/run.ts';
import type { MarchRecord, War, WarChange } from '../src/world/war/types.ts';
import { clockOf, freeHold, loseHold, ownerIn, rateAt, saveWar } from '../src/world/war/war.ts';

beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);

interface Game { world: World; zone: Zone; w: War; saves: WarChange[]; step(ticks?: number): void; join(name: string, at: { x: number; z: number }, level?: number): PlayerEntity }
function game(snapshot: Parameters<typeof createWorld>[3] = {}, seed = 7): Game {
  const saves: WarChange[] = [], store = { load: () => Promise.resolve(null), save: () => {}, count: () => {}, saveWar: (c: WarChange) => { saves.push(c); } };
  const world = createWorld([FRONTIER, CONTINENT], seed, 0, { start: 'continent', store, ...snapshot }), zone = world.zones.get('continent')!;
  let now = 0;
  return {
    world, zone, w: zone.war!, saves,
    step(n = 1) { for (let i = 0; i < n; i++) tickWorld(world, now += 50); },
    join(name, at, level = 12) { const p = spawnPlayer(zone, name, 'warrior'); p.level = level; p.god = true; teleportPlayer(zone, p, at.x, at.z); return p; },
  };
}
const said = (p: PlayerEntity): string => p.outbox.filter((m) => m.t === 'notice').map((m) => (m as Extract<ServerMsg, { t: 'notice' }>).text).join('\n');
const garrison = (g: Game, id: HoldId): EnemyEntity[] => [...g.zone.enemies.values()].filter((e) => e.state !== 'dead' && holdSpawn(e.slot?.spawn)?.hold === id);
const fireOf = (g: Game, id: HoldId): NpcEntity | undefined => [...g.zone.npcs.values()].find((e) => e.hold?.hold === id && e.hold.job === 'fire');
const slay = (g: Game, p: PlayerEntity, e: EnemyEntity): void => { e.credit.add(p.id); die(g.zone, e, p.id); };
const until = (g: Game, ok: () => boolean, ticks: number, every = 20): boolean => { for (let t = 0; t < ticks; t += every) { if (ok()) return true; g.step(every); } return ok(); };
/** As if they had been here for a while. */
const settled = (p: PlayerEntity): void => { arrivedLongAgo(p); };
const PEN = 'pennygate';
const holdSpotOutside = (d: { x: number; z: number }): { x: number; z: number } => ({ x: d.x + 14, z: d.z + 6 });

describe('a hold', () => {
  it('stands there with soldiers in it, and falls when its captain and its fire do', () => {
    const g = game(), d = holdDef(PEN)!, p = g.join('Ann', { x: d.x + 14, z: d.z + 6 });
    expect([...g.w.holds.values()].every((h) => h.s.owner === 'host')).toBe(true);
    expect(until(g, () => garrison(g, PEN).length > 3, 600)).toBe(true);
    const men = garrison(g, PEN), captain = men.find((e) => holdSpawn(e.slot?.spawn)?.captain)!, fire = fireOf(g, PEN)!;
    expect(captain).toBeDefined(); expect(fire).toBeDefined(); expect(men.every((e) => e.def.id.startsWith('host:'))).toBe(true);
    // Nothing wild between the tents.
    expect([...g.zone.enemies.values()].filter((e) => !e.def.id.startsWith('host:') && Math.hypot(e.home.x - d.x, e.home.z - d.z) < d.r)).toEqual([]);
    teleportPlayer(g.zone, p, fire.move.x + 1.6, fire.move.z); p.outbox.length = 0;
    interact(g.zone, p, fire.id, g.zone.now);
    expect(said(p)).toContain('on their feet');
    slay(g, p, captain); p.outbox.length = 0;
    interact(g.zone, p, fire.id, g.zone.now);
    expect(said(p)).toContain('nobody');
    for (const e of garrison(g, PEN)) slay(g, p, e);
    expect(g.w.holds.get(PEN)!.s.held).toBeGreaterThan(0.6);
    const coins = p.inv.coins, xp = p.self.xp + p.level * 1e6;
    g.step(2); p.outbox.length = 0;
    interact(g.zone, p, fire.id, g.zone.now);
    expect(p.casting?.def.id).toBe('use_host_fire');
    expect(until(g, () => g.w.holds.get(PEN)!.s.owner === 'free', 200, 5)).toBe(true);
    expect(p.inv.coins).toBeGreaterThan(coins); expect(p.self.xp + p.level * 1e6).toBeGreaterThan(xp);
    g.step(3);
    // At once: other people, other walls, and everybody hears of it.
    expect(fireOf(g, PEN)).toBeUndefined();
    const folk = [...g.zone.npcs.values()].filter((e) => e.hold?.hold === PEN && e.hold.job !== 'prisoner');
    expect(folk.length).toBeGreaterThanOrEqual(3); expect(folk.some((e) => e.hold!.job === 'warden')).toBe(true);
    expect(p.outbox.some((m) => m.t === 'war' && m.holds.some((h) => h.id === PEN && h.owner === 'free'))).toBe(true);
    expect(said(p)).toContain('Pennygate is free');
    expect(gripOn('hollowdown', ownerIn(g.w))).toBeLessThan(1);
    expect(g.saves.some((s) => s.holds.some((h) => h.id === PEN && h.owner === 'free' && h.backAt !== null))).toBe(true);
    g.step(200);
    expect(garrison(g, PEN)).toEqual([]);
  }, 120_000);

  it('bumps into the same walls on both sides, at any strength and whoever has it', () => {
    for (const id of [PEN, 'fort_ledger', 'sodden_row', 'lambing_beacon', 'tallow_keep']) for (const owner of ['host', 'free'] as const) for (const s of [0, 1, 3] as const) {
      const d = holdDef(id)!, a = JSON.stringify(holdBuilt(holdLayout(d, owner, s))), b = JSON.stringify(holdBuilt(holdLayout({ ...d }, owner, s)));
      expect(a).toBe(b); expect(holdBuilt(holdLayout(d, owner, s)).colliders.length).toBeGreaterThan(3);
    }
  });
});

describe('the Host', () => {
  it('comes back, and nobody has to be there for it', () => {
    const g = game(), h = g.w.holds.get('wool_gate')!;
    freeHold(g.w, 'wool_gate', null);
    const wait = h.backAt! - clockOf(g.w);
    expect(wait).toBeGreaterThan(HOLD_RULES.toll.back * 60_000 * 0.7); expect(wait).toBeLessThan(HOLD_RULES.toll.back * 60_000 * 1.3);
    // Cut off, they have to come from the stronghold: later.
    freeHold(g.w, 'palisade_nine', null);
    expect(h.backAt! - clockOf(g.w)).toBeGreaterThan(wait * 1.5);
    expect(marchNow(g.w, 'wool_gate')).toBeNull();
    g.step(25);
    const c = g.w.columns.find((q) => q.party?.to === h)!;
    expect(c.from).toBe('tallow_keep'); expect(c.men.length).toBeGreaterThan(2); expect(h.backAt).toBeNull();
    // On through the fort that is free as well, and it takes as long as it takes.
    expect(c.way.length).toBeGreaterThan(900);
    expect(until(g, () => !g.w.columns.includes(c), 20 * 60 * 25, 200)).toBe(true);
    expect(h.s.owner === 'host' || h.tries === 1).toBe(true);
    expect(marchNow(g.w, PEN)).toContain('Free it first');
  }, 120_000);

  it('is seen marching, storms the place, and loses if somebody stands in the way', () => {
    const g = game(), d = holdDef(PEN)!, h = g.w.holds.get(PEN)!, p = g.join('Bo', { x: d.x + 55, z: d.z + 45 });
    freeHold(g.w, PEN, null); g.step(30);
    const c = sendParty(g.w, 'fort_ledger', PEN, 3)!;
    c.s = c.way.length - 60; c.i = 0;
    expect(until(g, () => c.real !== null, 200)).toBe(true);
    const men = [...c.real!.ids].map((id) => g.zone.enemies.get(id)!), at = men.map((e) => ({ x: e.move.x, z: e.move.z }));
    expect(men.length).toBe(c.men.length); expect(men.every((e) => e.level === d.level)).toBe(true);
    g.step(100);
    expect(men.some((e, i) => Math.hypot(e.move.x - at[i]!.x, e.move.z - at[i]!.z) > 5)).toBe(true);
    // Nobody lifts a hand: the place is theirs in a few minutes.
    expect(until(g, () => h.s.owner === 'host' || h.tries > 0, 20 * 300, 40)).toBe(true);
    if (h.s.owner === 'host') expect(said(p)).toContain('taken Pennygate back'); else expect(said(p)).toContain('has held');
    // And once more, with somebody who minds.
    if (h.s.owner === 'host') freeHold(g.w, PEN, null);
    teleportPlayer(g.zone, p, d.x + 8, d.z + 3); g.step(10);
    const again = sendParty(g.w, 'fort_ledger', PEN, 3)!, tries = h.tries;
    again.s = again.way.length - 80; again.i = 0;
    expect(until(g, () => again.real !== null, 200)).toBe(true);
    for (const id of again.real!.ids) slay(g, p, g.zone.enemies.get(id)!);
    g.step(25);
    expect(h.s.owner).toBe('free'); expect(h.tries).toBe(tries + 1); expect(h.backAt).not.toBeNull(); expect(g.w.columns.includes(again)).toBe(false);
  }, 180_000);

  it('has patrols and wagons on its roads, only as long as both ends are its own', () => {
    const g = game(), roads = g.w.columns.filter((c) => !c.party);
    expect(roads.length).toBeGreaterThan(120); expect(roads.filter((c) => c.kind === 'wagon').length).toBeGreaterThan(roads.length * 0.2);
    const c = roads.find((q) => q.kind === 'patrol' && holdDef(q.to)!.region === 'hollowdown' && Math.hypot(q.x, q.z) > 0)!, p = g.join('Cil', { x: c.x + 62, z: c.z + 20 });
    // Nobody comes round the corner in the first minute after one has arrived.
    g.step(20 * 50); expect(c.real).toBeNull();
    g.step(20 * 14); teleportPlayer(g.zone, p, p.move.x, p.move.z);
    { const d = Math.hypot(c.x - p.move.x, c.z - p.move.z); if (d > 110) for (let k = 0; k < 40 && Math.hypot(c.x - p.move.x, c.z - p.move.z) > 90; k++) { p.move.x += (c.x - p.move.x) * (45 / d); p.move.z += (c.z - p.move.z) * (45 / d); g.step(20); } }
    expect(until(g, () => c.real !== null, 200)).toBe(true);
    const men = [...c.real!.ids].map((id) => g.zone.enemies.get(id)!);
    expect(men.every((e) => e.march?.patrol)).toBe(true);
    const from = c.s; g.step(200); expect(Math.abs(c.s - from)).toBeGreaterThan(8); expect(Math.abs(c.s - from)).toBeLessThan(40);
    // Nobody near any more: a number again, that goes on.
    teleportPlayer(g.zone, p, c.x + 600, c.z); g.step(40);
    expect(c.real).toBeNull(); expect(men.every((e) => !g.zone.enemies.has(e.id))).toBe(true);
    teleportPlayer(g.zone, p, c.x + 20, c.z); settled(p); expect(until(g, () => c.real !== null, 200)).toBe(true);
    for (const id of [...c.real!.ids]) slay(g, p, g.zone.enemies.get(id)!);
    g.step(25); expect(c.real).toBeNull(); expect(c.goneUntil).toBeGreaterThan(clockOf(g.w));
    const wagon = roads.find((q) => q.kind === 'wagon' && holdDef(q.to)!.region === 'hollowdown' && q !== c)!;
    teleportPlayer(g.zone, p, wagon.x + 62, wagon.z + 20); settled(p); expect(until(g, () => wagon.real !== null, 200)).toBe(true);
    const cart = g.zone.npcs.get(wagon.real!.cart!)!; let driven = 0;
    // The way it has gone, not how far it has got: at the end of its road it turns round.
    for (let k = 0; k < 12; k++) { const { x, z } = cart.move; g.step(10); driven += Math.hypot(cart.move.x - x, cart.move.z - z); }
    expect(driven).toBeGreaterThan(4);
    teleportPlayer(g.zone, p, cart.move.x + 1.5, cart.move.z); interact(g.zone, p, cart.id, g.zone.now); expect(said(p)).toContain('escort');
    for (const id of [...wagon.real!.ids]) slay(g, p, g.zone.enemies.get(id)!);
    g.step(25); teleportPlayer(g.zone, p, cart.move.x + 2, cart.move.z); g.step(2);
    const coins = p.inv.coins; interact(g.zone, p, cart.id, g.zone.now); g.step(80); expect(p.inv.coins).toBeGreaterThan(coins);
  }, 120_000);

  it('a patrol is at most one level above the place it walks past, whoever has sent it', () => {
    const g = game(); let seen = 0;
    for (const c of g.w.columns.filter((q) => q.kind === 'patrol' && !q.party && holdDef(q.to)!.kind === 'stronghold' && holdDef(q.to)!.level < 33)) {
      const way = holdDef(c.to)!; let at: { x: number; z: number; i: number } | null = null, s = 0;
      for (; s < c.way.length && !at; s += 12) { const q = { ...pointAt(c.way, s) }; if (regionAt(q.x, q.z) === way.region && (levelsNear(q.x, q.z)?.[1] ?? 99) + 1 < way.level - 2) at = q; }
      if (!at || seen > 2) continue;
      Object.assign(c, { s, x: at.x, z: at.z, i: at.i, restUntil: 0 });
      const p = g.join(`Fay${seen}`, { x: at.x + 40, z: at.z }); settled(p);
      if (!until(g, () => c.real !== null, 400)) continue;
      const men = [...c.real!.ids].map((id) => g.zone.enemies.get(id)!), most = Math.max(...[0, 1].map((k) => levelsNear(men[k % men.length]!.move.x, men[k % men.length]!.move.z)?.[1] ?? 0));
      expect(Math.max(...men.map((e) => e.level)), c.id).toBeLessThanOrEqual(most + 1); expect(men[0]!.level, c.id).toBeLessThan(way.level - 2); seen++;
    }
    expect(seen).toBeGreaterThan(0);
  }, 120_000);

  it('nor does anybody on the road bring the strength of his own country over the border', () => {
    const g = game(), most = (q: { x: number; z: number }): number => (levelsNear(q.x, q.z)?.[1] ?? 99) + 1; let seen = 0;
    for (const c of g.w.columns.filter((q) => !q.party && holdDef(q.to)!.level > 40)) {
      // On the far side, a stone's throw from where people half as strong are sent about.
      let s = 0, on: { x: number; z: number } | null = null;
      for (let t = 120; t < c.way.length - 120 && !on; t += 12) { const here = { ...pointAt(c.way, t) }; for (const d of [-96, 96]) { const q = { ...pointAt(c.way, t + d) }; if (regionAt(here.x, here.z) === holdDef(c.to)!.region && regionAt(q.x, q.z) !== holdDef(c.to)!.region && most(q) < most(here) - 10) { on = q; s = t; } } }
      if (!on || seen > 1) continue;
      const at = { ...pointAt(c.way, s) }; Object.assign(c, { s, x: at.x, z: at.z, i: at.i, restUntil: 0 });
      const p = g.join(`Bor${seen}`, { x: on.x, z: on.z }); settled(p);
      if (!until(g, () => c.real !== null, 400)) continue;
      expect(Math.max(...[...c.real!.ids].map((id) => g.zone.enemies.get(id)!.level)), c.id).toBeLessThanOrEqual(most(on)); seen++;
    }
    expect(seen).toBeGreaterThan(0);
  }, 120_000);

  it('starves where its supply is cut, and recovers where it is not', () => {
    const g = game(), cut = g.w.holds.get('thistle_levy')!, fed = g.w.holds.get('stinking_vats')!;
    fed.s = { ...fed.s, strength: 0 };
    freeHold(g.w, 'palisade_nine', null); g.w.holds.get('palisade_nine')!.backAt = null;
    g.w.clock = null; g.w.clockMs += 31 * 60_000; g.step(25);
    expect(cut.s.strength).toBe(1); expect(fed.s.strength).toBe(1);
    g.w.clockMs += 31 * 60_000; g.step(25);
    expect(cut.s.strength).toBe(1); expect(fed.s.strength).toBe(2);
  }, 60_000);
});

describe('what comes of it', () => {
  it('no settlement begins at a founding site before the camp there is gone; then it takes the place over', () => {
    const g = game(), h = g.w.holds.get('rams_loss')!, site = h.def.site!, t = g.zone.towns!.all.get(site)!, p = g.join('Dora', { x: h.def.x + 60, z: h.def.z });
    p.characterId = '00000000-0000-4000-8000-000000000001';
    for (let i = 0; i < 40; i++) countDeed(g.zone, p, 'kill', { x: h.def.x + 60, z: h.def.z - 40 }, 11);
    expect(t.s.stage).toBe(0); expect(t.s.xp).toBe(0); expect(said(p)).toContain('Ram\'s Loss');
    freeHold(g.w, 'rams_loss', p);
    // Freeing it is worth a fire of one's own.
    expect(t.s.stage).toBeGreaterThanOrEqual(1);
    g.step(60);
    expect(h.layout).toBeNull(); expect(loseHold(g.w, 'rams_loss')).toBe(false); expect(marchNow(g.w, 'rams_loss')).toContain('live there');
  }, 60_000);

  it('makes the goods of a country cheaper, one gate after the other', () => {
    const g = game(), rate = (): number => rateAt(g.zone, -2200, 1500);
    expect(rate()).toBe(1);
    freeHold(g.w, PEN, null); expect(rate()).toBe(0.98);
    freeHold(g.w, 'tallow_keep', null); expect(rate()).toBe(0.98);
    freeHold(g.w, 'cold_shears', null); expect(rate()).toBe(0.9);
    expect(rateAt(g.zone, -2869, 760)).toBe(1); expect(askedAt(250, 0.9)).toBe(225); expect(askedAt(1, 0.9)).toBe(1);
    // The Host sends for its strongholds from the Kiln, and that takes days.
    expect(g.w.holds.get('tallow_keep')!.backAt! - clockOf(g.w)).toBeGreaterThan(30 * 3_600_000);
  }, 60_000);

  it('does not kill whoever comes back into the middle of it before they can see anything', () => {
    const g = game(), d = holdDef(PEN)!, l = holdSpotOutside(d);
    const c: LoadedCharacter = {
      id: 'c', name: 'Asta', classId: 'mage', lease: 'l', version: 1, rewards: [],
      state: { level: 8, xp: 0, zone: 'continent', at: { ...l, yaw: 1 }, hp: 60, resource: 50, inv: { bag: [], gear: emptyGear(), total: {}, coins: 0, goods: {} }, bank: [], quests: EMPTY_QUESTS, tales: NO_TALES, skills: null, seen: [], ways: [], finds: {}, crafts: { trades: {}, now: [], made: [], taken: {} }, talents: {}, bar: null, claimed: [] },
    };
    const { player: p } = spawnCharacter(g.world, c);
    expect(Math.hypot(p.move.x - l.x, p.move.z - l.z)).toBeLessThan(4);
    // The country takes its time to load, and the garrison does not wait for it.
    g.step(ARRIVAL_PROTECTION_MS / 50 - 100);
    expect([p.state === 'dead', p.hp >= 60]).toEqual([false, true]);
    expect(garrison(g, PEN).filter((e) => Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z) < 25).length).toBeGreaterThan(0);
    // The first step ends it, three seconds later.
    enqueueCommands(p.control, [[1, 1, 0, 0, 0]], g.zone.now); g.step(2);
    expect(p.auras.find((a) => a.id === 'spawn_shield')!.end).toBeLessThanOrEqual(g.zone.now + 3000);
    expect(until(g, () => p.state === 'dead', 1200)).toBe(true);
  }, 60_000);

  it('is the same world after a restart, down to who is on the road', () => {
    const g = game();
    freeHold(g.w, PEN, null); freeHold(g.w, 'fort_ledger', null);
    const c = sendParty(g.w, 'cold_shears', PEN, 2)!; g.step(400);
    saveWar(g.w, true);
    const rows = new Map(g.saves.flatMap((s) => s.holds).map((h) => [h.id, h])), marches = [...g.saves].reverse().find((s) => s.marches)!.marches as MarchRecord[];
    expect(rows.size).toBeLessThan(8); expect(marches.map((m) => m.id)).toEqual([c.id]);
    const clockMs = g.w.clock!(), again = game({ snapshot: { day: 1, clockMs, nodes: [], war: { holds: [...rows.values()], marches } } as never });
    expect(again.w.holds.get(PEN)!.s).toEqual(g.w.holds.get(PEN)!.s); expect(again.w.holds.get('fort_ledger')!.backAt).toBe(g.w.holds.get('fort_ledger')!.backAt);
    const d = again.w.columns.find((q) => q.party)!;
    expect(d.id).toBe(c.id); expect(d.men).toEqual(c.men); expect(Math.abs(d.s - c.s)).toBeLessThan(2); expect(d.s).toBeGreaterThan(30);
    expect([...again.w.holds.values()].filter((h) => h.s.owner === 'free').length).toBe(2);
  }, 60_000);

  it('costs next to nothing with nobody near', () => {
    const g = game(); g.join('Eve', { x: 0, z: -3900 }); g.step(400);
    for (const h of HOLDS.filter((q) => q.kind !== 'kiln').slice(0, 60)) freeHold(g.w, h.id, null);
    for (const h of holdsOf('hollowdown').slice(0, 6)) sendParty(g.w, KILN, h.id, 3);
    const n = 1200; let ms = 0;
    for (let i = 0; i < n; i++) { const a = performance.now(); runOnly(g); ms += performance.now() - a; }
    console.log(`war: ${(ms / n).toFixed(4)} ms a tick, ${g.w.columns.length} columns`);
    expect(ms / n).toBeLessThan(1);
  }, 120_000);
});
function runOnly(g: Game): void { g.zone.tick++; g.zone.now += 50; runWar(g.zone); }
