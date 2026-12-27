import { afterEach, describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMY_ABILITIES, INPUT_DT, SANDBOX, createMoveState, dungeonZone, liftHeight, stepMovement, type ClassId, type HazardRun } from '@frontier/shared';
import { createDungeonCollision } from '../../client/src/game/party/dungeonCollision.ts';
import { applyAura } from '../src/sim/combat/auras.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { recalcStats, setLevel } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { enqueueCommands } from '../src/sim/control.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { createWorld, movePlayer, spawnPlayer, tickWorld, zoneOf, type World } from '../src/sim/world.ts';
import { interact } from '../src/world/interact.ts';
import { placeInCopy, rememberPlace } from '../src/world/instances/copies.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { sendLift } from '../src/world/instances/lifts.ts';
import { perform } from '../src/world/instances/script.ts';
import { partyCommand } from '../src/world/party/parties.ts';

/** Griffon Shaft as a server plays it: a cage that goes up with people in it, bells, bad air, and wind that carries. */
const YARD = { ...SANDBOX, spawns: [] }, NINE = DUNGEONS.griffon_shaft, PIT = -4, TOP = 9;
let world: World;
const run = (ms: number, each?: () => void): void => { for (let t = 0; t < ms; t += 50) { each?.(); tickWorld(world, world.now + 50); } };
const life = (p: PlayerEntity): DungeonLife => zoneOf(world, p).dungeon!;
function enter(n: number, classId: ClassId = 'warrior'): PlayerEntity[] {
  world = createWorld([YARD], 3, 1000);
  const all = Array.from({ length: n }, (_, i) => { const p = spawnPlayer(world.startZone, `P${i}`, classId); setLevel(world.startZone, p, 25); recalcStats(p); p.hp = p.stats.maxHp; return p; });
  for (const p of all.slice(1)) { partyCommand(world, all[0]!, { k: 'invite', name: p.name }); partyCommand(world, p, { k: 'accept' }); }
  for (const p of all) movePlayer(world, p, 'griffon_shaft');
  run(100);
  for (const r of life(all[0]!).packs.values()) for (const id of r.alive) life(all[0]!).zone.enemies.get(id)!.hp = 1;
  return all;
}
const put = (p: PlayerEntity, x: number, z: number): void => teleportPlayer(zoneOf(world, p), p, x, z, 0);
const bossOf = (l: DungeonLife, id: string): EnemyEntity => l.zone.enemies.get(l.bosses.get(id)!.entity!)!;
const strike = (p: PlayerEntity, e: EnemyEntity, share: number): void => { damage(zoneOf(world, p), { ...snapshotAttacker(p), crit: 0, power: 0 }, e, { base: e.stats.maxHp * share, coeff: 0, school: 'arcane', abil: null, kind: 'direct', sure: true }); };
const quiet = (e: EnemyEntity): void => { e.def = { ...e.def, abilities: [], auto: { ...e.def.auto, range: 0 } }; };
const use = (p: PlayerEntity, id: string): void => { const f = NINE.fixtures.find((q) => q.id === id)!, l = life(p); put(p, f.x + Math.sin(f.yaw) * 1.2, f.z + Math.cos(f.yaw) * 1.2); run(100); interact(l.zone, p, l.fixtures.get(id)!.id, world.now); run(f.ms + 200); };
function fell(p: PlayerEntity, id: string): void {
  const l = life(p), r = l.bosses.get(id)!, e = bossOf(l, id);
  p.god = true; put(p, e.move.x + 2, e.move.z);
  for (let i = 0; i < 1600 && r.state !== 'down'; i++) {
    for (const a of [...r.adds]) { const x = l.zone.enemies.get(a); if (x && x.state !== 'dead') strike(p, x, 1); }
    strike(p, e, 1 / 25); run(50);
  }
  expect(r.state, id).toBe('down');
  p.god = false; p.hp = p.stats.maxHp;
}
/** Into the fight with one of them, who does nothing but what the test asks for, and has no calendar of his own. */
function facing(id: string, n = 1): { p: PlayerEntity; all: PlayerEntity[]; l: DungeonLife; e: EnemyEntity } {
  const all = enter(n), p = all[0]!, l = life(p), e = bossOf(l, id);
  quiet(e);
  for (const q of all) { q.god = true; put(q, e.move.x + 3, e.move.z); }
  strike(p, e, 0.001); run(200);
  expect(l.bosses.get(id)!.state).toBe('fight');
  l.bosses.get(id)!.again = l.bosses.get(id)!.again.map(() => Infinity);
  for (const q of all) { q.god = false; q.hp = q.stats.maxHp; }
  return { p, all, l, e };
}
const left = (p: PlayerEntity): number => p.hp / p.stats.maxHp;
afterEach(() => { world = undefined as unknown as World; });

