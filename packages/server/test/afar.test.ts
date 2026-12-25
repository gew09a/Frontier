import { AFAR_BIG_M, AFAR_EVERY_TICKS, AFAR_M, AFAR_SLACK_M, AOI_ENTER, AOI_LEAVE, PLAYER_SPEED } from '@frontier/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { emptyField } from '../../../tests/bots/arena.ts';
import { createBot, type Bot } from '../../../tests/bots/client.ts';
import { bootServer, sleep } from './helpers.ts';

/** Whoever comes over the meadow is in sight long before one has to do with him, and nobody is told more about him than the eye could see. */
const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => { while (cleanup.length > 0) await cleanup.pop()!(); });

async function two(spawns: Parameters<typeof emptyField>[0] = []): Promise<{ s: Awaited<ReturnType<typeof bootServer>>; a: Bot; b: Bot; go(x: number): Promise<void> }> {
  const zone = emptyField(spawns, 300), s = await bootServer({ zones: [zone] });
  cleanup.push(() => s.close());
  const a = await createBot({ url: s.url, zoneDef: zone, name: 'Watcher' }), b = await createBot({ url: s.url, zoneDef: zone, name: 'Walker' });
  cleanup.push(() => a.close(), () => b.close());
  const go = async (x: number): Promise<void> => { b.send({ t: 'dev', cmd: { k: 'teleport', x, z: 0 } }); await b.waitFor(`teleport to ${x}`, () => Math.abs((b.server?.x ?? 0) - x) < 0.01); await sleep(300); };
  await a.waitFor('the other', () => a.entities.has(b.id));
  a.send({ t: 'dev', cmd: { k: 'teleport', x: 0, z: 0 } });
  await sleep(200);
  return { s, a, b, go };
}

describe('somebody far away', () => {
  it('is always in exactly one list, from the edge of sight to arm\'s length and back', async () => {
    const { s, a, b, go } = await two();
    b.send({ t: 'dev', cmd: { k: 'speed', factor: 4 } });
    await go(-AOI_ENTER + 6);
    const zone = s.world.startZone, me = zone.players.get(a.id)!, he = zone.players.get(b.id)!;
    let near = 0, afar = 0, wrong: string[] = [], late = 0, crossed = 0, was = 'near';
    a.onSnap = (snap) => {
      const d = Math.hypot(he.move.x - me.move.x, he.move.z - me.move.z), n = a.entities.has(b.id), f = a.afar.get(b.id);
      if (n && f) wrong.push(`both at ${d.toFixed(1)}`);
      // At this pace he comes six metres nearer between two words.
      if (!n && !f && d < AFAR_M - 8) wrong.push(`nowhere at ${d.toFixed(1)}`);
      if (n && d > AOI_LEAVE + 2) wrong.push(`near at ${d.toFixed(1)}`);
      if (f && d < AOI_ENTER - 2) wrong.push(`afar at ${d.toFixed(1)}`);
      const now = n ? 'near' : f ? 'afar' : 'gone';
      if (now !== was) { crossed++; was = now; }
      if (n) near++;
      if (f) { afar++; late = Math.max(late, Math.hypot(f.x - he.move.x, f.z - he.move.z)); expect(snap.tick - f.heard).toBeLessThanOrEqual(AFAR_EVERY_TICKS * 2 + 1); }
    };
    b.input.mx = -1; await b.waitFor('out of sight', () => was === 'gone', 20_000);
    expect(Math.hypot(he.move.x - me.move.x, he.move.z - me.move.z)).toBeGreaterThan(AFAR_M);
    b.input.mx = 1; await b.waitFor('back again', () => was === 'near', 20_000);
    a.onSnap = null;
    expect(wrong).toEqual([]);
    expect(near).toBeGreaterThan(5); expect(afar).toBeGreaterThan(40); expect(crossed).toBe(4);
    // Heard of twice and a half times a second, he is never drawn further from the truth than he walks in that time.
    expect(late).toBeLessThan(PLAYER_SPEED * 4 * 0.05 * (AFAR_EVERY_TICKS * 2 + 2));
  }, 60_000);

  it('is dressed and does what he does, and nothing is said about how he is or whom he is after', async () => {
    const { s, a, b, go } = await two();
    await go(110);
    const seen = () => a.afar.get(b.id)!;
    expect(seen()).toMatchObject({ k: 'player', d: 'warrior', n: 'Walker', st: 'idle', x: 110 });
    for (const secret of ['hp', 'mhp', 'tgt', 'cast', 'auras', 'spd', 'loot']) expect(seen()).not.toHaveProperty(secret);
    const p = s.world.startZone.players.get(b.id)!;
    b.send({ t: 'dev', cmd: { k: 'giveSet', ilvl: 30, rarity: 'epic' } });
    b.send({ t: 'dev', cmd: { k: 'level', level: 9 } });
    p.hp = 5;
    await a.waitFor('the news', () => seen().lvl === 9 && JSON.stringify(seen().gear) === JSON.stringify(p.wire.gear));
    expect(Object.keys(seen().gear!).length).toBeGreaterThan(3); expect(seen()).not.toHaveProperty('hp');
    // And that is all: whoever stands still is not mentioned.
    await sleep(500);
    let words = 0;
    a.onSnap = (m) => { if (m.afar) words++; };
    await sleep(1500);
    expect(words).toBe(0);
    await b.close();
    await a.waitFor('him to be gone', () => !a.afar.has(b.id), 3000);
  }, 40_000);

  it('comes near with everything there is to know, in the very snapshot in which he does', async () => {
    const { a, b, go } = await two();
    await go(AOI_LEAVE + 20);
    expect(a.entities.has(b.id)).toBe(false); expect(a.afar.has(b.id)).toBe(true);
    let met: unknown = null;
    a.onSnap = (m) => { for (const e of m.enter ?? []) if (e.id === b.id) met = e; };
    await go(AOI_ENTER - 5);
    expect(met).toMatchObject({ hp: expect.any(Number), mhp: expect.any(Number), auras: [], cast: null });
    expect(a.afar.has(b.id)).toBe(false);
  }, 40_000);

  it('is not given away while he hides in the ground; and big ones are seen from further off', async () => {
    const { s, a } = await two([{ enemy: 'cultist', x: 100, z: 0, roam: 0 }, { enemy: 'greymaw', x: AFAR_BIG_M - 15, z: 0, roam: 0 }, { enemy: 'wolf', x: -(AFAR_M + AFAR_SLACK_M + 5), z: 0, roam: 0 }]);
    const zone = s.world.startZone, of = (def: string) => [...zone.enemies.values()].find((e) => e.def.id === def)!;
    await a.waitFor('those in sight', () => a.afar.has(of('cultist').id));
    expect(a.afar.has(of('greymaw').id)).toBe(of('greymaw').def.rank !== 'normal'); expect(a.afar.has(of('wolf').id)).toBe(false);
    const hide = setInterval(() => { of('cultist').ai.doing = 'buried'; }, 5);
    await a.waitFor('it to be hidden', () => !a.afar.has(of('cultist').id), 3000).finally(() => clearInterval(hide));
  }, 40_000);
});
