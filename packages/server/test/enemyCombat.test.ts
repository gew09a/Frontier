import { ENEMIES, ENEMY_ABILITIES, SANDBOX, aggroReach, leashOf, type Collider, type EnemySpawn } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import type { EnemyEntity } from '../src/sim/entities.ts';
import { die } from '../src/sim/combat/death.ts';
import { setSafe } from '../src/sim/safe.ts';
import { SPAWN_SAFE_RADIUS } from '../src/sim/zone.ts';
import { createArena, emptyField, type Arena } from '../../../tests/bots/arena.ts';

const mob = (enemy: EnemySpawn['enemy'], x = 0, z = 0): EnemySpawn => ({ enemy, x, z, roam: 0 });
const dist = (a: { move: { x: number; z: number } }, b: { move: { x: number; z: number } }): number => Math.hypot(a.move.x - b.move.x, a.move.z - b.move.z);

describe('pulling', () => {
  it('notices players in range and sight, waits a readable moment, then runs', () => {
    const a = createArena(emptyField([mob('skirmisher')]), 3);
    const e = a.enemy('skirmisher');
    const sees = aggroReach(ENEMIES.skirmisher, e.level, 1);
    a.join('warrior', 0, sees + 0.5);
    a.run(2000);
    expect(e.state).toBe('idle');
    a.players[0]!.p.move.z = sees - 0.3;
    const from = { x: e.move.x, z: e.move.z };
    a.run(3000, () => a.events('aggro').length > 0);
    const seen = a.now;
    a.run(3000, () => Math.hypot(e.move.x - from.x, e.move.z - from.z) > 0.05);
    expect(a.now - seen).toBeGreaterThanOrEqual(200);
    expect(a.now - seen).toBeLessThan(500);
    expect(a.events('aggro')).toMatchObject([{ id: e.id, target: a.players[0]!.p.id }]);
  });

  it('sees the weak from afar, and hardly looks up at the strong', () => {
    const def = ENEMIES.skirmisher;
    expect(aggroReach(def, 20, 20)).toBeCloseTo(aggroReach(def, 5, 5));
    expect(aggroReach(def, 25, 20)).toBeGreaterThan(aggroReach(def, 20, 20) + 4);
    expect(aggroReach(def, 10, 20)).toBeLessThan(aggroReach(def, 20, 20) - 6);
    expect(aggroReach(def, 1, 50)).toBeGreaterThan(4); expect(aggroReach(def, 50, 1)).toBeLessThanOrEqual(40);
    const a = createArena(emptyField([{ ...mob('skirmisher'), level: 12 }]), 3), w = a.join('warrior', 0, 18);
    a.run(1500, () => a.events('aggro').length > 0);
    expect(a.events('aggro')).toHaveLength(1);
    w.p.god = true;
  });

  it('does not notice anyone behind a boulder', () => {
    const rock: Collider = { k: 'circle', x: 0, z: 3, r: 1.4, h: 3 };
    const a = createArena({ ...emptyField([mob('skirmisher')]), colliders: [rock] }, 3);
    a.join('warrior', 0, 6);
    a.run(2000);
    expect(a.enemy('skirmisher').state).toBe('idle');
  });

  it('pulls nearby friends one after the other, but not their friends', () => {
    const a = createArena(emptyField([mob('skirmisher', 0, 0), mob('skirmisher', 3.5, 0), mob('skirmisher', 7, 0)]), 3);
    const r = a.join('ranger', 0, 20);
    const [first, second, third] = [...a.zone.enemies.values()] as [EnemyEntity, EnemyEntity, EnemyEntity];
    r.cast('quick_shot', first.id);
    a.run(1000);
    expect([first.state, second.state, third.state]).toEqual(['combat', 'combat', 'idle']);
    const [one, two] = a.events('aggro');
    expect(two!.t).toBeGreaterThanOrEqual(one!.t);
  });
});