describe('the cage', () => {
  it('stays below as long as the Cageman stands, and then takes up whoever gets in', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p);
    p.god = true;
    use(p, 'cord_low'); run(8000);
    expect(l.lifts.cage!.level).toBe('pit');
    fell(p, 'cageman'); run(3000);
    p.god = true;
    use(p, 'cord_low');
    expect(l.open.has('cage_front')).toBe(true);
    put(p, 0, -14); run(5500);
    expect(l.open.has('cage_front'), 'the gate shuts as it leaves').toBe(false);
    let last = p.move.y;
    run(8000, () => { expect(p.move.y).toBeGreaterThanOrEqual(last - 1e-6); last = p.move.y; });
    run(1500);
    expect(p.move.y).toBeCloseTo(TOP, 2);
    expect([l.open.has('cage_front'), l.open.has('cage_back')]).toEqual([false, true]);
    expect(l.point.id).toBe('landing');
    // And the other way, and it comes when it is called from where it is not.
    put(p, 0, -24); use(p, 'cord_low'.replace('low', 'high')); run(5300); expect(l.lifts.cage!.level).toBe('pit');
    run(10_000);
    expect([l.open.has('cage_front'), l.open.has('cage_back')]).toEqual([true, false]);
    use(p, 'cord_high'); run(9500);
    expect(l.lifts.cage!.level, 'called from above, it only comes').toBe('top');
  });
  it('the walls of the shaft hold on the way: nobody gets out between two floors', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p);
    sendLift(l, 'cage', 'top', 9);
    const m = createMoveState(0, -14.5, 0, l.zone.collision);
    for (let i = 0; i < 80; i++) { run(50); for (const [mx, mz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) if (i % 80 < 80) { const q = { ...m, x: m.x, z: m.z }; for (let k = 0; k < 40; k++) stepMovement(q, { seq: k, mx, mz, yaw: 0, jump: k % 9 === 0 }, 7, l.zone.collision); expect(Math.abs(q.x)).toBeLessThan(4.5); expect(Math.abs(q.z + 14.5)).toBeLessThan(4.7); } stepMovement(m, { seq: i, mx: 0, mz: 0, yaw: 0, jump: false }, 7, l.zone.collision); }
  });
  it('server and client carry alike, walking, standing and jumping, up and down', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), here = createDungeonCollision(dungeonZone(NINE), () => world.now), all = l.zone.collision;
    const tell = (): void => { here.apply({ id: 'griffon_shaft', size: 1, startedAt: 0, endedAt: null, open: [...l.open], pools: {}, lifts: l.lifts, used: [], bosses: {}, checkpoint: 'adit' }); };
    const a = createMoveState(-1, -13, 0, all), b = createMoveState(-1, -13, 0, here.world);
    let air = 0;
    for (const to of ['top', 'pit'] as const) {
      sendLift(l, 'cage', to, 6); tell();
      for (let i = 0; i < 130; i++) {
        run(50); tell();
        for (let k = 0; k < 3; k++) { const c = { seq: i * 3 + k, mx: i % 40 < 20 ? 0.3 * Math.cos(i) : 0, mz: i % 40 < 20 ? 0.3 * Math.sin(i) : 0, yaw: 0, jump: i % 50 === 33 && k === 0 }; stepMovement(a, c, 6, all); stepMovement(b, c, 6, here.world); if (!a.grounded) air++; }
        expect(b).toEqual(a);
        if (a.grounded) expect(a.y).toBeCloseTo(liftHeight(l.lifts.cage!, world.now), 6);
      }
    }
    // In the air because of the jumps, and not because the floor went away under his feet.
    expect(air * INPUT_DT).toBeLessThan(6 * 1.1);
  });
  it('whoever goes in the middle of a ride comes back to where the cage is by then', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p);
    p.characterId = 'somebody';
    sendLift(l, 'cage', 'top', 9); put(p, 1, -15); run(4000);
    rememberPlace(world, l.zone, p); run(8000);
    const back = placeInCopy(world, 'somebody')!;
    expect(back.zone).toBe(l.zone);
    expect([back.at.x, back.at.z]).toEqual([1, -15]);
    expect(l.zone.collision.height(back.at.x, back.at.z)).toBe(TOP);
    expect(l.open.has('cage_back'), 'and gets out').toBe(true);
  });
});

