import { describe, expect, it } from 'vitest';
import type { GameEvent } from '@frontier/shared';
import { createEventBus } from '../src/game/EventBus.ts';
import { createDirector, SWING_LEAD_MS, type BeatSink, type FireEvent } from '../src/render/vfx/director.ts';
import { flightProgress, stepFlight } from '../src/render/vfx/flight.ts';

const ME = 1, FOE = 2;

describe('projectile timing', () => {
  it('arrives exactly at hitAt at any frame rate, even at a moving target', () => {
    for (const dt of [4, 16.7, 50, 133]) {
      const p = { x: 0, y: 1, z: 0 }, target = { x: 20, y: 1.2, z: 0 };
      let now = 0, arrived = -1;
      while (arrived < 0) { now += dt; target.z = now * 0.005; if (stepFlight(p, target, now, dt, 770)) arrived = now; }
      expect(arrived).toBeGreaterThanOrEqual(770);
      expect(arrived).toBeLessThan(770 + dt);
      expect(p).toEqual(target);
    }
  });

  it('flies at constant speed toward a still target', () => {
    const p = { x: 0, y: 0, z: 0 }, t = { x: 10, y: 0, z: 0 };
    const xs: number[] = [];
    for (let now = 10; now <= 100; now += 10) { stepFlight(p, t, now, 10, 100); xs.push(p.x); }
    xs.forEach((x, i) => expect(x).toBeCloseTo(i + 1, 6));
  });

  it('absorbs a later hitAt as a change of speed, never of position', () => {
    const p = { x: 0, y: 0, z: 0 }, t = { x: 10, y: 0, z: 0 };
    let hitAt = 500, last = 0, biggest = 0;
    for (let now = 10; now <= 560; now += 10) {
      if (now === 300) hitAt = 560;
      stepFlight(p, t, now, 10, hitAt);
      biggest = Math.max(biggest, p.x - last);
      expect(p.x).toBeGreaterThanOrEqual(last);
      last = p.x;
    }
    expect(biggest).toBeLessThan(0.21);
    expect(p.x).toBe(10);
    expect(flightProgress(560, 0, hitAt)).toBe(1);
  });
});

function stage() {
  const bus = createEventBus(), log: string[] = [];
  let now = 0;
  const d = createDirector(bus, () => now, () => ME, (_ev, def) => (def?.projectileSpeed ?? 0) > 0);
  const sink: BeatSink = {
    press: (a) => log.push(`press ${a}`), release: (ev) => log.push(`release ${ev.abil}`), swing: () => log.push('swing'), contact: () => log.push('contact'),
    launch: () => log.push('launch'), expire: () => log.push('expire'), fizzle: () => log.push('fizzle'), hit: (h) => log.push(h.late ? 'late' : h.flight ? 'burst' : 'hit'),
    heal: () => log.push('heal'), warn: () => log.push('warn'), warnLand: () => log.push('land'), warnStop: () => log.push('stop'),
  };
  d.listen(sink);
  return {
    bus, log, d,
    at(t: number) { now = t; d.update(t); },
    fire(abil: string, hitAt: number, target: number | null = FOE): FireEvent { const ev: FireEvent = { e: 'fire', src: ME, abil, target, x: 0, z: 0, yaw: 0, at: now, hitAt }; bus.emit(ev); return ev; },
    dmg(abil: string | null) { bus.emit({ e: 'dmg', src: ME, dst: FOE, abil, amt: 5, crit: false, school: 'fire', kind: abil ? 'direct' : 'auto' } satisfies GameEvent); },
  };
}

