import { describe, expect, it } from 'vitest';
import { ENEMY_ABILITIES, createMoveState, stepMovement } from '@frontier/shared';
import { applyAura } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { perform } from '../src/world/instances/script.ts';
import { hallOf, type Facing } from './hall.ts';

/** The Old Undercroft as a server plays it: manners above, lamps below, and a room in which nobody remembers why. */
const { def: UNDER, run, life, put, strike, use, fell, facing, enter, reaches, left, has, whole, world } = hallOf('undercroft', 23);
/** Below such a share of his health, so that the act of that moment begins. */
const wear = ({ e }: Facing, share: number): void => { e.hp = e.stats.maxHp * share; run(400); };
const cost = (p: PlayerEntity, e: EnemyEntity): number => { const was = e.hp; strike(p, e, 0.01); return was - e.hp; };
const helpers = ({ l }: Facing, boss: string, of: string): EnemyEntity[] => [...l.bosses.get(boss)!.adds].map((id) => l.zone.enemies.get(id)!).filter((x) => x.def.id === of && x.state !== 'dead');

describe('from the lych door to the board', () => {
  it('every boss falls and every way opens in its turn; the bars wait for nine keys', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), order = ['pym', 'unanimous', 'sear', 'minutes', 'the_chair'];
    const open = (): string[] => order.filter((id) => reaches(p, id));
    expect(open()).toEqual(['pym']);
    fell(p, 'pym'); run(1000);
    expect(open()).toEqual(['pym', 'unanimous']);
    fell(p, 'unanimous'); run(1000);
    p.god = true;
    expect(reaches(p, 'sear'), 'nobody has taken the keys').toBe(false);
    use(p, 'nine_keys');
    expect(open()).toEqual(['pym', 'unanimous', 'sear']);
    expect(l.open.has('niche'), 'one lamp hangs crooked').toBe(false);
    use(p, 'crooked_rack');
    expect(l.open.has('niche')).toBe(true);
    fell(p, 'sear'); run(1000);
    expect(open()).toEqual(['pym', 'unanimous', 'sear', 'minutes']);
    fell(p, 'minutes'); run(1000);
    expect(open()).toEqual(order);
    fell(p, 'the_chair'); run(1000);
    expect(l.endedAt).not.toBeNull();
    for (const id of ['panel', 'chest_board', 'minute_book']) expect(l.fixtures.has(id), id).toBe(true);
  });
});

describe('Candour Pym', () => {
  it('the longer queue pays; two that are alike do not', () => {
    const { all, l } = facing('pym', 3), [a, b, c] = all as [PlayerEntity, PlayerEntity, PlayerEntity], [w, e] = UNDER.pans!;
    const queue = (...xs: number[]): number[] => {
      [a, b, c].forEach((q, i) => { whole(q); put(q, xs[i]!, i === 2 && xs[2] === 0 ? 50 : 38 + i * 2.4); });
      perform(l, [{ t: 'weigh', pans: ['queue_l', 'queue_r'], abil: 'e_two_queues', lands: 'e_wrong_queue' }], l.bosses.get('pym')!);
      run(ENEMY_ABILITIES.e_two_queues!.castMs + ENEMY_ABILITIES.e_wrong_queue!.castMs + 400);
      return [a, b, c].map((q) => Number(left(q) < 0.9));
    };
    expect(queue(w!.x, w!.x, e!.x)).toEqual([1, 1, 0]);
    expect(queue(w!.x, e!.x, 0)).toEqual([0, 0, 0]);
  });
  it('what hangs on a hook is given back when the hook is empty', () => {
    const f = facing('pym'), { p, l, e } = f;
    p.god = true; wear(f, 0.6);
    const hooks = helpers(f, 'pym', 'coat_hook');
    expect(hooks).toHaveLength(1);
    applyAura(l.zone, p, 'hung_up', snapshotAttacker(e), world().now); run(100);
    const less = cost(p, e);
    strike(p, hooks[0]!, 2); run(200);
    expect(has(p, 'hung_up')).toBe(false);
    expect(cost(p, e)).toBeGreaterThanOrEqual(less);
  });
});

