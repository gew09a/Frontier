import { afterEach, describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMY_ABILITIES, NOBODY_HOLDS, NOBODY_MENDS, SANDBOX, dungeonScale, enemyStats, groundOf, navField, trapPhase, wayLength, buildNav, type ClassId, type ServerMsg } from '@frontier/shared';
import { damage } from '../src/sim/combat/damage.ts';
import { applyAura } from '../src/sim/combat/auras.ts';
import { die, respawn } from '../src/sim/combat/death.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { removeEntity } from '../src/sim/zone.ts';
import { interact } from '../src/world/interact.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { startHazards } from '../src/world/instances/hazards.ts';
import { forceCast } from '../src/world/instances/script.ts';
import { partyCommand } from '../src/world/party/parties.ts';

/** The Drowned Abbey as a server plays it: strength, bosses, seals, water, levers, and what moves across rooms. */
const YARD = { ...SANDBOX, spawns: [] }, ABBEY = DUNGEONS.drowned_abbey;
let world: World;
const run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { each?.(); tickWorld(world, world.now + 50); } };
const life = (p: PlayerEntity): DungeonLife => zoneOf(world, p).dungeon!;
function enter(n: number, classId: ClassId = 'warrior', level = 12): PlayerEntity[] {
  world = createWorld([YARD], 3, 1000);
  const all = Array.from({ length: n }, (_, i) => { const p = spawnPlayer(world.startZone, `P${i}`, classId); setLevel(world.startZone, p, level); recalcStats(p); p.hp = p.stats.maxHp; return p; });
  for (const p of all.slice(1)) { partyCommand(world, all[0]!, { k: 'invite', name: p.name }); partyCommand(world, p, { k: 'accept' }); }
  for (const p of all) movePlayer(world, p, 'drowned_abbey');
  run(100);
  return all;
}
const put = (p: PlayerEntity, x: number, z: number): void => teleportPlayer(zoneOf(world, p), p, x, z, 0);
const boss = (l: DungeonLife, id: string): EnemyEntity => l.zone.enemies.get(l.bosses.get(id)!.entity!)!;
const strike = (p: PlayerEntity, e: EnemyEntity, amount: number): void => { damage(zoneOf(world, p), { ...snapshotAttacker(p), crit: 0, power: 0 }, e, { base: amount * 3, coeff: 0, school: 'arcane', abil: null, kind: 'direct' }); };
/** Beats it down whatever it does. */
function fell(p: PlayerEntity, id: string): void {
  const l = life(p), def = ABBEY.bosses.find((b) => b.id === id)!, e = boss(l, id);
  p.god = true;
  put(p, def.x + 2.5, def.z + 2.5);
  for (let i = 0; i < 900 && l.bosses.get(id)!.state !== 'down'; i++) { for (const a of [...l.bosses.get(id)!.adds]) { const x = l.zone.enemies.get(a); if (x && x.state !== 'dead') strike(p, x, 1e5); } strike(p, e, e.stats.maxHp / 60); run(50); }
  expect(l.bosses.get(id)!.state, id).toBe('down');
  p.god = false;
}
const use = (p: PlayerEntity, id: string): void => { const f = ABBEY.fixtures.find((q) => q.id === id)!, l = life(p); put(p, f.x + Math.sin(f.yaw) * 1.2, f.z + Math.cos(f.yaw) * 1.2); run(100); interact(l.zone, p, l.fixtures.get(id)!.id, world.now); run(f.ms + 300); };
const said = (p: PlayerEntity): string[] => p.outbox.splice(0).flatMap((m: ServerMsg) => (m.t === 'notice' ? [m.text] : []));
afterEach(() => { world = undefined as unknown as World; });

describe('strength follows the number of players', () => {
  it('at the door, and when somebody leaves, but never in the middle of a fight', () => {
    const [a, b, c] = enter(3) as [PlayerEntity, PlayerEntity, PlayerEntity], l = life(a), e = boss(l, 'gudgeon'), alone = enemyStats(e.def, e.level);
    run(3000);
    expect(l.size).toBe(3);
    expect(e.stats.maxHp).toBe(Math.round(alone.maxHp * dungeonScale(3, e.def.rank).health));
    // Touched: it stays what it is until the fight is over.
    put(a, e.move.x + 3, e.move.z); strike(a, e, 10); run(200);
    movePlayer(world, c, 'sandbox'); run(6000, () => { a.hp = a.stats.maxHp; b.hp = b.stats.maxHp; });
    // By now the doors are shut, and whoever stood about in the porch has been fetched.
    expect(l.zone.collision.height(b.move.x, b.move.z)).toBeLessThan(0);
    expect(l.size).toBe(2);
    // Three who have learnt nothing yet: nobody holds, nobody mends.
    expect(e.stats.maxHp).toBe(Math.round(alone.maxHp * dungeonScale(3, e.def.rank, NOBODY_HOLDS | NOBODY_MENDS).health));
    put(a, 0, 66); put(b, 0, 66);
    run(16_000);
    expect(l.bosses.get('gudgeon')!.state).toBe('up');
    expect(e.stats.maxHp).toBe(Math.round(alone.maxHp * dungeonScale(2, e.def.rank).health));
    expect(e.hp).toBe(e.stats.maxHp);
  });
});