describe('the Cageman and his bells', () => {
  it('one bell: whoever moves in the last moment of it is struck, and whoever stands is not', () => {
    const { p, all, l } = facing('cageman', 2), q = all[1]!;
    let seq = 0;
    put(p, 10, 4); put(q, -10, 4);
    perform(l, [{ t: 'still', abil: 'e_one_bell' }], l.bosses.get('cageman')!);
    run(ENEMY_ABILITIES.e_one_bell!.castMs + 300, () => { enqueueCommands(q.control, [1, 2, 3].map(() => [++seq, 1, 0, 0, 0] as const), world.now); });
    expect(left(p)).toBe(1);
    expect(left(q)).toBeLessThan(0.8);
    expect(left(q), 'once').toBeGreaterThan(0.3);
  });
  it('three bells: the water comes, and whoever is in the cage hangs over it', () => {
    const { p, all, l } = facing('cageman', 2), q = all[1]!, three = NINE.bosses.find((b) => b.id === 'cageman')!.phases[1]!.enter!;
    put(p, 0, -14); put(q, 12, 6);
    perform(l, three, l.bosses.get('cageman')!);
    run(5000);
    expect(l.open.has('cage_front')).toBe(false);
    run(1200);
    expect(p.move.y).toBeGreaterThan(PIT + 1);
    expect(left(p)).toBe(1);
    expect(left(q)).toBeLessThan(0.75);
    run(5000);
    expect(p.move.y).toBeCloseTo(PIT, 2);
    expect(l.open.has('cage_front')).toBe(true);
  });
  it('a fight that ends in the middle of it leaves the cage where it was', () => {
    const { p, l, e } = facing('cageman');
    sendLift(l, 'cage', 'drawn', 1); run(1500);
    p.god = true; e.threat.entries.clear(); put(p, 0, 70); run(9000);
    expect(l.bosses.get('cageman')!.state).toBe('up');
    expect(l.lifts.cage!.level).toBe('pit');
    expect(l.open.has('cage_front')).toBe(true);
  });
});