describe('the Unanimous', () => {
  it('carries everything until whoever says no has been heard', () => {
    const f = facing('unanimous'), { p, e } = f;
    p.god = true; wear(f, 0.6);
    const no = helpers(f, 'unanimous', 'dissenter');
    expect(no).toHaveLength(2);
    expect(has(e, 'carried_unread')).toBe(true);
    const dear = cost(p, e);
    strike(p, no[0]!, 2); run(200);
    expect(has(e, 'carried_unread'), 'one of them is still at it').toBe(true);
    strike(p, no[1]!, 2); run(200);
    expect(has(e, 'carried_unread')).toBe(false);
    expect(cost(p, e) / dear).toBeCloseTo(1 / 0.55, 1);
  });
  it('a motion goes through its lanes and leaves the others alone', () => {
    const { all, l } = facing('unanimous', 2), [p, q] = all as [PlayerEntity, PlayerEntity], m = UNDER.marks;
    put(p, 66, m.motion_1!.z); put(q, 66, m.motion_3!.z);
    perform(l, [{ t: 'hazard', runs: [3, 4].map((i) => ({ hazard: 'motion', at: `motion_${i}`, to: `passed_${i}`, seconds: 4, warnMs: 500 })) }], l.bosses.get('unanimous')!);
    run(5000);
    expect(left(p)).toBe(1);
    expect(left(q)).toBeLessThan(0.8);
  });
});

describe('Lucan Sear', () => {
  it('nobody is there while the lamps are out, until the one with the snuffer is stopped', () => {
    const f = facing('sear'), { p, l, e } = f, act = UNDER.bosses.find((b) => b.id === 'sear')!.phases[0]!.every![0]!.do[0]!;
    p.god = true;
    perform(l, [act], l.bosses.get('sear')!); run(300);
    expect(has(e, 'nobody_there')).toBe(true);
    const dear = cost(p, e), out = helpers(f, 'sear', 'snuffer');
    expect(out).toHaveLength(1);
    strike(p, out[0]!, 2); run(200);
    expect(has(e, 'nobody_there')).toBe(false);
    expect(cost(p, e) / dear).toBeCloseTo(2.5, 0);
  });
});

describe('the Minutes', () => {
  it('whoever is on record is carried to his file, and struck out by blows', () => {
    const { p, l, e } = facing('minutes', 2), r = l.bosses.get('minutes')!;
    applyAura(l.zone, p, 'on_record', snapshotAttacker(e), world().now); run(150);
    expect(r.carry?.who).toBe(p.id);
    expect(e.casting?.def.id).toBe('e_filed');
    strike(p, e, 0.08); run(150);
    expect(r.carry).toBeNull();
    expect(has(p, 'on_record')).toBe(false);
  });
  it('a row that comes down leaves the other two standing', () => {
    const { all, l } = facing('minutes', 3), m = UNDER.marks;
    all.forEach((q, i) => put(q, -30, m[`rack_w${i + 1}`]!.z));
    perform(l, [{ t: 'warn', abil: 'e_the_whole_row', at: ['rack_w2'] }], l.bosses.get('minutes')!);
    run(ENEMY_ABILITIES.e_the_whole_row!.castMs + 300);
    expect(all.map((q) => left(q) < 0.8)).toEqual([false, true, false]);
  });
});

describe('the Chair', () => {
  it('adjourned: it is dark everywhere but beside the one lamp', () => {
    const { all, l } = facing('the_chair', 2), [p, q] = all as [PlayerEntity, PlayerEntity], m = UNDER.marks.lit_1!;
    put(p, m.x + 2, m.z); put(q, m.x + 12, m.z - 9);
    perform(l, [{ t: 'warn', abil: 'e_adjourned', at: ['lit_1'] }], l.bosses.get('the_chair')!);
    run(ENEMY_ABILITIES.e_adjourned!.castMs + 300);
    expect(left(p)).toBe(1);
    expect(left(q)).toBeLessThan(0.7);
    expect(left(q), 'once is dear, not the end').toBeGreaterThan(0);
  });
  it('the table goes round and takes with it whoever stands at it, and nobody by the wall', () => {
    const { l } = facing('the_chair'), t = UNDER.turns![0]!, world = l.zone.collision;
    const [at, by] = [6, 11].map((r) => createMoveState(t.x + r, t.z, 0, world)) as [ReturnType<typeof createMoveState>, ReturnType<typeof createMoveState>];
    perform(l, [{ t: 'turn', floor: 'round', speed: 1, seconds: 0.5 }], l.bosses.get('the_chair')!);
    for (let i = 0; i < 180; i++) { if (i % 3 === 0) run(50); for (const m of [at, by]) stepMovement(m, { seq: i, mx: 0, mz: 0, yaw: 0, jump: false }, 6, world); }
    expect(Math.hypot(at.x - (t.x + 6), at.z - t.z)).toBeGreaterThan(2);
    expect(Math.hypot(at.x - t.x, at.z - t.z)).toBeCloseTo(6, 0);
    expect(by.x).toBeCloseTo(t.x + 11, 3);
  });
});
