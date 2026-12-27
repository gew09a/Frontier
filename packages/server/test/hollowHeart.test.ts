import { describe, expect, it } from 'vitest';
import { ENEMY_ABILITIES, forPlayers } from '@frontier/shared';
import { applyAura } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { perform } from '../src/world/instances/script.ts';
import { hallOf, type Facing } from './hall.ts';

/** The Hollow Heart as a server plays it: the way from the crack to the heart, and in every room the one thing that is only there. */
const { def: HEART, run, life, put, strike, use, fell, facing, enter, reaches, left, has, world } = hallOf('hollow_heart', 20);

describe('from the crack to the heart', () => {
  it('every boss falls, every way opens in its turn, and in the end the tree is quiet', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p);
    const at = (id: string): boolean => reaches(p, id);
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
    const { p, l } = facing('ames'); p.god = true;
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
    applyAura(l.zone, p, 'swallowed', snapshotAttacker(e), world().now); run(150);
    expect(r.carry?.who).toBe(p.id);
    expect(e.casting?.def.id).toBe('e_keep');
    strike(p, e, 0.08); run(150);
    expect(r.carry, 'enough blows and it lets go').toBeNull();
    expect(has(p, 'swallowed')).toBe(false);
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
  const lit = (): Facing => { const f = facing('subtenant'); f.e.hp = f.e.stats.maxHp * 0.6; run(400); return f; };
  const borrowed = (e: EnemyEntity): boolean => has(e, 'borrowed_light');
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
    const after = (x: number, z: number): number => {
      e.casting = null; p.hp = p.stats.maxHp; put(p, x, z);
      perform(l, [{ t: 'warn', abil: 'e_lease_is_up', at: ['amber_e'] }], l.bosses.get('subtenant')!);
      run(ENEMY_ABILITIES.e_lease_is_up!.castMs + 300);
      return left(p);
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
    const act = HEART.bosses.find((b) => b.id === 'deathwatch')!.phases[1]!.every!.flatMap((x) => x.do).find((a) => a.t === 'flood')!;
    put(p, -47, 4);
    perform(l, [act], l.bosses.get('deathwatch')!);
    run(200);
    expect(e.casting?.def.id).toBe('e_twelve');
    // Alone one has a little longer to get up onto something.
    run(ENEMY_ABILITIES.e_twelve!.castMs + 1100);
    expect(left(p)).toBeLessThan(0.7);
    expect(has(p, 'dust_choked')).toBe(true);
  });
});
