import { afterEach, describe, expect, it } from 'vitest';
import { ENEMY_ABILITIES, NOBODY_HOLDS, NOBODY_MENDS, buildNav, dungeonScale, enemyStats, navField, onSheet, poolLevel, trapPhase, wayLength, type ServerMsg } from '@frontier/shared';
import { applyAura } from '../src/sim/combat/auras.ts';
import { die, respawn } from '../src/sim/combat/death.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { movePlayer } from '../src/sim/world.ts';
import { removeEntity } from '../src/sim/zone.ts';
import { interact } from '../src/world/interact.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { whoIs } from '../src/world/party/parties.ts';
import { startHazards } from '../src/world/instances/hazards.ts';
import { forceCast } from '../src/world/instances/script.ts';
import { ABBEY, HOUSE, ground, house, type House } from './abbeyHouse.ts';

/** The Drowned Abbey as a server plays it: strength, bosses, seals, water, levers, and what moves across rooms. */
let h: House;
const run = (ms: number, each?: () => void): void => h.run(ms, each);
const enter = (...a: Parameters<typeof house>): { all: PlayerEntity[]; p: PlayerEntity; l: DungeonLife } => { h = house(...a); return h; };
const said = (p: PlayerEntity): string[] => p.outbox.splice(0).flatMap((m: ServerMsg) => (m.t === 'notice' ? [m.text] : []));
/** The lie of the place as the doors stand now: does one get from the lodge to there? */
const ways = (): ((to: { x: number; z: number }) => boolean) => { const l = h.l, nav = buildNav(l.zone.collision, ground.inside, 0.5, true); return (to) => wayLength(navField(nav, to.x, to.z, 3000), l.entrance.x, l.entrance.z) < Infinity; };
const at = (id: string): { x: number; z: number } => HOUSE.bosses.find((b) => b.id === id)!;
/** Where in a boss's rooms the floor is lowest, and where one stands with dry feet when the water is up. */
function feetIn(boss: string, over: number): { wet: { x: number; z: number }; dry: { x: number; z: number } } {
  const b = HOUSE.bosses.find((q) => q.id === boss)!, rooms = new Set(b.arena ?? [b.room]); let wet = { x: 0, z: 0, y: Infinity }, dry: { x: number; z: number; off: number } | null = null;
  for (let x = b.x - 24; x <= b.x + 24; x += 0.5) for (let z = b.z - 28; z <= b.z + 34; z += 0.5) {
    if (!rooms.has(ground.roomAt(x, z)?.id ?? '') || !h.l.stands(x, z)) continue;
    const y = h.l.zone.collision.height(x, z), level = [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]].every(([dx, dz]) => Math.abs(h.l.zone.collision.height(x + dx!, z + dz!) - y) < 0.05), off = Math.hypot(x - b.x, z - b.z);
    if (level && y < wet.y) wet = { x, z, y };
    if (level && y > over && (!dry || off < dry.off)) dry = { x, z, off };
  }
  return { wet, dry: dry! };
}
afterEach(() => { h = undefined as unknown as House; });

describe('strength follows the number of players', () => {
  it('at the door, and when somebody leaves, but never in the middle of a fight', () => {
    const { all: [a, b, c], l } = enter(3) as unknown as { all: [PlayerEntity, PlayerEntity, PlayerEntity]; l: DungeonLife }, e = h.boss('gudgeon'), alone = enemyStats(e.def, e.level);
    h.empty(); run(3000);
    expect(l.size).toBe(3);
    expect(e.stats.maxHp).toBe(Math.round(alone.maxHp * dungeonScale(3, e.def.rank).health));
    // Touched: it stays what it is until the fight is over. The other two stand in the street before the gate.
    { const g = ABBEY.gates.find((q) => q.id === 'hythe_gate')!; h.put(b, g.x - 6, g.z); h.put(c, g.x - 7, g.z + 1); } h.put(a, e.move.x + 3, e.move.z); h.strike(a, e, 10); run(200);
    movePlayer(h.world, c, 'sandbox'); run(6000, () => { a.hp = a.stats.maxHp; b.hp = b.stats.maxHp; });
    // By now the doors are shut, and whoever stood about before them has been fetched.
    expect(l.bosses.get('gudgeon')!.arena.has(ground.roomAt(b.move.x, b.move.z)!.id)).toBe(true);
    expect(l.size).toBe(2);
    // Three who have learnt nothing yet: nobody holds, nobody mends.
    expect(e.stats.maxHp).toBe(Math.round(alone.maxHp * dungeonScale(3, e.def.rank, NOBODY_HOLDS | NOBODY_MENDS).health));
    h.put(a, l.entrance.x, l.entrance.z); h.put(b, l.entrance.x, l.entrance.z);
    run(20_000);
    expect(l.bosses.get('gudgeon')!.state).toBe('up');
    expect(e.stats.maxHp).toBe(Math.round(alone.maxHp * dungeonScale(2, e.def.rank).health));
    expect(e.hp).toBe(e.stats.maxHp);
  });
});