describe('fighting', () => {
  it('a pack surrounds the player instead of stacking', () => {
    const pack = Array.from({ length: 5 }, (_, i) => mob('skirmisher', i * 1.2 - 2.4, -8));
    const a = createArena(emptyField(pack), 4);
    const w = a.join('warrior', 0, 0);
    w.p.god = true;
    const all = [...a.zone.enemies.values()];
    w.cast('taunt', all[0]!.id); w.cast('taunt', all[2]!.id);
    for (const e of all) { e.def = { ...e.def, abilities: [] }; w.p.self.cds = {}; e.threat.entries.set(w.p.id, 10); e.ai.state = 'alert'; e.ai.since = -1; }
    a.run(6000);
    const angles = all.map((e) => Math.atan2(e.move.x, e.move.z)).sort((x, y) => x - y);
    for (const e of all) {
      expect(dist(e, w.p)).toBeLessThan(3.4);
      expect(dist(e, w.p)).toBeGreaterThan(1);
      for (const o of all) if (o !== e) expect(dist(e, o)).toBeGreaterThan(0.95);
    }
    // They cover a real arc around the player.
    const gaps = angles.map((x, i) => (i === 0 ? x + Math.PI * 2 - angles.at(-1)! : x - angles[i - 1]!));
    expect(Math.PI * 2 - Math.max(...gaps)).toBeGreaterThan(Math.PI * 0.75);
    // ...and hold their ground: no jitter while everyone stands still.
    let moved = 0;
    const before = all.map((e) => ({ x: e.move.x, z: e.move.z }));
    a.run(1000);
    all.forEach((e, i) => { moved += Math.hypot(e.move.x - before[i]!.x, e.move.z - before[i]!.z); });
    expect(moved / all.length).toBeLessThan(1.2);
  });

  it('chases around obstacles', () => {
    const wall: Collider = { k: 'box', x: 0, z: 5, hx: 3, hz: 0.5, yaw: 0, h: 3 };
    const a = createArena({ ...emptyField([mob('skirmisher')]), colliders: [wall] }, 3);
    const e = a.enemy('skirmisher');
    const r = a.join('ranger', 9, 9);
    r.p.god = true;
    e.def = { ...e.def, abilities: [] };
    r.cast('quick_shot', e.id);
    a.run(500);
    expect(e.state).toBe('combat');
    r.p.move.x = 0;
    a.run(6000);
    expect(dist(e, r.p)).toBeLessThan(3.2);
  });

  it('cultists cast from range, stand still for it, and step out for line of sight', () => {
    const rock: Collider = { k: 'circle', x: 0, z: 6, r: 1.5, h: 3 };
    const a = createArena({ ...emptyField([mob('cultist')]), colliders: [rock] }, 3);
    const e = a.enemy('cultist');
    const r = a.join('ranger', 6, 10);
    r.p.god = true;
    r.cast('quick_shot', e.id);
    a.run(1200);
    r.p.move.x = 0; r.p.move.z = 12;
    let walkedWhileCasting = 0, casts = 0;
    a.run(12_000, () => { if (e.casting) { casts++; if (e.spd > 0.6 && a.now - e.casting.start > 200) walkedWhileCasting++; } });
    expect(casts).toBeGreaterThan(20);
    expect(walkedWhileCasting).toBe(0);
    expect(a.events('dmg').some((d) => d.abil === 'e_ash_bolt')).toBe(true);
    expect(dist(e, r.p)).toBeGreaterThan(5);
  });

  it('ducking behind a rock makes a bolt fizzle', () => {
    const rock: Collider = { k: 'circle', x: 0, z: 6, r: 1.5, h: 3 };
    const a = createArena({ ...emptyField([mob('cultist')]), colliders: [rock] }, 3);
    const e = a.enemy('cultist');
    const r = a.join('ranger', 6, 10);
    r.cast('quick_shot', e.id);
    a.run(5000, () => e.casting !== null && a.now > e.casting.end - 300);
    r.p.move.x = 0;
    a.run(400);
    expect(a.events('castStop')).toMatchObject([{ src: e.id, abil: 'e_ash_bolt', reason: 'invalid' }]);
  });

  it('never starts two enemy casts at the same moment', () => {
    const a = createArena(emptyField(Array.from({ length: 6 }, (_, i) => mob('cultist', i * 2 - 5, 0))), 5);
    const w = a.join('warrior', 0, 12);
    w.p.god = true;
    for (const e of a.zone.enemies.values()) w.do({ t: 'cast', req: e.id, abil: 'taunt', target: e.id, seq: 0 });
    a.run(1);
    w.walkTo(0, 0);
    a.run(1200);
    w.halt();
    a.run(15_000);
    const starts = a.events('castStart').map((c) => c.start);
    expect(starts.length).toBeGreaterThan(10);
    for (let i = 1; i < starts.length; i++) expect(starts[i]! - starts[i - 1]!).toBeGreaterThanOrEqual(200);
  });

  it('summons adds once, below half health, and they vanish when the fight resets', () => {
    const a = createArena(emptyField([mob('champion')]), 6);
    const e = a.enemy('champion');
    const w = a.join('warrior', 0, 4);
    w.p.god = true;
    w.attack(e.id);
    a.run(3000);
    e.hp = e.stats.maxHp * 0.45;
    a.run(20_000, () => { e.hp = e.stats.maxHp * 0.45; });
    expect(a.events('fire').filter((f) => f.abil === 'e_call_cinders')).toHaveLength(1);
    expect(a.enemy('cinderling', 1).target).toBe(w.p.id);
    expect(e.mods.done).toBeGreaterThan(1.3);
    w.p.god = false; w.p.hp = 1;
    a.run(8000);
    expect(w.p.state).toBe('dead');
    expect(() => a.enemy('cinderling')).toThrow();
    expect(e.auras).toEqual([]);
  });
});