describe('from the porch to the bell', () => {
  it('every boss falls, every way opens, and in the end it is over', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p);
    // Everybody ordinary out of the way: this is about doors.
    for (const r of l.packs.values()) for (const id of r.alive) { const e = l.zone.enemies.get(id)!; e.hp = 1; }
    const reaches = (x: number, z: number): boolean => wayLength(navField(buildNav(l.zone.collision, groundOf('drowned_abbey').inside, 0.5, true), x, z, 700), 0, 66) < Infinity;
    const at = (id: string): boolean => { const b = ABBEY.bosses.find((q) => q.id === id)!; return reaches(b.x, b.z); };
    expect(at('gudgeon')).toBe(true); expect(at('scrivener')).toBe(false);
    fell(p, 'gudgeon'); run(1000);
    expect(at('scrivener')).toBe(true); expect(at('precentor')).toBe(false);
    fell(p, 'scrivener'); run(1000);
    expect(at('precentor')).toBe(true); expect(reaches(-37, 20)).toBe(false);
    fell(p, 'precentor'); run(1000);
    p.god = true;
    use(p, 'great_bar'); use(p, 'wheel_crypt'); run(8000);
    expect(reaches(-38, -30)).toBe(true); expect(at('abbot')).toBe(false);
    use(p, 'wheel_bell'); run(12_000);
    expect(at('abbot')).toBe(true);
    expect(l.fixtures.has('way_up')).toBe(false);
    fell(p, 'abbot'); run(1000);
    expect(l.endedAt).not.toBeNull();
    expect(l.fixtures.has('way_up')).toBe(true);
    expect(p.self.xp + p.level * 1e5).toBeGreaterThan(12e5);
    const back = l.fixtures.get('way_up')!;
    put(p, back.move.x, back.move.z + 1); run(9000);
    interact(l.zone, p, back.id, world.now); run(300);
    expect(p.zoneId).toBe('sandbox');
  }, 60_000);

  it.each(['gudgeon', 'scrivener', 'precentor', 'cellarer', 'abbot'])('%s kills whoever just stands there', (id) => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), def = ABBEY.bosses.find((b) => b.id === id)!;
    if (def.waits) { l.inRoom('undercroft', true); run(300); }
    put(p, def.x + 3, def.z + 3); strike(p, boss(l, id), 5);
    let ms = 0;
    for (; ms < 150_000 && p.state !== 'dead'; ms += 50) { p.self.auto = false; run(50); }
    expect(p.state).toBe('dead');
    // Bare as he is, two mistakes are the end of him. One is not (docs/danger.md).
    expect(ms).toBeGreaterThan(4000);
  }, 30_000);

  it('shuts the doors behind a fight, and opens them when it is lost', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), def = ABBEY.bosses.find((b) => b.id === 'gudgeon')!;
    expect(def.seals!.every((g) => l.open.has(g))).toBe(true);
    p.god = true;
    put(p, def.x + 3, def.z + 3); strike(p, boss(l, 'gudgeon'), 50);
    run(6500);
    expect(def.seals!.every((g) => !l.open.has(g))).toBe(true);
    expect(boss(l, 'gudgeon').hp).toBeLessThan(boss(l, 'gudgeon').stats.maxHp);
    p.god = false;
    p.hp = 1;
    run(20_000);
    expect(p.state).toBe('dead');
    expect(l.bosses.get('gudgeon')!.state).toBe('up');
    expect(def.seals!.every((g) => l.open.has(g))).toBe(true);
    expect(boss(l, 'gudgeon').hp).toBe(boss(l, 'gudgeon').stats.maxHp);
  });
});

