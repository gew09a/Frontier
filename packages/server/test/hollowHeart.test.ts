import { afterEach, describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMY_ABILITIES, SANDBOX, buildNav, forPlayers, groundOf, navField, wayLength, type ClassId } from '@frontier/shared';
import { applyAura } from '../src/sim/combat/auras.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { interact } from '../src/world/interact.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { perform } from '../src/world/instances/script.ts';
import { partyCommand } from '../src/world/party/parties.ts';

/** The Hollow Heart as a server plays it: the way from the crack to the heart, and in every room the one thing that is only there. */
const YARD = { ...SANDBOX, spawns: [] }, HEART = DUNGEONS.hollow_heart;
let world: World;
const run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { each?.(); tickWorld(world, world.now + 50); } };
const life = (p: PlayerEntity): DungeonLife => zoneOf(world, p).dungeon!;
function enter(n: number, classId: ClassId = 'warrior'): PlayerEntity[] {
  world = createWorld([YARD], 3, 1000);
  const all = Array.from({ length: n }, (_, i) => { const p = spawnPlayer(world.startZone, `P${i}`, classId); setLevel(world.startZone, p, 20); recalcStats(p); p.hp = p.stats.maxHp; return p; });
  for (const p of all.slice(1)) { partyCommand(world, all[0]!, { k: 'invite', name: p.name }); partyCommand(world, p, { k: 'accept' }); }
  for (const p of all) movePlayer(world, p, 'hollow_heart');
  run(100);
  // Everybody ordinary out of the way: they have tests enough elsewhere.
  for (const r of life(all[0]!).packs.values()) for (const id of r.alive) life(all[0]!).zone.enemies.get(id)!.hp = 1;
  return all;
}
const put = (p: PlayerEntity, x: number, z: number): void => teleportPlayer(zoneOf(world, p), p, x, z, 0);
const bossOf = (l: DungeonLife, id: string): EnemyEntity => l.zone.enemies.get(l.bosses.get(id)!.entity!)!;
const strike = (p: PlayerEntity, e: EnemyEntity, share: number): void => { damage(zoneOf(world, p), { ...snapshotAttacker(p), crit: 0, power: 0 }, e, { base: e.stats.maxHp * share, coeff: 0, school: 'arcane', abil: null, kind: 'direct', sure: true }); };
/** Everything he does by himself would only be in the way. */
const quiet = (e: EnemyEntity): void => { e.def = { ...e.def, abilities: [], auto: { ...e.def.auto, range: 0 } }; };
const use = (p: PlayerEntity, id: string): void => { const f = HEART.fixtures.find((q) => q.id === id)!, l = life(p); put(p, f.x + Math.sin(f.yaw) * 1.2, f.z + Math.cos(f.yaw) * 1.2); run(100); interact(l.zone, p, l.fixtures.get(id)!.id, world.now); run(f.ms + 300); };
/** Beats it down whatever it does; of two, both by turns. */
function fell(p: PlayerEntity, id: string): void {
  const l = life(p), r = l.bosses.get(id)!, e = bossOf(l, id);
  p.god = true;
  put(p, e.move.x + 2, e.move.z);
  for (let i = 0; i < 1200 && r.state !== 'down'; i++) {
    for (const a of [...r.adds]) { const x = l.zone.enemies.get(a); if (x && x.state !== 'dead') strike(p, x, 1); }
    strike(p, e, 1 / 25);
    const two = r.twin.id === null ? undefined : l.zone.enemies.get(r.twin.id);
    if (two && two.state !== 'dead') strike(p, two, 1 / 25);
    run(50);
  }
  expect(r.state, id).toBe('down');
  p.god = false; p.hp = p.stats.maxHp;
}
/** Into the fight with one of them, who does nothing but what the test asks for. */
function facing(id: string, n = 1): { p: PlayerEntity; all: PlayerEntity[]; l: DungeonLife; e: EnemyEntity } {
  const all = enter(n), p = all[0]!, l = life(p), e = bossOf(l, id);
  quiet(e);
  const two = l.bosses.get(id)!.twin.id; if (two !== null) quiet(l.zone.enemies.get(two)!);
  for (const q of all) { q.god = true; put(q, e.move.x + 2.5, e.move.z); }
  strike(p, e, 0.001); run(200);
  expect(l.bosses.get(id)!.state).toBe('fight');
  return { p, all, l, e };
}
afterEach(() => { world = undefined as unknown as World; });

describe('from the crack to the heart', () => {
  it('every boss falls, every way opens in its turn, and in the end the tree is quiet', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), from = HEART.checkpoints[0]!;
    const reaches = (x: number, z: number): boolean => wayLength(navField(buildNav(l.zone.collision, groundOf('hollow_heart').inside, 0.5, true), x, z, 900), from.x, from.z) < Infinity;
    const at = (id: string): boolean => { const b = HEART.bosses.find((q) => q.id === id)!; return reaches(b.x, b.z); };
    const order = ['ames', 'vat', 'deathwatch', 'stayed', 'subtenant'];
    const open = (): string[] => order.filter(at);
    expect(open()).toEqual(['ames']);
    fell(p, 'ames'); run(1000);
    expect(open()).toEqual(['ames', 'vat']);
    fell(p, 'vat'); run(1000);
    p.god = true;
    expect(at('deathwatch'), 'the resin has not been let out yet').toBe(false);
    use(p, 'spigot'); run(10_000);
    expect(open()).toEqual(['ames', 'vat', 'deathwatch']);
    fell(p, 'deathwatch'); run(1000);
    expect(open()).toEqual(['ames', 'vat', 'deathwatch', 'stayed']);
    fell(p, 'stayed'); run(1000);
    expect(open()).toEqual(order);
    expect(l.fixtures.has('small_light')).toBe(false);
    fell(p, 'subtenant'); run(1000);
    expect(l.endedAt).not.toBeNull();
    for (const id of ['small_light', 'knothole', 'chest_hoard']) expect(l.fixtures.has(id), id).toBe(true);
  });
});

