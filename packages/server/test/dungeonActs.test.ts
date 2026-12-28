import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createMoveState, dungeonZone, stepMovement, turnShare, type BossDef, type DungeonDef } from '@frontier/shared';
import { createDungeonCollision } from '../../client/src/game/party/dungeonCollision.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { applyAura } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { stopCasting } from '../src/sim/combat/stopCasting.ts';
import type { EnemyEntity, PlayerEntity } from '../src/sim/entities.ts';
import { zoneOf } from '../src/sim/world.ts';
import type { DungeonLife } from '../src/world/instances/life.ts';
import { perform, turnFloor } from '../src/world/instances/script.ts';
import { ABBEY as WRITTEN, HOUSE, house, type House } from './abbeyHouse.ts';

/**
 * What a script can ask for besides warnings, water and adds: two who must fall together, being carried off, being weighed, floors
 * that turn. Tried out in the nave of the abbey, with a Precentor who has been given all of it for as long as this file runs.
 * All of it is measured from where she stands: `along` is the way she looks, down the nave, `aside` is across it.
 */
const ABBEY = HOUSE as DungeonDef & { turns?: unknown; pans?: unknown }, HER = HOUSE.bosses.find((b) => b.id === 'precentor')! as BossDef & { twin?: unknown; carries?: unknown }, KEPT = { ...HER };
const nave = (along: number, aside: number): { x: number; z: number } => ({ x: HER.x + Math.sin(HER.yaw) * along + Math.cos(HER.yaw) * aside, z: HER.z + Math.cos(HER.yaw) * along - Math.sin(HER.yaw) * aside });
/** Out of the nave, on the far side of the screen. */
const OUT = (): { x: number; z: number } => life(h.p).inRoom('crossing', false)!;
let h: House, world: House['world'];
const run = (ms: number, each?: () => void): void => h.run(ms, each);
const life = (p: PlayerEntity): DungeonLife => zoneOf(world, p).dungeon!;
function enter(n: number): PlayerEntity[] { h = house(n, { level: 14 }); ({ world } = h); h.empty(); return h.all; }
const put = (p: PlayerEntity, at: { x: number; z: number }): void => h.put(p, at.x, at.z);
const strike = (p: PlayerEntity, e: EnemyEntity, share: number): void => { damage(zoneOf(world, p), { ...snapshotAttacker(p), crit: 0, power: 0 }, e, { base: e.stats.maxHp * share, coeff: 0, school: 'physical', abil: null, kind: 'direct', sure: true }); };
const of = (l: DungeonLife, id: number | null): EnemyEntity => l.zone.enemies.get(id!)!;
/** Everything else she does would only be in the way. */
const quiet = (e: EnemyEntity): void => { e.def = { ...e.def, abilities: [] }; };
const WEST = nave(4, -4), EAST = nave(4, 4);
/** Where nothing stands about for seven metres: the court before the Washing House. */
const RING = { x: 28, z: -56 };

beforeAll(() => {
  Object.assign(HER, { phases: [{ below: 1 }], twin: { enemy: 'crypt_warden', ...nave(0, 4), yaw: Math.PI, withinMs: [6000, 5000, 4000], share: 0.34, falls: 'Get up.', rises: 'Did you think so?' }, carries: { aura: 'dragged', abil: 'e_hymn', to: ['pulpit'], free: [0.05, 0.1, 0.15] } });
  // The client reads the plan as it is written.
  for (const plan of [ABBEY, WRITTEN]) Object.assign(plan, { turns: [{ id: 'ring', ...RING, from: 1, to: 5, mps: 2 }], pans: [{ id: 'west', ...WEST, r: 3 }, { id: 'east', ...EAST, hx: 3, hz: 3 }] });
});
afterEach(() => { h = undefined as unknown as House; world = undefined as unknown as House['world']; Object.assign(HER, KEPT, { phases: [{ below: 1 }], twin: HER.twin, carries: HER.carries }); });

