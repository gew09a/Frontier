import { PLAYER_SPEED } from '@frontier/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { emptyField } from '../../../tests/bots/arena.ts';
import { createBot, type Bot } from '../../../tests/bots/client.ts';
import { applyAura, removeAuras } from '../src/sim/combat/auras.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { PlayerEntity } from '../src/sim/entities.ts';
import { NEUTRAL_MODS } from '../src/sim/combat/model.ts';
import { bootServer, sleep } from './helpers.ts';

/**
 * Being slowed, freed, stunned or moved in the middle of a run, over a real socket with latency.
 * Before speed changes were announced, a slow at 120 ms pulled its victim back by about 40 cm.
 */
const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => { while (cleanup.length > 0) await cleanup.pop()!(); });

/** Below this nobody sees or feels a correction. */
const FELT_M = 0.03;

async function runner(rtt: number): Promise<{ b: Bot; p: PlayerEntity; slow(): void; free(): void }> {
  const zone = emptyField([], 60);
  const s = await bootServer({ zones: [zone], simLatencyMs: rtt, simJitterMs: rtt > 0 ? 8 : 0 });
  cleanup.push(() => s.close());
  const b = await createBot({ url: s.url, zoneDef: zone });
  cleanup.push(() => b.close());
  const z = s.world.startZone, p = z.players.get(b.id)!;
  // The server needs a ping or two to know this line.
  await b.waitFor('a measured line', () => rtt === 0 || p.oneWayMs > rtt / 2 - 12, 8000);
  b.input.mx = 1;
  await sleep(500);
  b.resetStats();
  return {
    b, p,
    slow: () => applyAura(z, p, 'brute_daze', snapshotAttacker(p), z.now),
    free: () => { removeAuras(z, p, () => true); },
  };
}
const running = (p: PlayerEntity) => p.control.pace.spd;

describe.each([0, 120, 200])('a change of speed at %i ms round trip', (rtt) => {
  it('is not felt as a correction when a slow lands mid-run, nor when it ends', async () => {
    const { b, p, slow } = await runner(rtt);
    slow();
    await b.waitFor('the slow', () => running(p) === PLAYER_SPEED * 0.5, 1000);
    await b.waitFor('the end of it', () => running(p) === PLAYER_SPEED, 4000);
    await sleep(300 + rtt);
    const e = b.reconcileStats();
    expect(e.count).toBeGreaterThan(30);
    expect(e.max, 'largest correction in metres').toBeLessThan(FELT_M);
  });

  it('is not felt when it is taken back before it was due', async () => {
    const { b, p, slow, free } = await runner(rtt);
    for (const wait of [0, 60, 120, 180]) {
      slow();
      await sleep(wait);
      free();
      await b.waitFor('full speed again', () => running(p) === PLAYER_SPEED && p.control.pace.next === null, 2000);
    }
    await sleep(300 + rtt);
    expect(b.reconcileStats().max, 'largest correction in metres').toBeLessThan(FELT_M);
  });
});

describe('a leap', () => {
  it('pressed again before the first answer has come is predicted once, as the server does it once', async () => {
    const zone = emptyField([], 60), s = await bootServer({ zones: [zone], simLatencyMs: 300, simJitterMs: 0 });
    cleanup.push(() => s.close());
    const b = await createBot({ url: s.url, zoneDef: zone, classId: 'ranger' });
    cleanup.push(() => b.close());
    await sleep(700);
    b.resetStats();
    for (let i = 0; i < 3; i++) { b.cast('disengage', null); await sleep(90); }
    await sleep(1200);
    expect(b.messages.filter((m) => m.t === 'castResult' && m.ok)).toHaveLength(1);
    expect(b.reconcileStats().max, 'largest correction in metres').toBeLessThan(FELT_M);
  });
});

describe('what cannot wait', () => {
  it('a stun inside the notice of a slow holds at once and forgets the slow', async () => {
    const { b, p, slow } = await runner(120);
    slow();
    await sleep(60);
    p.mods = { ...NEUTRAL_MODS, speed: 0, stunned: true };
    await sleep(60);
    expect(p.control.pace).toEqual({ spd: 0, next: null });
    const x = p.move.x;
    await sleep(300);
    expect(p.move.x - x).toBeLessThan(0.3);
    expect(b.predicted.x - p.move.x).toBeLessThan(0.3);
  });

  it('a teleport inside the notice of a slow starts clean at the speed that is true there', async () => {
    const { b, p, slow } = await runner(120);
    slow();
    await sleep(60);
    b.send({ t: 'dev', cmd: { k: 'teleport', x: -20, z: 5 } });
    await b.waitFor('teleport', () => Math.abs(b.predicted.x + 20) < 4 && Math.abs(b.predicted.z - 5) < 1);
    expect(running(p)).toBe(PLAYER_SPEED * 0.5);
    await sleep(500);
    b.resetStats();
    await sleep(500);
    expect(b.reconcileStats().max).toBeLessThan(FELT_M);
  });
});