describe('from the lodge to the bell', () => {
  it('over the town: every boss falls, every way opens, and in the end it is over', () => {
    const { p, l } = enter(1); h.empty();
    const rows = HOUSE.checkpoints.find((c) => c.id === 'rows')!, bed = HOUSE.checkpoints.find((c) => c.id === 'conduit')!;
    /** Between two strokes: right after one the great door stands open for the choir. */
    const shut = (): void => { for (let i = 0; i < 60 && l.open.has('great_door'); i++) run(500); };
    let to = ways();
    // The harbour is wound open from the toll-house, at the other end of the town and below the vines.
    expect(to(at('gudgeon')), 'the harbour is shut').toBe(false); l.done.add('pack:toll:down'); h.use(p, 'windlass'); run(1000); to = ways();
    expect(to(at('gudgeon'))).toBe(true); for (const id of ['scrivener', 'precentor', 'cellarer', 'abbot']) expect(to(at(id)), id).toBe(false);
    h.fell(p, 'gudgeon'); run(1000); shut(); to = ways();
    expect(to(at('scrivener'))).toBe(true); expect(to(at('precentor')), 'the great door and the night bridge are shut').toBe(false);
    h.fell(p, 'scrivener'); run(1000); to = ways();
    expect(to(at('precentor'))).toBe(true); expect(to(rows)).toBe(false);
    h.fell(p, 'precentor'); run(1000);
    p.god = true; h.use(p, 'great_bar'); to = ways();
    expect(to(rows)).toBe(true); expect(to(at('abbot'))).toBe(false);
    h.use(p, 'wheel_crypt'); run(10_000);
    // Down into the bed of the lake one jumps: from there on it goes only forward.
    const nav = buildNav(l.zone.collision, ground.inside, 0.5, true); const wheel = HOUSE.fixtures.find((f) => f.id === 'wheel_bell')!; expect(wayLength(navField(nav, wheel.x + Math.sin(wheel.yaw) * 1.2, wheel.z + Math.cos(wheel.yaw) * 1.2, 3000), bed.x, bed.z)).toBeLessThan(200);
    h.use(p, 'wheel_bell'); run(14_000);
    expect(wayLength(navField(buildNav(l.zone.collision, ground.inside, 0.5, true), at('abbot').x, at('abbot').z, 3000), bed.x, bed.z)).toBeLessThan(250);
    expect(l.fixtures.has('way_up')).toBe(false);
    h.fell(p, 'abbot'); run(1000);
    expect(l.endedAt).not.toBeNull();
    // The rope out of there comes down when there has been time to look at what one has done.
    h.use(p, 'bell'); run(20_000); expect(l.fixtures.has('way_up'), 'not at once').toBe(false); run(21_000);
    expect(l.fixtures.has('way_up')).toBe(true);
    expect(p.self.xp + p.level * 1e5).toBeGreaterThan(12e5);
    const back = l.fixtures.get('way_up')!;
    h.put(p, back.move.x, back.move.z + 1); run(9000);
    interact(l.zone, p, back.id, h.world.now); run(300);
    expect(p.zoneId).toBe('sandbox');
  }, 120_000);

  it('by way of the wine: the screw holds the hatch for a while, the Cellarer opens the hearth, the choir the great door', () => {
    const { p, l } = enter(1); h.empty(); p.god = true;
    expect(ways()(at('cellarer'))).toBe(false);
    h.use(p, 'screw'); expect(l.open.has('vintner_hatch')).toBe(true); expect(ways()(at('cellarer'))).toBe(true);
    run(101_000); expect(l.open.has('vintner_hatch'), 'and then it falls shut').toBe(false);
    h.use(p, 'screw'); h.room(p, 'casks'); run(110_000); expect(l.open.has('vintner_hatch'), 'whoever has been down there finds it open').toBe(true);
    expect(l.open.has('hearth')).toBe(false); h.fell(p, 'cellarer'); run(1000); expect(l.open.has('hearth')).toBe(true);
    // The great door: open for the choir after every stroke, and shut again behind them.
    let open = 0, shut = 0; run(90_000, () => { if (l.open.has('great_door')) open += 50; else shut += 50; });
    expect(open).toBeGreaterThan(10_000); expect(open).toBeLessThan(14_000); expect(shut).toBeGreaterThan(70_000);
    const forecourt = l.inRoom('forecourt', false)!; expect(ways()(forecourt), 'from the kitchen one gets to the great door').toBe(true); expect(ways()(at('scrivener'))).toBe(true);
  }, 120_000);

  it.each(['gudgeon', 'scrivener', 'precentor', 'cellarer', 'abbot'])('%s kills whoever just stands there', (id) => {
    const { p, l } = enter(1);
    h.empty(); if (id === 'abbot') { h.use(p, 'wheel_bell'); run(16_000); p.hp = p.stats.maxHp; }
    const e = h.boss(id);
    h.put(p, e.move.x + 3, e.move.z + 3); h.strike(p, e, 5);
    let ms = 0;
    for (; ms < 150_000 && p.state !== 'dead'; ms += 50) { p.self.auto = false; run(50); }
    expect(p.state).toBe('dead');
    // Bare as he is, two mistakes are the end of him. One is not (docs/danger.md).
    expect(ms).toBeGreaterThan(4000);
    // He wakes up on ground he can walk on, on this side of whatever has beaten him.
    respawn(l.zone, p); run(300); expect(l.free(p.move.x, p.move.z)).toBe(true); expect(l.bosses.get(id)!.arena.has(ground.roomAt(p.move.x, p.move.z)?.id ?? '')).toBe(false);
  }, 60_000);

  it('shuts the doors behind a fight, and opens them when it is lost', () => {
    const { p, l } = enter(1), def = ABBEY.bosses.find((b) => b.id === 'gudgeon')!;
    h.empty(); l.done.add('pack:toll:down'); h.use(p, 'windlass'); run(500);
    expect(def.seals!.every((g) => l.open.has(g))).toBe(true);
    p.god = true;
    const e = h.boss('gudgeon'); h.put(p, e.move.x + 3, e.move.z + 3); h.strike(p, e, 50);
    run(6500);
    expect(def.seals!.every((g) => !l.open.has(g))).toBe(true);
    expect(e.hp).toBeLessThan(e.stats.maxHp);
    p.god = false;
    p.hp = 1;
    run(20_000);
    expect(p.state).toBe('dead');
    expect(l.bosses.get('gudgeon')!.state).toBe('up');
    expect(def.seals!.every((g) => l.open.has(g))).toBe(true);
    expect(h.boss('gudgeon').hp).toBe(h.boss('gudgeon').stats.maxHp);
  });
});

