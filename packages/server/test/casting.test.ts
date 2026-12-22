import { ABILITIES, CLASSES, GCD_MS, SLIDE_CAST_MS, type Collider } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { applyAura } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { hadInSight } from '../src/sim/combat/rules.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';

/** One harmless, immortal target at the origin. */
function dummy(a: Arena): number {
  const e = a.enemy('skirmisher');
  e.stats = { ...e.stats, maxHp: 1e9 };
  e.hp = 1e9;
  e.def = { ...e.def, abilities: [], auto: { ...e.def.auto, range: -10 }, leashRadius: 1e9, speed: 0 };
  return e.id;
}
function setup(classId: 'warrior' | 'mage' | 'ranger', dist: number, colliders: Collider[] = []): { a: Arena; s: SimPlayer; id: number } {
  const field = emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0 }]);
  const a = createArena({ ...field, colliders }, 7);
  const id = dummy(a);
  const s = a.join(classId, 0, dist);
  s.face(id);
  a.run(100);
  return { a, s, id };
}
const fires = (a: Arena, abil: string | null): number => a.events('fire').filter((e) => e.abil === abil).length;

describe('cast timing', () => {
  it('chains Firebolts through the queue without losing a millisecond to the tick grid', () => {
    const { a, s, id } = setup('mage', 18);
    a.run(15_600, () => {
      s.p.self.res = 120;
      // Press during the last 300 ms of every cast, as a player would.
      const c = s.p.casting;
      if (!s.p.queued && (!c || c.end - a.now < 300)) s.cast('firebolt', id);
    });
    const starts = a.events('castStart').map((e) => e.start);
    expect(starts.length).toBeGreaterThanOrEqual(11);
    for (let i = 1; i < starts.length; i++) expect(starts[i]! - starts[i - 1]!).toBeCloseTo(1500, 1);
    // 15 s hold exactly ten 1.5 s casts.
    expect(a.events('fire').filter((e) => e.abil === 'firebolt' && e.at <= starts[0]! + 15_000 + 50)).toHaveLength(10);
  });

  it('keeps instants on an exact 1000 ms GCD when queued off the tick grid', () => {
    const { a, s, id } = setup('ranger', 18);
    // Mashing: the queue slot is refilled every tick. Shots go off at 0, 1000, ... 10000 ms.
    a.run(10_050, () => { if (!s.p.queued) s.cast('quick_shot', id); });
    expect(fires(a, 'quick_shot')).toBe(10_000 / GCD_MS + 1);
  });

  it('queues inside 400 ms, refuses earlier presses, and lets the newest press win', () => {
    const { a, s, id } = setup('ranger', 18);
    s.cast('quick_shot', id);
    a.run(200);
    const early = s.cast('poison_arrow', id);
    a.run(500);
    expect(s.result(early)).toBe('gcd');
    const first = s.cast('quick_shot', id), second = s.cast('poison_arrow', id);
    a.run(50);
    expect(s.p.self.queued).toBe('poison_arrow');
    expect(s.messages.filter((m) => m.t === 'castResult' && m.req === second)).toEqual([{ t: 'castResult', req: second, ok: true, queued: true }]);
    a.run(400);
    expect(s.result(first)).toBe('gcd');
    expect(s.result(second)).toBeNull();
    expect(fires(a, 'poison_arrow')).toBe(1);
    expect(s.p.self.queued).toBeNull();
  });

  it('a queued cast that turns invalid gets a second result for the same request', () => {
    const { a, s, id } = setup('ranger', 18);
    s.cast('quick_shot', id);
    a.run(700);
    const req = s.cast('quick_shot', id);
    a.run(50);
    s.p.move.z = 60;
    a.run(400);
    expect(s.messages.filter((m) => m.t === 'castResult' && m.req === req)).toEqual([
      { t: 'castResult', req, ok: true, queued: true }, { t: 'castResult', req, ok: false, reason: 'range' },
    ]);
  });

  it('an off-GCD ability waiting out its cooldown survives a GCD ability going off', () => {
    const { a, s, id } = setup('warrior', 2);
    s.p.self.res = 100;
    s.cast('taunt', id);
    a.run(ABILITIES.taunt!.cooldownMs - 250);
    const second = s.cast('taunt', id);
    a.run(50);
    expect(s.p.self.queued).toBe('taunt');
    const cleave = s.cast('cleave', null);
    a.run(400);
    // null = accepted.
    expect(s.result(cleave)).toBeNull();
    expect(s.result(second)).toBeNull();
    expect(fires(a, 'taunt')).toBe(2);
    expect(fires(a, 'cleave')).toBe(1);
  });

  it('off-GCD abilities weave without touching the GCD or the queue', () => {
    const { a, s, id } = setup('warrior', 2.5);
    s.p.self.res = 100;
    s.cast('shield_slam', id);
    a.run(700);
    s.cast('cleave');
    const taunt = s.cast('taunt', id);
    a.run(50);
    expect(s.result(taunt)).toBeNull();
    expect(s.p.self.queued).toBe('cleave');
    a.run(400);
    expect(fires(a, 'cleave')).toBe(1);
    expect(fires(a, 'taunt')).toBe(1);
  });

  it('starts cooldowns on use for instants and on completion for casts', () => {
    const { a, s, id } = setup('mage', 18);
    s.cast('arcane_blast', id);
    a.run(50);
    const used = a.events('fire').find((e) => e.abil === 'arcane_blast')!.at;
    expect(s.p.self.cds.arcane_blast! - used).toBeGreaterThan(ABILITIES.arcane_blast!.cooldownMs - 51);
    expect(s.p.self.cds.arcane_blast! - used).toBeLessThanOrEqual(ABILITIES.arcane_blast!.cooldownMs);
    s.p.level = 3;
    a.run(1000);
    s.cast('meteor', id);
    a.run(100);
    const cast = s.p.casting!;
    expect(s.p.self.cds.meteor).toBeUndefined();
    const before = s.p.self.res;
    expect(before).toBeGreaterThan(90);
    a.run(2000);
    expect(s.p.self.cds.meteor).toBeCloseTo(cast.end + ABILITIES.meteor!.cooldownMs, 0);
    expect(s.p.self.res).toBeLessThan(before + 10 - ABILITIES.meteor!.cost + 1);
  });

  it('does not line a spell up behind itself when it has a cooldown to wait for', () => {
    const { a, s, id } = setup('mage', 18);
    s.p.level = 3;
    s.cast('meteor', id);
    a.run(1800);
    expect(s.p.casting?.def.id).toBe('meteor');
    const again = s.cast('meteor', id);
    a.run(50);
    expect(s.result(again)).toBe('cooldown');
    a.run(ABILITIES.meteor!.cooldownMs + 3000);
    expect(fires(a, 'meteor')).toBe(1);
  });
});

