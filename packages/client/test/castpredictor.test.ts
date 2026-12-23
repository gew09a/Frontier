import { beforeEach, describe, expect, it } from 'vitest';
import { ABILITIES, GCD_MS, SLIDE_CAST_MS, hasted, plainBuild, resolveAbility, type Ability, type CastFailReason, type ClassId, type SelfState, type WireAura } from '@frontier/shared';
import type { ClientEvent } from '../src/contracts.ts';
import { CastPredictor } from '../src/game/CastPredictor.ts';

const everything = Object.fromEntries(Object.keys(ABILITIES).map((id) => [id, 1]));
const BUILDS = Object.fromEntries((['warrior', 'mage', 'ranger'] as ClassId[]).map((c) => [c, plainBuild(c, everything)]));
const ab = (id: string, using?: string[]): Ability => resolveAbility(id, BUILDS[ABILITIES[id]!.classId]!, using)!;
const OW = 60;

function setup() {
  const s = {
    now: 10_000,
    moving: false, movingFor: 16, alive: true, released: [] as string[], level: 20,
    auras: [] as WireAura[],
    self: { res: 100, mres: 100, gcdEnd: 0, cds: {} as Record<string, number>, stats: { power: 10, armor: 0, crit: 0, haste: 0, guard: 0, spirit: 0 }, known: everything } as SelfState,
    targetFail: null as CastFailReason | null,
    sent: [] as { req: number; abil: string; using: readonly string[] }[],
    events: [] as ClientEvent[],
    dashes: [] as string[],
  };
  let req = 0;
  const p = new CastPredictor({
    now: () => s.now, lead: () => OW, self: () => s.self, level: () => s.level, auras: () => s.auras, alive: () => s.alive, movingFor: () => (s.moving ? s.movingFor : 0),
    checkTarget: () => s.targetFail,
    send(abil, _target, using) { s.sent.push({ req: ++req, abil, using }); return req; },
    emit: (e) => { s.events.push(e); },
    startMovement(def) { if (def.id === 'disengage') s.dashes.push('start'); },
    cancelMovement() { s.dashes.push('cancel'); },
    confirmMovement() {},
    release(def) { s.released.push(def.id); },
  });
  const advance = (ms: number, step = 16) => { for (let t = 0; t < ms; t += step) { s.now += Math.min(step, ms - t); p.update(); } };
  const names = () => s.events.map((e) => ('abil' in e ? `${e.e}:${e.abil}` : e.e));
  return { s, p, advance, names };
}

