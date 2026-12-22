import { ABILITIES, type InventoryState } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { createDatabase, createHero, play, ready, sleep, spawnServer, until, type ChildServer, type Hero } from './support.ts';

/**
 * The promise of this milestone, checked from the outside: a real server process, a real database,
 * a player who achieves something, and a process that dies.
 */
let db: string;
beforeAll(async () => { db = await createDatabase('restart'); });

interface Progress { level: number; xp: number; inv: InventoryState; x: number; z: number }
const inventory = (b: Bot): InventoryState => {
  let inv: InventoryState | null = null;
  for (const m of b.messages) if (m.t === 'welcome' || m.t === 'inv') inv = m.inv;
  return inv!;
};
const progress = (b: Bot): Progress => ({ level: b.me.lvl, xp: b.self.xp, inv: inventory(b), x: b.server!.x, z: b.server!.z });
const dev = (b: Bot, cmd: Extract<Parameters<Bot['send']>[0], { t: 'dev' }>['cmd']): void => b.send({ t: 'dev', cmd });

/** A real fight with real buttons, up to the last blow. */
async function fightSkirmisher(b: Bot): Promise<void> {
  const foe = [...b.entities.values()].filter((e) => e.d === 'skirmisher' && e.st !== 'dead').sort((p, q) => Math.hypot(p.x - b.me.x, p.z - b.me.z) - Math.hypot(q.x - b.me.x, q.z - b.me.z))[0]!;
  const before = b.events.filter((e) => e.e === 'xp').length;
  b.send({ t: 'target', id: foe.id });
  const limit = Date.now() + 45_000;
  while (b.entities.has(foe.id) && b.entities.get(foe.id)!.st !== 'dead') {
    if (Date.now() > limit) throw new Error(`the fight takes forever: ${JSON.stringify([b.me, b.entities.get(foe.id)])}`);
    const e = b.entities.get(foe.id)!;
    if (Math.hypot(e.x - b.predicted.x, e.z - b.predicted.z) > 2.2) b.moveToward(e.x, e.z);
    else {
      b.stop();
      b.input.yaw = Math.atan2(e.x - b.predicted.x, e.z - b.predicted.z);
      if (!b.self.auto) b.send({ t: 'auto', on: true });
      const press = (['shield_slam', 'cleave'] as const).find((a) => b.self.res >= ABILITIES[a]!.cost && !b.self.cds[a]);
      if (press && b.self.gcdEnd < b.serverNow()) b.cast(press, foe.id);
    }
    await sleep(100);
  }
  b.stop();
  await b.waitFor('experience', () => b.events.filter((e) => e.e === 'xp').length > before);
}

/** Kill, loot, equip, level up, move. */
async function adventure(b: Bot): Promise<void> {
  await b.waitFor('enemies', () => b.entities.size === 8);
  // Win or lose is not the question here: a second enemy joining in must not decide this test.
  dev(b, { k: 'god', on: true });
  await fightSkirmisher(b);
  expect(b.self.xp).toBeGreaterThan(0);

  // The champion always drops two items and is worth more than a level. Killing him takes three people, or a debug command.
  const boss = [...b.entities.values()].find((e) => e.d === 'champion')!;
  dev(b, { k: 'teleport', x: boss.x, z: boss.z + 3 });
  dev(b, { k: 'kill', id: boss.id });
  await b.waitFor('the champion to drop something', () => b.entities.get(boss.id)?.loot === true && b.me.lvl > 1);
  b.send({ t: 'loot', id: boss.id });
  await b.waitFor('loot', () => b.events.some((e) => e.e === 'loot'));
  const [first] = inventory(b).bag;
  b.send({ t: 'equip', uid: first!.uid });
  await b.waitFor('the item to be worn', () => inventory(b).gear[first!.slot]?.uid === first!.uid);
  dev(b, { k: 'teleport', x: 2, z: 11 });
  await b.waitFor('arrival', () => Math.abs(b.server!.z - 11) < 0.01);
}

const start = async (): Promise<{ child: ChildServer; http: string; url: string; api: Awaited<ReturnType<typeof ready>>['api'] }> => {
  const child = spawnServer({ DATABASE_URL: db });
  return { child, ...(await ready(child)) };
};
/** Same login as before the restart: tokens survive it too. */
const returnTo = async (hero: Hero): Promise<{ child: ChildServer; b: Bot }> => {
  const s = await start();
  return { child: s.child, b: await play(s.url, hero) };
};

