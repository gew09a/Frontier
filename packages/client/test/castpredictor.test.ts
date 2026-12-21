import { beforeEach, describe, expect, it } from 'vitest';
import { ABILITIES, GCD_MS, SLIDE_CAST_MS, type CastFailReason, type PlayerAbilityDef, type SelfState, type WireAura } from '@frontier/shared';
import type { ClientEvent } from '../src/contracts.ts';
import { CastPredictor } from '../src/game/CastPredictor.ts';

const ab = (id: string): PlayerAbilityDef => ABILITIES[id]!;
const OW = 60;

function setup() {
  const s = {
    now: 10_000,
    moving: false, alive: true, level: 20,
    auras: [] as WireAura[],
    self: { res: 100, mres: 100 } as SelfState,
    targetFail: null as CastFailReason | null,
    sent: [] as { req: number; abil: string }[],
    events: [] as ClientEvent[],
    dashes: [] as string[],
  };
  let req = 0;
  const p = new CastPredictor({
    now: () => s.now, lead: () => OW, self: () => s.self, level: () => s.level, auras: () => s.auras, alive: () => s.alive, moving: () => s.moving,
    checkTarget: () => s.targetFail,
    send(abil) { s.sent.push({ req: ++req, abil }); return req; },
    emit: (e) => { s.events.push(e); },
    startMovement(def) { if (def.id === 'disengage') s.dashes.push('start'); },
    cancelMovement() { s.dashes.push('cancel'); },
    confirmMovement() {},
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

  it('runs a cast to the end and only then starts its cooldown', () => {
    t.p.press(ab('group_mend'), null);
    expect(t.p.cast).toMatchObject({ abil: 'group_mend', start: 10_000, end: 12_000, confirmed: false });
    t.p.onCastResult(1, true, undefined);
    expect(t.p.cast!.confirmed).toBe(true);
    expect(t.p.cooldownEnd('group_mend')).toBe(0);
    t.advance(2010);
    expect(t.p.cast).toBeNull();
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castEnd', abil: 'group_mend', completed: true });
    expect(t.p.cooldownEnd('group_mend')).toBe(12_000 + 6000);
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

  it('checks resources including what is already in flight', () => {
    t.s.self.res = 30;
    t.p.press(ab('arcane_blast'), 5);
    t.advance(1000);
    t.p.press(ab('renewing_light'), 1);
    expect(t.s.events.at(-1)).toEqual({ e: 'local:castFail', abil: 'renewing_light', reason: 'resource' });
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
    start(); t.p.onCastStop('firebolt', 'interrupted'); expect(t.p.cast).toBeNull();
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