describe('two who must fall together', () => {
  const begin = (n = 1): { p: PlayerEntity; l: DungeonLife; a: EnemyEntity; b: EnemyEntity } => {
    const [p] = enter(n) as [PlayerEntity], l = life(p), r = l.bosses.get('precentor')!, a = of(l, r.entity), b = of(l, r.twin.id);
    p.god = true; quiet(a); quiet(b);
    put(p, nave(1, -4)); strike(p, a, 0.01); run(300);
    return { p, l, a, b };
  };
  it('whoever is struck, both come, and both are measured for the same', () => {
    const { l, a, b } = begin();
    expect(l.bosses.get('precentor')!.state).toBe('fight');
    expect(b.threat.entries.size).toBe(1);
    expect(a.measuredFor).toBe(b.measuredFor);
  });
  it('the first one down gets up again with a third, if the other still stands', () => {
    const { p, l, a, b } = begin();
    strike(p, a, 2);
    expect(a.state).not.toBe('dead');
    expect(a.hp).toBe(1);
    strike(p, a, 2); run(2000);
    expect(a.hp, 'on his knees nobody can hurt him').toBe(1);
    expect(l.bosses.get('precentor')!.state).toBe('fight');
    run(4500);
    expect(a.hp / a.stats.maxHp).toBeCloseTo(0.34, 1);
    strike(p, b, 2);
    expect(b.hp, 'and so it goes for the other').toBe(1);
  });
  it('both within the time: it is over, once, and whoever led it has the spoils on him', () => {
    for (const first of ['a', 'b'] as const) {
      const w = begin(), one = first === 'a' ? w.a : w.b, two = first === 'a' ? w.b : w.a;
      w.p.god = false; w.p.hp = w.p.stats.maxHp;
      strike(w.p, one, 2); run(1000); strike(w.p, two, 2); run(200);
      expect([one.state, two.state]).toEqual(['dead', 'dead']);
      expect(w.l.bosses.get('precentor')!.state).toBe('down');
      expect(w.l.done.has('boss:precentor:down')).toBe(true);
    }
  });
  it('nobody left to fight: the kneeling one stands up and goes home with the other', () => {
    const { p, l, a, b } = begin();
    strike(p, a, 2); put(p, OUT()); p.god = false;
    a.threat.entries.clear(); b.threat.entries.clear();
    run(12_000);
    expect(l.bosses.get('precentor')!.state).toBe('up');
    for (const e of [a, b]) { expect(e.hp).toBe(e.stats.maxHp); expect(e.activeAuras).toEqual([]); expect(Math.hypot(e.move.x - e.home.x, e.move.z - e.home.z)).toBeLessThan(1.5); }
  });
});

describe('being carried off', () => {
  const taken = (n = 1): { p: PlayerEntity; l: DungeonLife; e: EnemyEntity } => {
    const [p] = enter(n) as [PlayerEntity], l = life(p), e = of(l, l.bosses.get('precentor')!.entity), b = of(l, l.bosses.get('precentor')!.twin.id);
    quiet(e); quiet(b); b.def = { ...b.def, auto: { ...b.def.auto, range: 0 } };
    p.hp = p.stats.maxHp; put(p, nave(-16, 0)); strike(p, e, 0.001); run(6000, () => { p.hp = p.stats.maxHp; });
    applyAura(l.zone, p, 'dragged', snapshotAttacker(e), world.now); run(100);
    return { p, l, e };
  };
  it('goes slowly to the marked place, both of them, and it costs what the cast says', () => {
    const { p, l, e } = taken(), to = ABBEY.marks.pulpit!, far = (m: { x: number; z: number }): number => Math.hypot(m.x - to.x, m.z - to.z), from = far(e.move);
    // Nobody at the keys here, and his own way is walked by commands: he is given it, and his bearer has to go it.
    expect(l.bosses.get('precentor')!.carry?.who).toBe(p.id);
    expect(e.casting?.def.id).toBe('e_hymn');
    expect((p.move.dashVx * (to.x - p.move.x) + p.move.dashVz * (to.z - p.move.z)) / far(p.move)).toBeGreaterThan(2);
    expect(p.move.dashT).toBeGreaterThan(3);
    run(1500, () => { p.hp = p.stats.maxHp; });
    expect(far(e.move)).toBeLessThan(from - 4.5);
    // After that he goes for whomever he has set down.
    let near = Infinity;
    run(3500, () => { p.hp = p.stats.maxHp; near = Math.min(near, far(e.move)); });
    expect(near).toBeLessThan(4);
    expect(l.bosses.get('precentor')!.carry).toBeNull();
  });
  it('a broken cast sets one free, and so does enough of a beating', () => {
    for (const how of ['break', 'blows'] as const) {
      const { p, l, e } = taken();
      run(500);
      if (how === 'break') stopCasting(l.zone, e, 'interrupted', p.id); else strike(p, e, 0.06);
      run(100);
      expect(l.bosses.get('precentor')!.carry, how).toBeNull();
      expect(p.move.dashT, how).toBe(0);
      expect(p.activeAuras.some((a) => a.def.id === 'dragged'), how).toBe(false);
    }
  });
});