describe('interrupts and stuns', () => {
  it('shield bash stops an interruptible cast, names the culprit, and locks casting out', () => {
    const a = createArena(emptyField([mob('cultist')]), 3);
    const e = a.enemy('cultist');
    const w = a.join('warrior', 0, 2.5);
    w.attack(e.id);
    a.run(6000, () => e.casting !== null && a.now - e.casting.start > 500);
    expect(e.cast?.interruptible).toBe(true);
    w.cast('shield_bash', e.id);
    a.run(150);
    expect(a.events('castStop')).toMatchObject([{ src: e.id, abil: 'e_ash_bolt', reason: 'interrupted', by: w.p.id }]);
    expect(e.cast).toBeNull();
    const at = a.now;
    a.run(6000, () => e.casting !== null);
    expect(a.now - at).toBeGreaterThan(2800);
    expect(a.events('dmg').some((d) => d.abil === 'e_ash_bolt')).toBe(false);
  });

  it('a stun calls off a brute slam and its warning; the champion cannot be stunned', () => {
    const a = createArena(emptyField([mob('brute')]), 3);
    const e = a.enemy('brute');
    const w = a.join('warrior', 0, 3);
    w.p.god = true;
    w.attack(e.id);
    a.run(12_000, () => e.casting?.def.id === 'e_ground_slam');
    const tele = a.events('tele').at(-1)!;
    w.cast('shield_bash', e.id);
    a.run(2500);
    expect(a.events('teleStop').map((t) => t.id)).toContain(tele.id);
    expect(a.events('dmg').some((d) => d.abil === 'e_ground_slam')).toBe(false);

    const b = createArena(emptyField([mob('champion')]), 3);
    const boss = b.enemy('champion'), t = b.join('warrior', 0, 4);
    t.p.god = true;
    t.cast('shield_bash', boss.id);
    b.run(300);
    expect(boss.auras).toEqual([]);
    expect(b.events('dmg').some((d) => d.abil === 'shield_bash')).toBe(true);
  });
});