describe('what the building does', () => {
  it('every lever, chest and page is within reach of somebody who stands on his own feet, and does something', () => {
    const { p, l } = enter(1); h.empty(); p.god = true;
    const wrong: string[] = [];
    for (const f of HOUSE.fixtures) {
      const e = l.fixtures.get(f.id); if (!e) { if (!f.waits) wrong.push(`${f.id}: is not there`); continue; }
      // Somewhere round it there is a place to stand, on the same floor, from which it can be reached.
      let best = Infinity; for (let r = 0.6; r <= 2.6; r += 0.4) for (let a = 0; a < 16; a++) { const x = f.x + Math.sin((a / 16) * 6.283) * r, z = f.z + Math.cos((a / 16) * 6.283) * r; if (l.stands(x, z) && Math.abs(l.zone.collision.height(x, z) - e.move.y) < 1.6) best = Math.min(best, r); }
      if (best > 2.6) wrong.push(`${f.id}: nobody gets near it`);
      // What still waits for something says so, and whatever does not, gives: a chest is emptied, a lever is over.
      if (f.kind === 'exit' || f.kind === 'book' || f.leads) continue;
      // Some do something only while something else goes on (abbeySong.test.ts).
      if (f.during) continue;
      const shut = f.needs !== undefined && !l.done.has(f.needs); h.use(p, f.id);
      if (shut) { if (!said(p).includes(f.else ?? 'Nothing happens.')) wrong.push(`${f.id}: does not say what it waits for`); } else if (!l.used.has(f.id) && !l.emptied.get(whoIs(p))?.has(f.id) && !l.done.has(`use:${f.id}`) && !f.aura) wrong.push(`${f.id}: does nothing`);
    }
    expect(wrong).toEqual([]);
  }, 60_000);

  it('levers work once, chests for everybody once, and what needs something says so', () => {
    const { all: [a, b], l } = enter(2) as unknown as { all: [PlayerEntity, PlayerEntity]; l: DungeonLife };
    a.god = b.god = true;
    said(a);
    h.use(a, 'chest_choir');
    expect(said(a).join()).toContain('plate');
    expect(l.emptied.get('chest_choir')?.size ?? 0).toBe(0);
    // Its owners first, together.
    for (const id of [...l.packs.get('polishers')!.alive]) { const e = l.zone.enemies.get(id)!; h.put(a, e.move.x + 2, e.move.z); h.put(b, e.move.x + 2, e.move.z); h.strike(b, e, e.hp / 6); h.strike(a, e, 1e5); }
    const coins = a.inv.coins;
    h.use(a, 'chest_tombs');
    expect(a.inv.coins).toBeGreaterThan(coins);
    const now = a.inv.coins;
    h.use(a, 'chest_tombs');
    expect(a.inv.coins).toBe(now);
    const before = b.inv.coins;
    h.use(b, 'chest_tombs');
    expect(b.inv.coins).toBeGreaterThan(before);
  });

  it('packs come together', () => {
    const { p, l } = enter(1), pack = [...l.packs.values()].find((q) => q.alive.size > 2 && !q.def.path && !q.def.round && !q.def.sleeps)!, ids = [...pack.alive], first = l.zone.enemies.get(ids[0]!)!;
    p.god = true;
    h.put(p, first.move.x + 1.5, first.move.z + 1.5); h.strike(p, first, 1);
    run(2500);
    for (const id of ids) expect(l.zone.enemies.get(id)!.state).toBe('combat');
  });

  it('the river hits whoever has wet feet, and nobody on dry stone', () => {
    const { p, l } = enter(1), pool = ABBEY.pools.find((q) => q.id === 'hythe')!, { wet, dry } = feetIn('gudgeon', Math.max(...Object.values(pool.levels)) + 0.1);
    // The patrol comes by here, and between it and the boss a man without clothes does not live to see the river rise.
    h.empty();
    const hits = (at: { x: number; z: number }): number => {
      p.god = false; p.hp = p.stats.maxHp; h.put(p, at.x, at.z); h.strike(p, h.boss('gudgeon'), 1);
      let most = 0;
      // Only what the river does is counted: she herself is held at arm's length by a full life in every tick.
      for (let t = 0; t < 50_000; t += 50) { h.put(p, at.x, at.z); p.hp = p.stats.maxHp; const strikes = l.pools.hythe!.alarm?.[1]; run(50); if (strikes && h.world.now >= strikes - 60 && h.world.now <= strikes + 60) most = Math.max(most, 1 - p.hp / p.stats.maxHp); }
      return most;
    };
    expect(hits(wet)).toBeGreaterThan(0.12);
    expect(hits(dry)).toBeLessThan(0.12);
  }, 90_000);

  it('and lets go of the town when she is dead: Low Street and the harbour fall dry', () => {
    const { p, l } = enter(1); h.empty(); h.fell(p, 'gudgeon'); run(16_000);
    for (const id of ['hythe', 'low_street']) expect(poolLevel(l.pools[id]!, h.world.now), id).toBe(ABBEY.pools.find((q) => q.id === id)!.levels.low);
  });

  it('the toll passes under whoever is in the air', () => {
    const { p, l } = enter(1), run1 = l.bosses.get('gudgeon')!, e = h.boss('gudgeon'), her = h.boss('precentor'), marks = l.def.marks as Record<string, { x: number; z: number }>, mid = { x: her.move.x, z: her.move.z };
    p.god = false; h.empty(); removeEntity(l.zone, her.id);
    h.put(p, mid.x + 6, mid.z);
    const lost = (air: boolean): number => {
      p.hp = p.stats.maxHp;
      startHazards(l, run1, e, [{ hazard: 'toll', at: 'nave_test', seconds: 2, warnMs: 100 }]);
      run(2600, () => { p.move.y = l.zone.collision.height(p.move.x, p.move.z) + (air ? 1 : 0); p.move.vy = 0; p.move.grounded = !air; });
      return p.stats.maxHp - p.hp;
    };
    marks.nave_test = mid;
    try { expect(lost(false)).toBeGreaterThan(20); expect(lost(true)).toBeLessThan(5); } finally { delete marks.nave_test; }
  });

  it('pressure jets keep time, and stop when the sluice is open', () => {
    const t = HOUSE.traps[0]!, phases = Array.from({ length: 90 }, (_, i) => trapPhase(t, i * 50));
    expect(phases.filter((q) => q.on).length * 50).toBeGreaterThanOrEqual(t.onMs - 50);
    expect(phases.some((q) => !q.on && !q.warn)).toBe(true);
    const { p, l } = enter(1), mid = { x: t.x + Math.sin(t.yaw) * 2.2, z: t.z + Math.cos(t.yaw) * 2.2 };
    h.empty(); h.put(p, mid.x, mid.z);
    run(5000);
    expect(p.hp).toBeLessThan(p.stats.maxHp);
    l.done.add('use:wheel_bell');
    p.hp = p.stats.maxHp;
    run(9500);
    expect(p.hp).toBe(p.stats.maxHp);
  });
});