describe('director', () => {
  it('launches once per attack and bursts with the damage, not with the clock', () => {
    const s = stage();
    s.bus.emit({ e: 'local:cast', abil: 'arcane_blast', target: FOE, instant: true });
    const ev = s.fire('arcane_blast', 300);
    s.at(290);
    ev.hitAt = 340; // refined in place by the game core
    s.at(320);
    expect(s.log).toEqual(['press arcane_blast', 'release arcane_blast', 'launch']);
    s.at(340); s.dmg('arcane_blast');
    expect(s.log.at(-1)).toBe('burst');
    s.dmg('arcane_blast');
    expect(s.log.at(-1)).toBe('late');
  });

  it('shows the leap of a warned blow when it leaves the ground, and not again when it lands', () => {
    const s = stage(), leap = { abil: 'e_pounce', x: 0, z: 0, yaw: 0 };
    s.bus.emit({ e: 'dash', id: ME, leap });
    expect(s.log).toEqual(['release e_pounce']);
    s.at(460); s.fire('e_pounce', 460, null);
    expect(s.log.filter((l) => l === 'release e_pounce')).toHaveLength(1);
    // Called off in the air: the next one starts afresh.
    s.bus.emit({ e: 'dash', id: ME, leap });
    s.bus.emit({ e: 'castStop', src: ME, abil: 'e_pounce', reason: 'interrupted' });
    s.fire('e_pounce', 900, null);
    expect(s.log.filter((l) => l === 'release e_pounce')).toHaveLength(3);
  });

  it('takes a refused cast back without an impact', () => {
    const s = stage();
    s.fire('quick_shot', 400);
    s.at(70);
    s.bus.emit({ e: 'local:rollback', abil: 'quick_shot' });
    s.at(2000);
    expect(s.log).toEqual(['release quick_shot', 'launch', 'fizzle']);
    expect(s.d.flights).toHaveLength(0);
  });

  it('ends a shot at a dead target quietly', () => {
    const s = stage();
    s.fire('firebolt', 200);
    s.at(210);
    expect(s.log).not.toContain('expire');
    s.at(400);
    expect(s.log.filter((l) => l === 'expire')).toHaveLength(1);
    expect(s.log).not.toContain('burst');
  });

  it('lands two shots in the order they were loosed', () => {
    const s = stage();
    const a = s.fire('quick_shot', 200), b = s.fire('quick_shot', 260);
    s.at(200); s.dmg('quick_shot');
    expect(s.d.flights.find((f) => f.fire === a)!.landed).toBeGreaterThan(0);
    expect(s.d.flights.find((f) => f.fire === b)!.landed).toBe(0);
  });

  it('shows the blade before the spark, whichever message comes first', () => {
    const s = stage();
    s.fire('shield_slam', 200);
    s.at(200 - SWING_LEAD_MS - 5);
    expect(s.log).not.toContain('swing');
    s.at(200 - SWING_LEAD_MS + 5);
    expect(s.log).toContain('swing');
    s.at(200);
    expect(s.log).not.toContain('contact');
    s.dmg('shield_slam');
    expect(s.log.slice(-3)).toEqual(['swing', 'contact', 'hit']);

    const early = stage();
    early.fire('cleave', 500, null);
    early.dmg('cleave'); early.dmg('cleave');
    expect(early.log).toEqual(['release cleave', 'swing', 'contact', 'hit', 'hit']);
  });

  it('lands warnings at their end and treats a teleStop at the end as tidying up', () => {
    const s = stage();
    const tele = (id: number): GameEvent => ({ e: 'tele', id, src: FOE, abil: 'e_ground_slam', shape: { k: 'circle', r: 5 }, x: 0, z: 0, yaw: 0, start: 0, end: 1000 });
    s.bus.emit(tele(1)); s.bus.emit(tele(2));
    s.at(500); s.bus.emit({ e: 'teleStop', id: 1 });
    s.at(970); s.bus.emit({ e: 'teleStop', id: 2 });
    s.at(999); expect(s.log).toEqual(['warn', 'warn', 'stop']);
    s.at(1000); expect(s.log.at(-1)).toBe('land');
    s.at(2000); expect(s.d.warnings).toHaveLength(0);
  });
});