describe('leash, evade, reset', () => {
  it('gives up beyond the leash, runs home immune, heals, and is ready to be pulled again', () => {
    const a = createArena(emptyField([mob('skirmisher')]), 3);
    const e = a.enemy('skirmisher');
    const r = a.join('ranger', 0, 10);
    r.p.god = true;
    r.attack(e.id);
    a.run(1500);
    expect(e.hp).toBeLessThan(e.stats.maxHp);
    r.input.mz = 1;
    a.run(20_000, () => e.state === 'evade');
    expect(e.state).toBe('evade');
    // It follows for a good while: past the soft end as long as there are blows, never past the hard one.
    const { soft, hard } = leashOf(e.def), out = Math.hypot(e.move.x, e.move.z);
    expect(out).toBeGreaterThan(soft - 1); expect(out).toBeLessThan(hard + 1);
    expect(e.threat.entries.size).toBe(0);
    r.halt();
    r.face(e.id);
    r.cast('quick_shot', e.id);
    const hp = e.hp;
    a.run(500);
    expect(a.events('dmg').at(-1)).toMatchObject({ dst: e.id, amt: 0, immune: true });
    expect(e.hp).toBe(hp);
    a.run(10_000, () => e.state === 'idle');
    expect(e.state).toBe('idle');
    expect(e.hp).toBe(e.stats.maxHp);
    expect(Math.hypot(e.move.x, e.move.z)).toBeLessThan(1);
    expect(a.events('evade')).toMatchObject([{ id: e.id, why: 'far' }]);
  });

  it('says so when it turns back because its enemy shoots from safe ground, and says nothing when nobody is left', () => {
    const a = createArena(emptyField([mob('skirmisher')]), 3), e = a.enemy('skirmisher'), r = a.join('ranger', 0, 18);
    r.p.god = true; setSafe(a.zone, null, { node: null, x: 0, z: 24, r: 10, town: true });
    r.attack(e.id); a.run(8000, () => e.state === 'evade');
    expect(a.events('evade')).toMatchObject([{ id: e.id, why: 'safe' }]);
    const b = createArena(emptyField([mob('skirmisher')]), 3), foe = b.enemy('skirmisher'), w = b.join('warrior', 0, 6);
    w.attack(foe.id); b.run(1500); expect(foe.state).toBe('combat'); die(b.zone, w.p, foe.id); b.run(1000);
    expect(b.events('evade')).toHaveLength(1); expect(b.events('evade')[0]!.why).toBeUndefined();
    // Seven seconds without a way to him.
    const c = createArena(emptyField([mob('skirmisher')]), 3), it = c.enemy('skirmisher'), m = c.join('ranger', 0, 9); m.p.god = true;
    m.attack(it.id); c.run(1500); it.ai.usefulAt = c.now - 7000; c.run(50); expect(c.events('evade')).toMatchObject([{ why: 'way' }]);
  });

  it('resets when everyone it was fighting is dead or gone', () => {
    const a = createArena(emptyField([mob('skirmisher')]), 3);
    const e = a.enemy('skirmisher');
    const m = a.join('mage', 0, 4);
    m.p.hp = 5;
    a.run(15_000, () => m.p.state === 'dead');
    expect(m.p.state).toBe('dead');
    a.run(5000);
    expect(e).toMatchObject({ state: 'idle', target: null });
  });

  it('cannot be farmed from the spawn circle: it stays out, and gives up', () => {
    const a = createArena(SANDBOX, 3);
    const m = a.join('mage', 0, 13.2);
    const e = a.enemy('skirmisher', 1);
    m.p.god = true;
    m.face(e.id);
    m.attack(e.id);
    let closest = Infinity;
    a.run(20_000, () => { closest = Math.min(closest, Math.hypot(e.move.x - SANDBOX.spawn.x, e.move.z - SANDBOX.spawn.z)); return e.state === 'evade'; });
    expect(closest).toBeGreaterThanOrEqual(SPAWN_SAFE_RADIUS);
    expect(a.events('evade').length).toBeGreaterThan(0);
  });
});

describe('telegraphs', () => {
  /** A brute about to slam, and a player at `oneWay` ms who acts relative to the end of the warning. */
  function slam(oneWayMs: number, leaveBefore: number | null): { hit: boolean; a: Arena } {
    const a = createArena(emptyField([mob('brute')]), 9);
    const e = a.enemy('brute');
    e.def = { ...e.def, abilities: ['e_ground_slam'], auto: { ...e.def.auto, range: -10 } };
    const w = a.join('warrior', 0, 3.2);
    w.p.oneWayMs = oneWayMs;
    w.attack(e.id);
    a.run(12_000, () => a.events('tele').length > 0);
    const t = a.events('tele')[0]!;
    // Start on the edge of the circle, facing out, one step from safety.
    const r = t.shape.k === 'circle' ? t.shape.r : 0;
    w.p.move.x = t.x; w.p.move.z = t.z + r - 0.15;
    a.run(4000, () => {
      // Commands take `oneWay` to arrive: the player's screen shows end - leaveBefore at that time.
      if (leaveBefore !== null && a.now >= t.end - leaveBefore + oneWayMs) w.input.mz = 1;
      return a.now > t.end + 500;
    });
    return { hit: a.events('dmg').some((d) => d.abil === 'e_ground_slam'), a };
  }

  it('locks shape, place and facing when the cast starts, and hits whoever stays', () => {
    const { hit, a } = slam(0, null);
    expect(hit).toBe(true);
    const t = a.events('tele')[0]!, cast = ENEMY_ABILITIES.e_ground_slam!;
    expect(t.end - t.start).toBe(cast.castMs);
    expect(a.events('dmg').find((d) => d.abil === 'e_ground_slam')!.t - t.end).toBeLessThan(50);
    expect(a.events('aura').some((x) => x.aura === 'brute_daze' && x.on)).toBe(true);
  });

  it('judges players by what they did on their own screen before the end', () => {
    for (const oneWay of [0, 30, 60, 100, 140]) {
      expect(slam(oneWay, 100).hit, `left in time at ${oneWay} ms one-way`).toBe(false);
      expect(slam(oneWay, null).hit, `stood still at ${oneWay} ms one-way`).toBe(true);
      expect(slam(oneWay, -200).hit, `left 200 ms late at ${oneWay} ms one-way`).toBe(true);
    }
  });

  it('caps latency compensation', () => {
    expect(slam(600, 100).hit).toBe(true);
  });

  it('scatters circles over the fighters one after another and never adds up to a one-shot', () => {
    const a = createArena(emptyField([mob('champion')]), 11);
    const e = a.enemy('champion');
    e.def = { ...e.def, abilities: ['e_cinderfall'] };
    const w = a.join('warrior', 0, 4), r = a.join('ranger', 0, 14);
    w.p.god = r.p.god = true;
    w.attack(e.id); r.attack(e.id);
    a.run(20_000, () => a.events('tele').length > 0);
    a.run(3000);
    const teles = a.events('tele').slice(0, 5);
    expect(teles).toHaveLength(5);
    expect(new Set(teles.slice(0, 2).map((t) => Math.round(t.z / 5)))).toHaveProperty('size', 2);
    for (let i = 1; i < 5; i++) expect(teles[i]!.end - teles[i - 1]!.end).toBeCloseTo(ENEMY_ABILITIES.e_cinderfall!.telegraph!.staggerMs!, 3);
  });

  it('a dead caster takes its unfinished warnings with it', () => {
    const a = createArena(emptyField([mob('champion')]), 11);
    const e = a.enemy('champion');
    e.def = { ...e.def, abilities: ['e_cinderfall'] };
    const w = a.join('warrior', 0, 4);
    w.p.god = true;
    w.attack(e.id);
    a.run(20_000, () => e.casting !== null);
    e.hp = 1;
    a.run(3000);
    expect(e.state).toBe('dead');
    expect(a.events('teleStop')).toHaveLength(5);
    expect(a.events('dmg').some((d) => d.abil === 'e_cinderfall')).toBe(false);
  });
});