describe('moving, cancelling, interrupting', () => {
  it('moving cancels a cast and refunds the GCD and the cost', () => {
    const { a, s, id } = setup('mage', 18);
    s.cast('firebolt', id);
    a.run(600);
    expect(s.p.self.gcdEnd).toBeGreaterThan(a.now);
    s.input.mx = 1;
    a.run(50);
    expect(a.events('castStop')).toMatchObject([{ src: s.p.id, abil: 'firebolt', reason: 'moved' }]);
    expect(s.p.self.gcdEnd).toBe(0);
    expect(s.p.self.res).toBe(s.p.self.mres);
    s.halt();
    a.run(2500);
    expect(fires(a, 'firebolt')).toBe(0);
  });

  it('allows slide-casting in the last moments, and only then', () => {
    for (const [remaining, completes] of [[SLIDE_CAST_MS - 50, true], [SLIDE_CAST_MS + 150, false]] as const) {
      const { a, s, id } = setup('mage', 18);
      s.cast('firebolt', id);
      a.run(5000, () => {
        if (s.p.casting && s.p.casting.end - a.now <= remaining) { s.input.mx = 1; }
        return s.input.mx === 1 && !s.p.casting;
      });
      expect(fires(a, 'firebolt'), `moving ${remaining} ms before the end`).toBe(completes ? 1 : 0);
    }
  });

  it('jumping cancels too, and casts are refused while running', () => {
    const { a, s, id } = setup('mage', 18);
    s.cast('firebolt', id);
    a.run(300);
    s.input.jump = true;
    a.run(50);
    expect(a.events('castStop')[0]?.reason).toBe('moved');
    a.run(1500);
    s.input.mx = 1;
    a.run(100);
    const req = s.cast('firebolt', id);
    a.run(50);
    expect(s.result(req)).toBe('moving');
    // Releasing the key is enough; nobody has to wait out the slide.
    s.halt();
    a.run(50);
    expect(Math.hypot(s.p.move.vx, s.p.move.vz)).toBeGreaterThan(0);
    const again = s.cast('firebolt', id);
    a.run(50);
    expect(s.result(again)).toBeNull();
  });

  it('stopCast ends the cast, clears the queue and refunds the GCD', () => {
    const { a, s, id } = setup('mage', 18);
    s.cast('firebolt', id);
    a.run(1200);
    s.cast('firebolt', id);
    a.run(50);
    s.do({ t: 'stopCast' });
    a.run(1000);
    expect(a.events('castStop').map((e) => e.reason)).toEqual(['cancelled']);
    expect(fires(a, 'firebolt')).toBe(0);
    expect(s.p.self).toMatchObject({ gcdEnd: 0, queued: null });
  });

  it('a stun stops casts, movement and new abilities', () => {
    const { a, s, id } = setup('mage', 18);
    s.cast('firebolt', id);
    a.run(300);
    const e = a.zone.enemies.get(id)!;
    // Enemies have no stun yet, so borrow the aura: the rule must hold for players too.
    applyStun(a, s, e.id);
    s.input.mx = 1;
    const x = s.p.move.x;
    const req = s.cast('arcane_blast', id);
    a.run(1000);
    expect(a.events('castStop')).toMatchObject([{ reason: 'stunned' }]);
    expect(s.p.move.x).toBe(x);
    expect(s.result(req)).toBe('stunned');
    a.run(1500);
    expect(s.p.move.x).toBeGreaterThan(x);
  });
});