describe('CastPredictor', () => {
  let t: ReturnType<typeof setup>;
  beforeEach(() => { t = setup(); });

  it('answers an instant on the same call: event, GCD, cooldown, message', () => {
    t.p.press(ab('arcane_blast'), 5);
    expect(t.names()).toEqual(['local:cast:arcane_blast']);
    expect(t.s.sent).toHaveLength(1);
    expect(t.p.gcdEnd).toBe(10_000 + GCD_MS);
    expect(t.p.cooldownEnd('arcane_blast')).toBe(10_000 + 9000);
  });

  it('is quicker with haste, by as much as the server', () => {
    t.s.self = { ...t.s.self, stats: { ...t.s.self.stats, haste: 0.25 } };
    t.p.press(ab('firebolt'), 5);
    expect(t.p.cast!.end - t.p.cast!.start).toBe(hasted(ab('firebolt').castMs, 0.25));
    expect(t.p.gcdEnd - t.p.gcdStart).toBe(hasted(GCD_MS, 0.25));
  });

  it('queues inside the last 400 ms of the GCD and chains without a gap', () => {
    t.p.press(ab('quick_shot'), 5);
    t.advance(500);
    t.p.press(ab('quick_shot'), 5);
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castFail', abil: 'quick_shot', reason: 'gcd' });
    expect(t.s.sent).toHaveLength(1);
    t.advance(200);
    t.p.press(ab('poison_arrow'), 5);
    expect(t.p.queued).toBe('poison_arrow');
    // Sent at once: the server's own queue fires it on its exact GCD edge.
    expect(t.s.sent).toHaveLength(2);
    t.advance(400);
    expect(t.p.queued).toBeNull();
    expect(t.names().filter((n) => n.startsWith('local:cast:'))).toEqual(['local:cast:quick_shot', 'local:cast:poison_arrow']);
    expect(t.p.gcdStart).toBe(10_000 + GCD_MS);
  });

  it('gives a spell queued behind a cast its full length', () => {
    t.p.press(ab('firebolt'), 5);
    t.advance(1300);
    t.p.press(ab('firebolt'), 5);
    t.advance(230);
    expect(t.names().slice(-2)).toEqual(['local:castEnd:firebolt', 'local:cast:firebolt']);
    expect(t.p.cast).toMatchObject({ start: 11_500, end: 13_000 });
  });

  it('runs a cast to the end and only then starts its cooldown', () => {
    t.p.press(ab('meteor'), 5);
    expect(t.p.cast).toMatchObject({ abil: 'meteor', start: 10_000, end: 12_000, confirmed: false });
    t.p.onCastResult(1, true, undefined);
    expect(t.p.cast!.confirmed).toBe(true);
    expect(t.p.cooldownEnd('meteor')).toBe(0);
    t.advance(2010);
    expect(t.p.cast).toBeNull();
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castEnd', abil: 'meteor', completed: true });
    expect(t.p.cooldownEnd('meteor')).toBe(12_000 + ab('meteor').cooldownMs);
  });

  it('does not line a spell up behind itself when it has a cooldown to wait for', () => {
    t.p.press(ab('meteor'), 5);
    t.advance(1800);
    t.p.press(ab('meteor'), 5);
    expect(t.p.queued).toBeNull();
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castFail', abil: 'meteor', reason: 'cooldown' });
    expect(t.p.cast?.abil).toBe('meteor');
  });

  it('cancels when moving early, allows slide-casting at the end', () => {
    t.p.press(ab('firebolt'), 5);
    t.advance(600);
    t.s.moving = true;
    t.advance(16);
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castEnd', abil: 'firebolt', completed: false });
    expect(t.p.gcdEnd).toBe(0);

    t.s.moving = false;
    t.p.press(ab('firebolt'), 5);
    t.advance(1500 - SLIDE_CAST_MS + 20);
    t.s.moving = true;
    t.advance(SLIDE_CAST_MS);
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castEnd', abil: 'firebolt', completed: true });
  });

  it('counts movement from its first step, even when one slow frame hides the finish', () => {
    t.p.press(ab('firebolt'), 5);
    t.advance(1200);
    // A 400 ms hitch: the first step was 300 ms before the end, too early to slide.
    t.s.now += 400; t.s.moving = true; t.s.movingFor = 400;
    t.p.update();
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castEnd', abil: 'firebolt', completed: false });
    expect(t.s.released).toEqual([]);
  });

  it('launches instants at once and cast spells when the bar completes', () => {
    t.p.press(ab('arcane_blast'), 5);
    expect(t.s.released).toEqual(['arcane_blast']);
    t.advance(1000);
    t.p.press(ab('firebolt'), 5);
    expect(t.s.released).toHaveLength(1);
    t.advance(1510);
    expect(t.s.released).toEqual(['arcane_blast', 'firebolt']);
  });

  it('fires a queued instant on the run when movement cancels the cast before it', () => {
    t.p.press(ab('firebolt'), 5);
    t.advance(1150);
    t.p.press(ab('arcane_blast'), 5);
    expect(t.p.queued).toBe('arcane_blast');
    t.s.moving = true;
    t.advance(16);
    expect(t.names().slice(-2)).toEqual(['local:castEnd:firebolt', 'local:cast:arcane_blast']);
    expect(t.s.sent.map((x) => x.abil)).toEqual(['firebolt', 'arcane_blast', 'arcane_blast']);
  });

  it('does not let the late stop of a cancelled cast kill the next one', () => {
    t.p.press(ab('firebolt'), 5);
    t.s.moving = true; t.advance(16); t.s.moving = false;
    t.p.press(ab('firebolt'), 5);
    expect(t.p.cast).not.toBeNull();
    // News about the first cast, one round trip later.
    t.p.onCastStart('firebolt');
    t.p.onCastStop('firebolt', 'moved');
    expect(t.p.cast).not.toBeNull();
    t.p.onCastStart('firebolt');
    t.p.onCastStop('firebolt', 'interrupted');
    expect(t.p.cast).toBeNull();
  });

  it('calls back a spell the server stopped after our bar was full', () => {
    t.p.press(ab('firebolt'), 5);
    t.p.onCastStart('firebolt');
    t.advance(1510);
    t.p.onCastStop('firebolt', 'invalid');
    expect(t.names().slice(-2)).toEqual(['local:castEnd:firebolt', 'local:rollback:firebolt']);
  });

  it('forgives pressing a cast key a moment before letting go of W', () => {
    t.s.moving = true;
    t.p.press(ab('firebolt'), 5);
    expect(t.p.queued).toBe('firebolt');
    expect(t.s.sent).toHaveLength(0);
    t.advance(80);
    t.s.moving = false;
    t.advance(16);
    expect(t.p.cast?.abil).toBe('firebolt');
    expect(t.s.sent).toHaveLength(1);
  });

  it('refuses a cast on the run once the grace is over', () => {
    t.s.moving = true;
    t.p.press(ab('firebolt'), 5);
    t.advance(300);
    expect(t.s.events).toEqual([{ e: 'local:castFail', abil: 'firebolt', reason: 'moving' }]);
    expect(t.s.sent).toHaveLength(0);
  });

  it('rolls everything back when the server refuses', () => {
    t.p.press(ab('arcane_blast'), 5);
    t.p.onCastResult(1, false, 'range');
    expect(t.p.gcdEnd).toBe(0);
    expect(t.p.cooldownEnd('arcane_blast')).toBe(0);
    expect(t.names().slice(1)).toEqual(['local:rollback:arcane_blast', 'local:castFail:arcane_blast']);

    t.p.press(ab('firebolt'), 5);
    t.p.onCastResult(2, false, 'los');
    expect(t.p.cast).toBeNull();
  });

  it('stays quiet about lost timing races', () => {
    t.p.press(ab('quick_shot'), 5);
    t.p.onCastResult(1, false, 'gcd');
    expect(t.names()).toEqual(['local:cast:quick_shot', 'local:rollback:quick_shot']);
  });

  it('drops a queued cast the server refused, without a rollback', () => {
    t.p.press(ab('quick_shot'), 5);
    t.advance(700);
    t.p.press(ab('poison_arrow'), 5);
    t.p.onCastResult(2, false, 'range');
    expect(t.p.queued).toBeNull();
    t.advance(500);
    expect(t.names()).toEqual(['local:cast:quick_shot', 'local:castFail:poison_arrow']);
  });

  it('ignores server timers that only differ by the trip', () => {
    t.p.press(ab('arcane_blast'), 5);
    t.p.onCastResult(1, true, undefined);
    t.p.onSelf({ gcdEnd: 10_000 + OW + 40 + GCD_MS, cds: { arcane_blast: 10_000 + OW + 40 + 9000 } });
    expect(t.p.gcdEnd).toBe(10_000 + GCD_MS);
    expect(t.p.cooldownEnd('arcane_blast')).toBe(19_000);
  });

  it('adopts server timers that really differ', () => {
    t.p.onSelf({ gcdEnd: 0, cds: { taunt: 15_000 } });
    expect(t.p.cooldownEnd('taunt')).toBe(15_000 - OW);
    t.p.onSelf({ cds: {} });
    t.advance(400);
    t.p.onSelf({ cds: {} });
    expect(t.p.cooldownEnd('taunt')).toBe(0);
  });

  it('does not let an old snapshot undo a fresh key press', () => {
    t.p.press(ab('arcane_blast'), 5);
    t.p.onSelf({ gcdEnd: 0, cds: {} });
    expect(t.p.gcdEnd).toBe(11_000);
    expect(t.p.cooldownEnd('arcane_blast')).toBe(19_000);
  });

  it('keeps a cooldown whose key press is still on its way, however long that takes', () => {
    t.p.press(ab('shield_slam'), 5);
    t.p.press(ab('taunt'), 5);
    t.advance(900);
    // The answer to the first press comes with a list that cannot know about the second.
    t.p.onCastResult(1, true, undefined);
    t.p.onSelf({ cds: { shield_slam: 10_000 + OW + ab('shield_slam').cooldownMs } });
    expect(t.p.cooldownEnd('taunt')).toBe(10_000 + ab('taunt').cooldownMs);
    // Answered, and now it is missing from the list: that is news.
    t.p.onCastResult(2, true, undefined);
    t.p.onSelf({ cds: {} });
    expect(t.p.cooldownEnd('taunt')).toBe(0);
  });

  it('keeps the cooldown of a queued ability until the server says that it started', () => {
    t.p.press(ab('cleave'), null);
    t.p.onCastResult(1, true, undefined);
    t.advance(700);
    t.p.press(ab('shield_slam'), 5);
    t.p.onCastResult(2, true, undefined, true);
    t.advance(700);
    expect(t.names()).toContain('local:cast:shield_slam');
    const end = t.p.cooldownEnd('shield_slam');
    expect(end).toBeGreaterThan(t.s.now);
    // Something else has just cooled down over there, so a new list comes, still without mine.
    t.p.onSelf({ cds: {} });
    expect(t.p.cooldownEnd('shield_slam')).toBe(end);
    t.p.onCastResult(2, true, undefined);
    t.p.onSelf({ cds: { shield_slam: end + OW } });
    expect(t.p.cooldownEnd('shield_slam')).toBe(end);
  });

  it('loses the spell in hand when put down elsewhere, but not the cooldowns', () => {
    t.p.press(ab('arcane_blast'), 5);
    t.advance(1100);
    t.p.press(ab('firebolt'), 5);
    expect(t.p.cast?.abil).toBe('firebolt');
    t.p.displaced();
    expect(t.p.cast).toBeNull();
    expect(t.p.cooldownEnd('arcane_blast')).toBe(19_000);
    // The server's word that the cast ended comes later and must not undo anything else.
    t.p.onCastStop('firebolt', 'cancelled');
    expect(t.p.cooldownEnd('arcane_blast')).toBe(19_000);
  });

  /**
   * On a busy machine the server starts an ability late, and its timers arrive while our own request
   * is still unanswered. Ours then run out first, and the next press is refused.
   */
  describe('when the server is still cooling down and we are not', () => {
    const refusedAt = (ability: string, reason: CastFailReason) => {
      t.p.press(ab(ability), 5);
      t.p.onCastResult(t.s.sent.at(-1)!.req, false, reason);
    };

    it('takes the cooldown from the server instead of forgetting it', () => {
      t.s.self.cds = { arcane_blast: 14_000 };
      t.s.self.gcdEnd = 0;
      refusedAt('arcane_blast', 'cooldown');
      expect(t.p.cooldownEnd('arcane_blast')).toBe(14_000 - OW);
      expect(t.p.gcdEnd).toBe(0);
      // Mashing the button must not go over the wire again and again.
      for (let i = 0; i < 40; i++) { t.advance(50); t.p.press(ab('arcane_blast'), 5); }
      expect(t.s.sent).toHaveLength(1);
      t.advance(2000);
      t.p.press(ab('arcane_blast'), 5);
      expect(t.s.sent).toHaveLength(2);
    });

    it('does the same for the global cooldown', () => {
      t.s.self.cds = {};
      t.s.self.gcdEnd = 10_900;
      refusedAt('quick_shot', 'gcd');
      expect(t.p.gcdEnd).toBe(10_900 - OW);
      t.p.press(ab('quick_shot'), 5);
      expect(t.s.sent).toHaveLength(1);
    });

    it('holds back for a moment when the server has not said how long', () => {
      t.s.self.cds = {};
      t.s.self.gcdEnd = 0;
      refusedAt('taunt', 'cooldown');
      expect(t.p.cooldownEnd('taunt')).toBeGreaterThan(t.s.now + OW);
      // Then it does.
      t.s.self.cds = { taunt: 15_000 };
      t.p.onSelf({ cds: t.s.self.cds });
      expect(t.p.cooldownEnd('taunt')).toBe(15_000 - OW);
    });

    it('learns of a late start as soon as its request is answered, before anything is refused', () => {
      t.p.press(ab('arcane_blast'), 5);
      // Started 400 ms late over there; the timers overtake the answer.
      t.s.self.cds = { arcane_blast: 10_400 + OW + 9000 };
      t.s.self.gcdEnd = 10_400 + OW + GCD_MS;
      t.p.onSelf({ gcdEnd: t.s.self.gcdEnd, cds: t.s.self.cds });
      expect(t.p.cooldownEnd('arcane_blast')).toBe(19_000);
      t.p.onCastResult(1, true, undefined);
      expect(t.p.cooldownEnd('arcane_blast')).toBe(19_400);
      expect(t.p.gcdEnd).toBe(10_400 + GCD_MS);
    });

    it('still forgets a cooldown that began with a press refused for another reason', () => {
      t.s.self.cds = {};
      refusedAt('arcane_blast', 'range');
      expect(t.p.cooldownEnd('arcane_blast')).toBe(0);
    });
  });

  it('checks resources including what is already in flight', () => {
    t.s.self.res = 30;
    t.p.press(ab('arcane_blast'), 5);
    t.advance(1000);
    t.p.press(ab('frost_nova'), null);
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castFail', abil: 'frost_nova', reason: 'resource' });
  });

  it('counts what is spent but not yet confirmed, including the cast that is still running', () => {
    t.s.self.res = 100;
    t.p.press(ab('aimed_shot'), 5);
    expect(t.p.pendingCost).toBe(0);
    t.advance(1200);
    // 100 - 55 leaves 45: a second one can never go off, so do not pretend.
    t.p.press(ab('aimed_shot'), 5);
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castFail', abil: 'aimed_shot', reason: 'resource' });
    t.advance(220);
    expect(t.p.pendingCost).toBe(55);
    t.s.self.res = 45;
    t.p.onFired('aimed_shot');
    expect(t.p.pendingCost).toBe(0);
  });

  it('is quiet when the target died while the key press travelled', () => {
    t.p.press(ab('quick_shot'), 5);
    t.p.onCastResult(1, false, 'badTarget');
    expect(t.names()).toEqual(['local:cast:quick_shot', 'local:rollback:quick_shot']);
  });

  it('does not push a spell out of the server queue that has only just started here', () => {
    t.p.press(ab('shield_bash'), 5);
    t.p.press(ab('cleave'), null);
    t.advance(8900);
    t.p.press(ab('cleave'), null);
    t.advance(700);
    t.p.press(ab('cleave'), null);
    t.advance(304);
    const sent = t.s.sent.length;
    // Bash has ~100 ms left and must wait; the cleave starts on the server only about now.
    t.p.press(ab('shield_bash'), 5);
    expect(t.p.queued).toBe('shield_bash');
    expect(t.s.sent).toHaveLength(sent);
    t.advance(64);
    expect(t.s.sent).toHaveLength(sent + 1);
  });

  it('keeps an off-GCD ability that waits for its cooldown when a GCD ability goes off', () => {
    t.p.press(ab('taunt'), 5);
    t.advance(7700);
    t.p.press(ab('taunt'), 5);
    expect(t.p.queued).toBe('taunt');
    t.p.press(ab('cleave'), null);
    expect(t.names().at(-1)).toBe('local:cast:cleave');
    expect(t.p.queued).toBe('taunt');
    t.advance(320);
    expect(t.names().at(-1)).toBe('local:cast:taunt');
  });

  it('follows a queued spell the server started before our own frame got to it', () => {
    t.p.press(ab('quick_shot'), 5);
    t.advance(800);
    t.p.press(ab('quick_shot'), 5);
    t.p.onCastResult(2, true, undefined, true);
    t.advance(195);
    // 5 ms to go here, but the server is already there.
    t.p.onCastResult(2, true, undefined, false);
    t.p.onSelf({ gcdEnd: 10_000 + 2000 + OW });
    expect(t.names()).toEqual(['local:cast:quick_shot', 'local:cast:quick_shot']);
    t.advance(100);
    expect(t.names()).toHaveLength(2);
  });

  it('absorbs mashing: one queued spell, one message', () => {
    t.p.press(ab('cleave'), null);
    t.advance(700);
    for (let i = 0; i < 8; i++) { t.p.press(ab('cleave'), null); t.advance(30); }
    expect(t.s.sent).toHaveLength(2);
    t.advance(100);
    expect(t.names()).toEqual(['local:cast:cleave', 'local:cast:cleave']);
  });

  it('starts what is due before looking at a key that arrives after a slow frame', () => {
    t.p.press(ab('quick_shot'), 5);
    t.advance(800);
    t.p.press(ab('quick_shot'), 5);
    // A 300 ms hitch: the queued shot is overdue when the next key event is handled.
    t.s.now += 300;
    t.p.press(ab('quick_shot'), 5);
    expect(t.s.sent).toHaveLength(2);
    expect(t.names()).toEqual(['local:cast:quick_shot', 'local:cast:quick_shot']);
    // A different button at that moment simply finds the GCD running.
    t.advance(700); t.p.press(ab('quick_shot'), 5);
    t.s.now += 300;
    t.p.press(ab('poison_arrow'), 5);
    expect(t.names().slice(-2)).toEqual(['local:cast:quick_shot', 'local:castFail:poison_arrow']);
  });

  it('weaves off-GCD abilities without losing the queue', () => {
    t.p.press(ab('cleave'), null);
    t.advance(700);
    t.p.press(ab('shield_slam'), 5);
    t.p.press(ab('shield_bash'), 5);
    expect(t.names().at(-1)).toBe('local:cast:shield_bash');
    expect(t.p.queued).toBe('shield_slam');
  });

  it('holds a dash locally until it can start on a known step', () => {
    t.p.press(ab('disengage'), null);
    expect(t.s.dashes).toEqual(['start']);
    t.p.onCastResult(1, true, undefined);
    t.advance(12_000 - 300);
    t.p.press(ab('disengage'), null);
    expect(t.s.sent).toHaveLength(1);
    t.advance(320);
    expect(t.s.sent).toHaveLength(2);
    expect(t.s.dashes).toEqual(['start', 'start']);
  });

  it('undoes a refused dash', () => {
    t.p.press(ab('disengage'), null);
    t.p.onCastResult(1, false, 'stunned');
    expect(t.s.dashes).toEqual(['start', 'cancel']);
  });

  it('stops for stuns, death, interrupts and the player', () => {
    const start = () => { t.s.alive = true; t.s.auras = []; t.p.reset(); t.p.press(ab('firebolt'), 5); expect(t.p.cast).not.toBeNull(); };
    start(); t.s.auras = [{ id: 'shield_bash_stun', src: 1, end: 0, dur: 2000, n: 1 }]; t.p.update(); expect(t.p.cast).toBeNull();
    start(); t.s.alive = false; t.p.update(); expect(t.p.cast).toBeNull();
    start(); t.p.onCastStart('firebolt'); t.p.onCastStop('firebolt', 'interrupted'); expect(t.p.cast).toBeNull();
    start(); expect(t.p.stop()).toBe(true); expect(t.p.cast).toBeNull(); expect(t.p.stop()).toBe(false);
  });

  it('checks level, stun, death and target before anything else', () => {
    t.s.level = 1;
    t.p.press(ab('volley'), 5);
    t.s.level = 20; t.s.targetFail = 'range';
    t.p.press(ab('volley'), 5);
    t.s.alive = false;
    t.p.press(ab('volley'), 5);
    expect(t.s.events.map((e) => (e as { reason?: string }).reason)).toEqual(['level', 'range', 'dead']);
    expect(t.s.sent).toHaveLength(0);
  });
});