describe('the Load, the Canary, and whoever lives at the top', () => {
  const runs = (r: Partial<HazardRun> & { hazard: string; at: string }): HazardRun[] => [{ seconds: 0.5, warnMs: 3000, ...r }];
  it('a prop hammered in again keeps its quarter of the roof', () => {
    const { p, l } = facing('the_load');
    p.god = true;
    perform(l, [{ t: 'hazard', runs: [...runs({ hazard: 'roof_down', at: 'roof_nw' }), ...runs({ hazard: 'roof_down', at: 'roof_se' })] }], l.bosses.get('the_load')!); run(100);
    use(p, 'prop_nw');
    expect(l.hazards.map((h) => h.from)).toEqual(['roof_se']);
  });
  it('the air is good where the note is, and nowhere else in the room', () => {
    const { p, all, l } = facing('canary', 2), q = all[1]!, m = NINE.marks.perch_nw!;
    put(p, m.x, m.z); put(q, NINE.marks.perch_se!.x, NINE.marks.perch_se!.z);
    perform(l, [{ t: 'hazard', runs: runs({ hazard: 'no_air', at: 'perch_nw', to: 'perch_ne', seconds: 8, warnMs: 200 }) }], l.bosses.get('canary')!);
    run(2000);
    expect(left(p)).toBe(1);
    const after = left(q);
    expect(after).toBeLessThan(0.8);
    expect(q.activeAuras.some((a) => a.def.id === 'bad_air')).toBe(true);
    // It has moved on: whoever stays where it was stands in it.
    run(3500);
    expect(left(p)).toBeLessThan(1);
  });
  it('a cloth over it, and it thinks that it is night; the cord has to be hung up again first', () => {
    const { p, l, e } = facing('canary');
    p.god = true;
    use(p, 'cloth_w');
    expect(e.activeAuras.some((a) => a.def.id === 'thinks_it_is_night')).toBe(true);
    run(7000);
    expect(e.activeAuras.some((a) => a.def.id === 'thinks_it_is_night')).toBe(false);
    use(p, 'cloth_w');
    expect(e.activeAuras.some((a) => a.def.id === 'thinks_it_is_night'), 'not yet').toBe(false);
    run(32_000); use(p, 'cloth_w');
    expect(l.bosses.get('canary')!.state).toBe('fight');
    expect(e.activeAuras.some((a) => a.def.id === 'thinks_it_is_night')).toBe(true);
  });
  it('the wind takes one up and holds one there, alike on both sides, and what comes over the top goes by below', () => {
    const { p, all, l } = facing('mother_of_nine', 2), q = all[1]!, v = NINE.vents!.find((x) => x.id === 'vent_w')!, ground = 24, here = createDungeonCollision(dungeonZone(NINE), () => world.now);
    const a = createMoveState(v.x, v.z, 0, l.zone.collision), b = createMoveState(v.x, v.z, 0, here.world);
    let high = 0, low = Infinity;
    for (let i = 0; i < 240; i++) { const c = { seq: i, mx: 0, mz: 0, yaw: 0, jump: false }; stepMovement(a, c, 6, l.zone.collision); stepMovement(b, c, 6, here.world); if (i > 90) { high = Math.max(high, a.y - ground); low = Math.min(low, a.y - ground); } }
    expect(b).toEqual(a);
    expect(low).toBeGreaterThan(v.high - 1.4); expect(high).toBeLessThan(v.high + 1.6);
    // Steering out of it, he comes down beside it.
    for (let i = 0; i < 90; i++) stepMovement(a, { seq: i, mx: 1, mz: 0, yaw: 0, jump: false }, 6, l.zone.collision);
    expect(a.grounded).toBe(true); expect(a.y).toBeCloseTo(ground, 2);
    put(p, v.x, v.z); put(q, v.x + 6, v.z);
    perform(l, [{ t: 'hazard', runs: runs({ hazard: 'the_gale', at: 'gale_w', to: 'gale_e', seconds: 5, warnMs: 200 }) }], l.bosses.get('mother_of_nine')!);
    run(6000, () => { p.move.y = ground + v.high; p.move.grounded = false; });
    expect(left(p)).toBe(1);
    expect(left(q)).toBeLessThan(0.75);
  });
  it('she takes somebody up, and lets go of him if she is hurt enough', () => {
    const { p, l, e } = facing('mother_of_nine', 2), r = l.bosses.get('mother_of_nine')!;
    applyAura(l.zone, p, 'taken_up', snapshotAttacker(e), world.now); run(150);
    expect(r.carry?.who).toBe(p.id);
    strike(p, e, 0.08); run(150);
    expect(r.carry).toBeNull();
  });
});