describe('being weighed by where one stands', () => {
  /** Who is found heavy: the pan the blow lands on. */
  const weighed = (at: readonly { x: number; z: number }[], loads: Readonly<Record<string, number>> = {}): { tele: string[]; even: boolean } => {
    const all = enter(at.length), l = life(all[0]!), r = l.bosses.get('precentor')!, e = of(l, r.entity);
    quiet(e); quiet(of(l, r.twin.id));
    for (const p of all) p.god = true;
    all.forEach((p, i) => put(p, at[i]!));
    for (const p of all) strike(p, e, 0.001);
    run(6000, () => all.forEach((p, i) => { p.move.x = at[i]!.x; p.move.z = at[i]!.z; }));
    for (const [pan, n] of Object.entries(loads)) perform(l, [{ t: 'load', pan, n }], null);
    run(100); l.zone.telegraphs.length = 0;
    perform(l, [{ t: 'weigh', pans: ['west', 'east'], abil: 'e_low_chant', lands: 'e_belly_flop', even: [{ t: 'aura', aura: 'good_year', on: 'boss' }] }], r);
    const tele = new Set<string>();
    run(4500, () => { all.forEach((p, i) => { p.move.x = at[i]!.x; p.move.z = at[i]!.z; }); for (const t of l.zone.telegraphs) tele.add(Math.hypot(t.x - WEST.x, t.z - WEST.z) < 0.5 ? 'west' : Math.hypot(t.x - EAST.x, t.z - EAST.z) < 0.5 ? 'east' : 'elsewhere'); });
    return { tele: [...tele], even: e.activeAuras.some((a) => a.def.id === 'good_year') };
  };
  it('the fuller side is found heavy', () => {
    expect(weighed([WEST]).tele).toEqual(['west']);
    expect(weighed([EAST, { x: EAST.x + 0.5, z: EAST.z + 1 }, WEST]).tele).toEqual(['east']);
  });
  it('even is even, a sack counts for a head, and nobody on either pan is no weight', () => {
    expect(weighed([WEST], { east: 1 })).toEqual({ tele: [], even: true });
    expect(weighed([EAST, WEST])).toEqual({ tele: [], even: true });
    expect(weighed([nave(-14, 0)])).toEqual({ tele: [], even: false });
  });
});

describe('floors that turn', () => {
  it('take along whoever stands on them, at their own pace, and nobody in the air or in the middle', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p);
    turnFloor(l, 'ring', 1, 0);
    /** So far out from the middle of it. */
    const go = (out: number, up = 0): number => { const at = { x: RING.x, z: RING.z + out }, m = createMoveState(at.x, at.z, 0, l.zone.collision); if (up) { m.y += up; m.grounded = false; m.vy = 0; } for (let i = 0; i < 30; i++) { stepMovement(m, { seq: i, mx: 0, mz: 0, yaw: 0, jump: false }, 6, l.zone.collision); if (up) { m.y += 1; m.grounded = false; } } return Math.hypot(m.x - at.x, m.z - at.z); };
    expect(go(4.8)).toBeCloseTo(2 * 0.5 * (4.8 / 5), 1);
    expect(go(0.5)).toBe(0);
    expect(go(6)).toBe(0);
    expect(go(4.8, 1)).toBeLessThan(0.05);
    turnFloor(l, 'ring', 0, 0); run(50);
    expect(go(4.8)).toBe(0);
  });
  it('server and client carry alike, while it gathers speed as well', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), here = createDungeonCollision(dungeonZone(WRITTEN), () => world.now);
    turnFloor(l, 'ring', -1, 1.2);
    const all = l.zone.collision; run(50);
    here.apply({ id: 'drowned_abbey', size: 1, startedAt: 0, endedAt: null, open: [...l.open], pools: {}, turning: l.turning, used: [], bosses: {}, checkpoint: 'lodge' });
    const a = createMoveState(RING.x + 3, RING.z + 2, 0, all), b = createMoveState(RING.x + 3, RING.z + 2, 0, here.world);
    for (let i = 0; i < 40; i++) { run(50); for (let k = 0; k < 3; k++) { const c = { seq: i * 3 + k, mx: 0.4, mz: -0.2, yaw: 0, jump: i === 9 }; stepMovement(a, c, 6, all); stepMovement(b, c, 6, here.world); } }
    expect(b).toEqual(a);
    expect(turnShare(l.turning.ring!, world.now)).toBe(-1);
  });
  it('come to rest with the fight', () => {
    const [p] = enter(1) as [PlayerEntity], l = life(p), e = of(l, l.bosses.get('precentor')!.entity);
    p.god = true; put(p, nave(-3, 1)); strike(p, e, 0.01); run(200);
    turnFloor(l, 'ring', 1, 0.5); run(1000);
    e.threat.entries.clear(); of(l, l.bosses.get('precentor')!.twin.id).threat.entries.clear(); put(p, OUT()); run(4000);
    expect(l.bosses.get('precentor')!.state).toBe('up');
    expect(turnShare(l.turning.ring!, world.now)).toBe(0);
  });
});