describe('pulling an enemy that has been standing around', () => {
  // Regression: the give-up timer used to run from spawn, so anything older than 6 s evaded on the tick it was pulled.
  it('fights back after a long idle instead of evading', () => {
    const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0 }]), 5);
    a.run(30_000);
    const e = a.enemy('skirmisher');
    const w = a.join('warrior', 0, 4);
    w.p.god = true;
    a.run(4000);
    expect(a.events('aggro').length).toBeGreaterThan(0);
    expect(a.events('evade')).toHaveLength(0);
    expect(e.state).toBe('combat');
    expect(a.events('dmg').some((d) => d.src === e.id && d.dst === w.p.id)).toBe(true);
  });
});

describe('a leap at the end of a warning', () => {
  const leaper = (enemy: 'greymaw' | 'rusk', abil: string, gap: number) => {
    const a = createArena(emptyField([mob(enemy)]), 3);
    const e = a.enemy(enemy);
    e.def = { ...e.def, abilities: [abil], auto: { ...e.def.auto, range: -10 } };
    const s = a.join('warrior', 0, gap);
    a.run(15_000, () => e.casting !== null);
    return { a, e, s, cast: e.casting! };
  };

  it('is in the air before the warning ends, lands in the middle of it, and leaps once', () => {
    const { a, e, cast } = leaper('greymaw', 'e_pounce', 8);
    const at = a.events('tele')[0]!;
    a.run(3000, () => a.events('fire').some((f) => f.abil === 'e_pounce'));
    const leaps = a.events('dash').filter((d) => d.id === e.id);
    expect(leaps).toHaveLength(1);
    expect(leaps[0]!.leap?.abil).toBe('e_pounce');
    // Bodies are seen 110 ms late, so on screen it touches down as the circle closes.
    expect(cast.end - leaps[0]!.t).toBeGreaterThanOrEqual(400);
    expect(cast.end - leaps[0]!.t).toBeLessThanOrEqual(470);
    expect(Math.hypot(e.move.x - at.x, e.move.z - at.z)).toBeLessThan(e.radius + 1.2);
  });

  it('runs along its line, and still hits whoever stays on it', () => {
    const { a, e, s } = leaper('rusk', 'e_sabre_rush', 7);
    const from = { x: e.move.x, z: e.move.z };
    a.run(3000, () => a.events('dmg').some((d) => d.abil === 'e_sabre_rush'));
    expect(a.events('dmg').filter((d) => d.abil === 'e_sabre_rush' && d.dst === s.p.id)).toHaveLength(1);
    expect(Math.hypot(e.move.x - from.x, e.move.z - from.z)).toBeGreaterThan(5);
    expect(a.events('dash').filter((d) => d.id === e.id)).toHaveLength(1);
  });
});