describe('requirements', () => {
  it('measures range to the edge of the target, with tolerance', () => {
    const range = ABILITIES.firebolt!.range, radius = 0.5;
    for (const [dist, reason] of [[range + radius + 0.6, null], [range + radius + 1.0, 'range']] as const) {
      const { a, s, id } = setup('mage', dist);
      const req = s.cast('firebolt', id);
      a.run(50);
      expect(s.result(req)).toBe(reason);
    }
  });

  it('gives a player the target they still saw, but no shot around a corner', () => {
    const wall: Collider = { k: 'box', x: 0, z: 9, hx: 3, hz: 0.5, yaw: 0, h: 3 };
    const { a, s, id } = setup('mage', 18, [wall]);
    const e = a.zone.enemies.get(id)!;
    const at = (x: number, spd: number, trip: number): boolean => {
      s.p.oneWayMs = trip / 2;
      // Running into cover, from the right.
      e.move.x = x; e.move.yaw = -Math.PI / 2; e.spd = spd;
      return hadInSight(a.zone, s.p, e);
    };
    expect(at(8, 0, 0)).toBe(true);
    expect(at(5.6, 5, 200)).toBe(true);
    expect(at(5.6, 0, 200)).toBe(false);
    expect(at(2, 5, 200)).toBe(false);
    // A claimed trip of ten seconds counts as 300 ms.
    expect(at(2, 5, 10_000)).toBe(false);
  });

  it('needs line of sight, at the start and at the end of a cast', () => {
    const wall: Collider = { k: 'box', x: 0, z: 9, hx: 3, hz: 0.5, yaw: 0, h: 3 };
    const { a, s, id } = setup('mage', 18, [wall]);
    const req = s.cast('firebolt', id);
    a.run(50);
    expect(s.result(req)).toBe('los');
    s.p.move.x = 8;
    a.run(50);
    s.cast('firebolt', id);
    a.run(500);
    expect(s.p.casting).not.toBeNull();
    s.p.move.x = 0;
    a.run(1500);
    expect(a.events('castStop').map((e) => e.reason)).toEqual(['invalid']);
    // A knee-high fence blocks nothing.
    const low = setup('mage', 18, [{ ...wall, h: 1.1 }]);
    const ok = low.s.cast('firebolt', low.id);
    low.a.run(50);
    expect(low.s.result(ok)).toBeNull();
  });

  it('gates on resource, level, class and target', () => {
    const { a, s, id } = setup('warrior', 2.5);
    const ask = (abil: string, target: number | null = id): unknown => { const r = s.cast(abil, target); a.run(50); return s.result(r); };
    expect(ask('cleave')).toBe('resource');
    expect(ask('defensive_stance')).toBe('level');
    expect(ask('firebolt')).toBe('unknown');
    expect(ask('no_such_thing')).toBe('unknown');
    expect(ask('constructor')).toBe('unknown');
    expect(ask('shield_slam', null)).toBe('noTarget');
    expect(ask('shield_slam', 99_999)).toBe('noTarget');
    expect(ask('shield_slam', s.p.id)).toBe('badTarget');
    expect(ask('shield_slam')).toBeNull();
    expect(s.p.self.res).toBeGreaterThanOrEqual(15);
  });

  it('spends and regenerates resources by class data', () => {
    const { a, s, id } = setup('mage', 18);
    s.p.nextSwingAt = Infinity; // auto-attacks return a little mana
    s.cast('firebolt', id);
    a.run(1500);
    expect(120 - s.p.self.res).toBeCloseTo(ABILITIES.firebolt!.cost, -0.5);
    a.run(1000);
    expect(s.p.self.combat).toBe(true);
    const inCombat = s.p.self.res = 50;
    a.run(1000);
    expect(s.p.self.res - inCombat).toBeCloseTo(CLASSES.mage.resource.regen, 0);
  });

  it('blinks where the feet are going, or straight ahead, and never through a wall', () => {
    const from = (mx: number, mz: number, walls: Collider[] = []) => {
      const { a, s, id } = setup('mage', 18, walls);
      s.p.level = 2;
      s.face(id);
      a.run(50);
      const { x, z } = s.p.move;
      s.input.mx = mx; s.input.mz = mz;
      a.run(50);
      s.cast('blink', null);
      a.run(200, () => { s.input.mx = 0; s.input.mz = 0; });
      a.run(400);
      return { dx: s.p.move.x - x, dz: s.p.move.z - z };
    };
    // The enemy is at -z. Looking at it and standing still: towards it. Backing off: away from it.
    const still = from(0, 0), back = from(0, 1), side = from(1, 0);
    expect(still.dz).toBeLessThan(-11); expect(still.dz).toBeGreaterThan(-13.5);
    expect(back.dz).toBeGreaterThan(11); expect(Math.abs(back.dx)).toBeLessThan(0.1);
    expect(side.dx).toBeGreaterThan(11); expect(Math.abs(side.dz)).toBeLessThan(0.1);
    const wall = from(0, 1, [{ k: 'box', x: 0, z: 24, hx: 8, hz: 0.12, yaw: 0, h: 3 }]);
    expect(18 + wall.dz).toBeLessThan(24);
  });

  it('dashes start on the exact movement step and face away from the heading', () => {
    const { a, s, id } = setup('ranger', 10);
    s.face(id);
    a.run(50);
    const z = s.p.move.z;
    s.cast('disengage', null);
    a.run(1000);
    expect(s.p.move.z - z).toBeGreaterThan(8.4);
    expect(s.p.move.z - z).toBeLessThan(9.6);
    expect(a.events('dash')).toHaveLength(1);
    // Off the GCD, so it can be used mid-rotation.
    expect(s.p.self.gcdEnd).toBe(0);
  });
});

function applyStun(a: Arena, s: SimPlayer, by: number): void {
  applyAura(a.zone, s.p, 'shield_bash_stun', snapshotAttacker(a.zone.entities.get(by)!), a.now);
}