describe('restart', () => {
  it('kill -9: level, gear and bag are intact, experience and position at most 5 s old', async () => {
    const s = await start();
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    await adventure(b);
    // Walk up and down, and write down when we were where.
    const trace: { t: number; x: number; z: number; xp: number }[] = [];
    b.onSnap = () => { trace.push({ t: Date.now(), x: b.server!.x, z: b.server!.z, xp: b.self.xp }); };
    for (let i = 0; i < 14; i++) { b.input.mx = i % 2 ? -1 : 1; await sleep(480); }
    dev(b, { k: 'giveItem', base: 'ember', ilvl: 3 });
    const had = inventory(b).bag.length;
    await b.waitFor('one more item', () => inventory(b).bag.length === had + 1);
    await sleep(1000);
    const before = progress(b);
    const died = Date.now();
    s.child.process.kill('SIGKILL');
    expect((await s.child.exited).signal).toBe('SIGKILL');

    const after = progress((await returnTo(hero)).b);
    expect(after.level).toBe(before.level);
    expect(after.level).toBeGreaterThan(1);
    expect(after.inv).toEqual(before.inv);
    expect(Object.values(after.inv.gear).filter(Boolean)).toHaveLength(1);
    expect(after.inv.bag.length).toBeGreaterThanOrEqual(2);
    expect(after.xp).toBe(before.xp);
    // Where we stood at some moment in the last five seconds (plus the time a save takes).
    const recent = trace.filter((p) => died - p.t < 5300);
    const off = Math.min(...recent.map((p) => Math.hypot(p.x - after.x, p.z - after.z)));
    expect(off).toBeLessThan(0.05);
    console.log(`kill -9: level ${after.level}, ${after.xp} xp, ${after.inv.bag.length} in the bag, 1 worn, position ${off.toFixed(3)} m off a point of the last 5 s`);
  }, 90_000);

  it('kill -9 a second after getting something, again and again: it is always there', async () => {
    let s = await start();
    const hero = await createHero(s.api, 'mage');
    let b = await play(s.url, hero);
    const mine: string[] = [];
    for (let round = 1; round <= 4; round++) {
      for (const base of ['staff', 'charm']) dev(b, { k: 'giveItem', base, ilvl: round });
      dev(b, { k: 'level', level: round + 1 });
      await b.waitFor('both items', () => inventory(b).bag.length === mine.length + 2 && b.me.lvl === round + 1);
      mine.push(...inventory(b).bag.slice(-2).map((i) => i.uid));
      await sleep(1000);
      s.child.process.kill('SIGKILL');
      await s.child.exited;
      s = await start();
      b = await play(s.url, hero);
      expect(inventory(b).bag.map((i) => i.uid)).toEqual(mine);
      expect(b.me.lvl).toBe(round + 1);
    }
    expect(new Set(mine).size).toBe(8);
  }, 90_000);

  const ways: [string, (c: ChildServer) => void][] = [['a parent asking over IPC', (c) => c.process.send!('shutdown')], ['the parent disappearing', (c) => c.process.disconnect()]];
  if (process.platform !== 'win32') ways.push(['SIGTERM', (c) => c.process.kill('SIGTERM')], ['SIGINT', (c) => c.process.kill('SIGINT')]);
  it.each(ways)('graceful, by %s: nothing is lost, not even the last moment', async (_, stop) => {
    const s = await start();
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    await adventure(b);
    b.input.mx = 1;
    await sleep(700);
    b.stop();
    await until('standing still', () => Math.hypot(b.server!.vx, b.server!.vz) === 0);
    // Experience alone is only saved every few seconds, so this exists nowhere but in memory.
    const foe = [...b.entities.values()].find((e) => e.d === 'cultist' && e.st !== 'dead')!;
    const xp = b.self.xp;
    dev(b, { k: 'kill', id: foe.id });
    await b.waitFor('experience', () => b.self.xp !== xp);
    const before = progress(b);
    stop(s.child);
    expect(await s.child.exited).toEqual({ code: 0, signal: null });
    expect(s.child.output()).toContain('everything saved');
    expect(b.closed).toMatchObject({ code: 1001 });

    const after = progress((await returnTo(hero)).b);
    expect({ ...after, x: 0, z: 0 }).toEqual({ ...before, x: 0, z: 0 });
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(0.001);
  }, 90_000);
});