describe('whoever has fallen is out of the fight', () => {
  /** Seen in another dungeon: he died in the middle of a long spell of the boss's, was back at the checkpoint before it ended, and what he had left bleeding pulled the boss after him, behind a shut door, for good. */
  const fallen = (n: number, aura: string): { p: PlayerEntity; friend: PlayerEntity | undefined; l: DungeonLife; e: EnemyEntity } => {
    const { all: [p, friend], l } = enter(n, { level: 14 }) as unknown as { all: [PlayerEntity, PlayerEntity | undefined]; l: DungeonLife }, e = h.boss('precentor'), { x, z } = e.move;
    h.empty();
    p.god = true; if (friend) friend.god = true;
    h.put(p, x + 2.5, z); if (friend) h.put(friend, x - 2.5, z);
    h.strike(p, e, 1); if (friend) h.strike(friend, e, 1);
    // The doors are shut by then.
    run(6500);
    expect(l.bosses.get('precentor')!.sealed).not.toBeNull();
    p.god = false;
    applyAura(l.zone, e, aura, snapshotAttacker(p), h.world.now);
    while (e.casting === null || e.casting.end - h.world.now < 900) { forceCast(l, e, ENEMY_ABILITIES.e_hymn!); run(50); }
    die(l.zone, p, e.id); run(100); respawn(l.zone, p);
    return { p, friend, l, e };
  };
  it.each(['gutted', 'poison_arrow'])('alone: the boss goes home, whatever still ticks (%s)', (aura) => {
    const { p, l, e } = fallen(1, aura);
    expect(e.activeAuras.some((a) => a.by.id === p.id)).toBe(false);
    run(9000);
    expect(l.bosses.get('precentor')!.state).toBe('up');
    expect(e.threat.entries.size).toBe(0);
    expect(Math.hypot(e.move.x - e.home.x, e.move.z - e.home.z)).toBeLessThan(1);
    expect(l.open.has('rood_middle')).toBe(true);
  });
  it('with others: it goes on for them, and does not turn after him', () => {
    const { p, friend, l, e } = fallen(2, 'gutted');
    run(4000);
    expect(l.bosses.get('precentor')!.state).toBe('fight');
    expect(e.threat.entries.has(p.id)).toBe(false);
    expect(e.target).toBe(friend!.id);
  });
  it('nobody left inside who could be struck: behind shut doors it is over', () => {
    const { p, l, e } = fallen(1, 'gutted');
    // Somehow it has him on its list again, from out there.
    e.threat.entries.set(p.id, 50); { const out = l.inRoom('crossing', false)!; l.bosses.get('precentor')!.going = { x: out.x, z: out.z, yaw: 0, until: h.world.now + 60_000 }; }
    run(9000);
    expect(l.bosses.get('precentor')!.state).toBe('up');
  });
});