describe('what the building does', () => {
  it('levers work once, chests for everybody once, and what needs something says so', () => {
    const [a, b] = enter(2) as [PlayerEntity, PlayerEntity], l = life(a);
    a.god = b.god = true;
    said(a);
    use(a, 'chest_choir');
    expect(said(a).join()).toContain('plate');
    expect(l.emptied.get('chest_choir')?.size ?? 0).toBe(0);
    // Its owners first, together.
    for (const id of l.packs.get('rest_west')!.alive) { const e = l.zone.enemies.get(id)!; put(a, e.move.x + 2, e.move.z); put(b, e.move.x + 2, e.move.z); strike(b, e, e.hp / 6); strike(a, e, 1e5); }
    const coins = a.inv.coins;
    use(a, 'chest_tombs');
    expect(a.inv.coins).toBeGreaterThan(coins);
    const now = a.inv.coins;
    use(a, 'chest_tombs');
    expect(a.inv.coins).toBe(now);
    const before = b.inv.coins;
    use(b, 'chest_tombs');
    expect(b.inv.coins).toBeGreaterThan(before);
  });

  it('packs come together', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), pack = [...l.packs.values()].find((q) => q.alive.size > 2 && !q.def.path)!, ids = [...pack.alive], first = l.zone.enemies.get(ids[0]!)!;
    p.god = true;
    put(p, first.move.x + 1.5, first.move.z + 1.5); strike(p, first, 1);
    run(2500);
    for (const id of ids) expect(l.zone.enemies.get(id)!.state).toBe('combat');
  });

  it('the river hits whoever has wet feet, and nobody on dry stone', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), g = groundOf('drowned_abbey'), hits = (x: number, z: number): number => {
      const e = boss(l, 'gudgeon');
      p.god = false; p.hp = p.stats.maxHp;
      put(p, x, z);
      l.pools.cloister!.alarm = undefined as never; delete l.pools.cloister!.alarm;
      strike(p, e, 1);
      let worst = 0, hp = p.hp;
      // It gets there by itself once the fight has gone on for a while.
      for (let t = 0; t < 45_000; t += 50) { put(p, x, z); p.hp = hp = p.stats.maxHp; run(50); if (l.pools.cloister!.alarm && world.now >= l.pools.cloister!.alarm[1] - 60) worst = Math.max(worst, (hp - p.hp) / hp); }
      return worst;
    };
    // The patrol of the cloister comes by here, and between it and the boss a man without clothes does not live to see the river rise.
    for (const q of l.packs.values()) for (const id of [...q.alive]) removeEntity(l.zone, id);
    expect(g.height(36, 34)).toBeGreaterThan(-0.14);
    expect(hits(27, 26)).toBeGreaterThan(0.12);
  }, 60_000);

  it('the toll passes under whoever is in the air', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), run1 = l.bosses.get('gudgeon')!, e = boss(l, 'gudgeon');
    p.god = false;
    put(p, 6, 60);
    const lost = (air: boolean): number => {
      p.hp = p.stats.maxHp;
      startHazards(l, run1, e, [{ hazard: 'toll', at: 'porch_test', seconds: 2, warnMs: 100 }]);
      run(2600, () => { p.move.y = groundOf('drowned_abbey').height(p.move.x, p.move.z) + (air ? 1 : 0); p.move.vy = 0; p.move.grounded = !air; });
      return p.stats.maxHp - p.hp;
    };
    (ABBEY.marks as Record<string, { x: number; z: number }>).porch_test = { x: 1, z: 60 };
    try { expect(lost(false)).toBeGreaterThan(20); expect(lost(true)).toBeLessThan(5); } finally { delete (ABBEY.marks as Record<string, unknown>).porch_test; }
  });

  it('pressure jets keep time, and stop when the sluice is open', () => {
    const t = ABBEY.traps[0]!, phases = Array.from({ length: 90 }, (_, i) => trapPhase(t, i * 50));
    expect(phases.filter((q) => q.on).length * 50).toBeGreaterThanOrEqual(t.onMs - 50);
    expect(phases.some((q) => !q.on && !q.warn)).toBe(true);
    const [p] = enter(1) as [PlayerEntity], l = life(p), mid = { x: t.x + Math.sin(t.yaw) * 2.2, z: t.z + Math.cos(t.yaw) * 2.2 };
    put(p, mid.x, mid.z);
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
    const [p, friend] = enter(n, 'warrior', 14) as [PlayerEntity, PlayerEntity | undefined], l = life(p), def = ABBEY.bosses.find((b) => b.id === 'precentor')!, e = boss(l, 'precentor');
    for (const q of l.packs.values()) for (const id of [...q.alive]) removeEntity(l.zone, id);
    p.god = true; if (friend) friend.god = true;
    put(p, def.x + 2.5, def.z); if (friend) put(friend, def.x - 2.5, def.z);
    strike(p, e, 1); if (friend) strike(friend, e, 1);
    // The doors are shut by then.
    run(6500);
    expect(l.bosses.get('precentor')!.sealed).not.toBeNull();
    p.god = false;
    applyAura(l.zone, e, aura, snapshotAttacker(p), world.now);
    while (e.casting === null || e.casting.end - world.now < 900) { forceCast(l, e, ENEMY_ABILITIES.e_hymn!); run(50); }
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
    e.threat.entries.set(p.id, 50); l.bosses.get('precentor')!.going = { x: 0, z: 14, yaw: 0, until: world.now + 60_000 };
    run(9000);
    expect(l.bosses.get('precentor')!.state).toBe('up');
  });
});
