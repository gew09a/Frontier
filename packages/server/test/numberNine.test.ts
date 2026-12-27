import { describe, expect, it } from 'vitest';
import { ENEMY_ABILITIES, INPUT_DT, createMoveState, dungeonZone, liftHeight, stepMovement, type HazardRun } from '@frontier/shared';
import { createDungeonCollision } from '../../client/src/game/party/dungeonCollision.ts';
import { applyAura } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { PlayerEntity } from '../src/sim/entities.ts';
import { enqueueCommands } from '../src/sim/control.ts';
import { placeInCopy, rememberPlace } from '../src/world/instances/copies.ts';
import { sendLift } from '../src/world/instances/lifts.ts';
import { perform } from '../src/world/instances/script.ts';
import { hallOf } from './hall.ts';

/** Griffon Shaft as a server plays it: a cage that goes up with people in it, bells, bad air, and wind that carries. */
const { def: NINE, run, life, put, strike, use, fell, facing, enter, left, has, world } = hallOf('griffon_shaft', 25), PIT = -4, TOP = 9;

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
    put(p, 0, -24); use(p, 'cord_high'); run(5300); expect(l.lifts.cage!.level).toBe('pit');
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
    const [p] = enter(1) as [PlayerEntity], l = life(p), here = createDungeonCollision(dungeonZone(NINE), () => world().now), all = l.zone.collision;
    const tell = (): void => { here.apply({ id: 'griffon_shaft', size: 1, startedAt: 0, endedAt: null, open: [...l.open], pools: {}, lifts: l.lifts, used: [], bosses: {}, checkpoint: 'adit' }); };
    const a = createMoveState(-1, -13, 0, all), b = createMoveState(-1, -13, 0, here.world);
    let air = 0;
    for (const to of ['top', 'pit'] as const) {
      sendLift(l, 'cage', to, 6); tell();
      for (let i = 0; i < 130; i++) {
        run(50); tell();
        for (let k = 0; k < 3; k++) { const c = { seq: i * 3 + k, mx: i % 40 < 20 ? 0.3 * Math.cos(i) : 0, mz: i % 40 < 20 ? 0.3 * Math.sin(i) : 0, yaw: 0, jump: i % 50 === 33 && k === 0 }; stepMovement(a, c, 6, all); stepMovement(b, c, 6, here.world); if (!a.grounded) air++; }
        expect(b).toEqual(a);
        if (a.grounded) expect(a.y).toBeCloseTo(liftHeight(l.lifts.cage!, world().now), 6);
      }
    }
    // In the air because of the jumps, and not because the floor went away under his feet.
    expect(air * INPUT_DT).toBeLessThan(6 * 1.1);
  });
  it('whoever goes in the middle of a ride comes back to where the cage is by then', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p);
    p.characterId = 'somebody';
    sendLift(l, 'cage', 'top', 9); put(p, 1, -15); run(4000);
    rememberPlace(world(), l.zone, p); run(8000);
    const back = placeInCopy(world(), 'somebody')!;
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
    run(ENEMY_ABILITIES.e_one_bell!.castMs + 300, () => { enqueueCommands(q.control, [1, 2, 3].map(() => [++seq, 1, 0, 0, 0] as const), world().now); });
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
    expect(has(q, 'bad_air')).toBe(true);
    // It has moved on: whoever stays where it was stands in it.
    run(3500);
    expect(left(p)).toBeLessThan(1);
  });
  it('a cloth over it, and it thinks that it is night; the cord has to be hung up again first', () => {
    const { p, l, e } = facing('canary');
    p.god = true;
    use(p, 'cloth_w');
    expect(has(e, 'thinks_it_is_night')).toBe(true);
    run(7000);
    expect(has(e, 'thinks_it_is_night')).toBe(false);
    use(p, 'cloth_w');
    expect(has(e, 'thinks_it_is_night'), 'not yet').toBe(false);
    run(32_000); use(p, 'cloth_w');
    expect(l.bosses.get('canary')!.state).toBe('fight');
    expect(has(e, 'thinks_it_is_night')).toBe(true);
  });
  it('the wind takes one up and holds one there, alike on both sides, and what comes over the top goes by below', () => {
    const { p, all, l } = facing('mother_of_nine', 2), q = all[1]!, v = NINE.vents!.find((x) => x.id === 'vent_w')!, ground = 24, here = createDungeonCollision(dungeonZone(NINE), () => world().now);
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
    applyAura(l.zone, p, 'taken_up', snapshotAttacker(e), world().now); run(150);
    expect(r.carry?.who).toBe(p.id);
    strike(p, e, 0.08); run(150);
    expect(r.carry).toBeNull();
  });
});