describe('Ames: a wheel beside every tap', () => {
  it('shuts the jet that comes out of it, and no other', () => {
    const { p, l } = facing('ames');
    perform(l, [{ t: 'hazard', runs: ['n', 's'].map((k) => ({ hazard: 'spout', at: `tap_${k}`, turns: 0.03, seconds: [30, 30, 30], warnMs: 500 })) }], l.bosses.get('ames')!);
    run(100);
    expect(l.hazards.map((h) => h.from).filter((m) => m === 'tap_n' || m === 'tap_s')).toEqual(['tap_n', 'tap_s']);
    p.outbox.length = 0;
    use(p, 'wheel_n');
    expect(l.hazards.some((h) => h.from === 'tap_n')).toBe(false);
    expect(l.hazards.some((h) => h.from === 'tap_s')).toBe(true);
    use(p, 'wheel_s');
    expect(l.hazards.some((h) => h.from === 'tap_s'), 'and it can be done again and again').toBe(false);
  });
});

describe('the Vat: it keeps people', () => {
  it('whoever is swallowed goes with it, and comes free by blows', () => {
    const { p, l, e } = facing('vat', 2), r = l.bosses.get('vat')!;
    p.god = false; p.hp = p.stats.maxHp;
    applyAura(l.zone, p, 'swallowed', snapshotAttacker(e), world.now); run(150);
    expect(r.carry?.who).toBe(p.id);
    expect(e.casting?.def.id).toBe('e_keep');
    strike(p, e, 0.08); run(150);
    expect(r.carry, 'enough blows and it lets go').toBeNull();
    expect(p.activeAuras.some((a) => a.def.id === 'swallowed')).toBe(false);
    expect(p.state).not.toBe('dead');
  });
});

describe('the Two Who Stayed', () => {
  it('one alone does not count: he gets up again until both are down', () => {
    const { p, l, e } = facing('stayed'), r = l.bosses.get('stayed')!, two = l.zone.enemies.get(r.twin.id!)!;
    strike(p, e, 2);
    expect(e.hp).toBe(1);
    run(forPlayers(HEART.bosses.find((b) => b.id === 'stayed')!.twin!.withinMs, 1) + 500);
    expect(e.hp / e.stats.maxHp).toBeGreaterThan(0.2);
    expect(r.state).toBe('fight');
    strike(p, e, 2); run(1000); strike(p, two, 2); run(200);
    expect(r.state).toBe('down');
  });
});

describe('the Subtenant: on somebody else\'s light', () => {
  const lit = (): ReturnType<typeof facing> => { const f = facing('subtenant'); f.e.hp = f.e.stats.maxHp * 0.6; run(400); return f; };
  const borrowed = (e: EnemyEntity): boolean => e.activeAuras.some((a) => a.def.id === 'borrowed_light');
  it('halves what it takes while a piece of amber is lit, and no longer', () => {
    const { p, l, e } = lit(), adds = [...l.bosses.get('subtenant')!.adds].map((id) => l.zone.enemies.get(id)!);
    expect(adds.map((a) => a.def.id)).toEqual(['lit_amber', 'lit_amber']);
    expect(borrowed(e)).toBe(true);
    const cost = (): number => { const was = e.hp; strike(p, e, 0.01); return was - e.hp; };
    const dear = cost();
    strike(p, adds[0]!, 2); run(200);
    expect(borrowed(e), 'one is still burning').toBe(true);
    strike(p, adds[1]!, 2); run(200);
    expect(borrowed(e)).toBe(false);
    expect(cost() / dear).toBeCloseTo(2, 1);
  });
  it('the lease is up everywhere but beside the one piece it has forgotten', () => {
    const { p, l, e } = facing('subtenant'), m = HEART.marks.amber_e!;
    p.god = false;
    const after = (x: number, z: number): number => {
      e.casting = null; p.hp = p.stats.maxHp; put(p, x, z);
      perform(l, [{ t: 'warn', abil: 'e_lease_is_up', at: ['amber_e'] }], l.bosses.get('subtenant')!);
      run(ENEMY_ABILITIES.e_lease_is_up!.castMs + 300);
      return p.hp / p.stats.maxHp;
    };
    expect(after(m.x - 2.5, m.z)).toBeGreaterThan(0.97);
    const caught = after(m.x - 9, m.z);
    expect(caught).toBeLessThan(0.6);
    expect(caught, 'once is dear, not the end').toBeGreaterThan(0);
  });
});

describe('the Great Deathwatch: twelve', () => {
  it('the dust rises from the floor, chokes whoever stays down in it, and lies down again', () => {
    const { p, l, e } = facing('deathwatch');
    p.god = false; p.hp = p.stats.maxHp;
    const act = HEART.bosses.find((b) => b.id === 'deathwatch')!.phases[1]!.every!.flatMap((x) => x.do).find((a) => a.t === 'flood')!;
    put(p, -47, 4);
    perform(l, [act], l.bosses.get('deathwatch')!);
    run(200);
    expect(e.casting?.def.id).toBe('e_twelve');
    // Alone one has a little longer to get up onto something.
    run(ENEMY_ABILITIES.e_twelve!.castMs + 1100);
    expect(p.hp / p.stats.maxHp).toBeLessThan(0.7);
    expect(p.activeAuras.some((a) => a.def.id === 'dust_choked')).toBe(true);
  });
});
