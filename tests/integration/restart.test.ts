import { beforeAll, describe, expect, it } from 'vitest';
import { adventure, dev, inventory, progress, returnTo, start } from './adventure.ts';
import { createDatabase, createHero, play, sleep, until, type ChildServer } from './support.ts';

/**
 * The promise of M3, checked from the outside: a real server process, a real database, a player who
 * achieves something, and a process that dies. The map and quests: restart-world.test.ts.
 */
let db: string;
beforeAll(async () => { db = await createDatabase('restart'); });

describe('restart', () => {
  it('kill -9: level, gear and bag are intact, experience and position at most 5 s old', async () => {
    const s = await start(db);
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

    const after = progress((await returnTo(db, hero)).b);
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
    let s = await start(db);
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
      s = await start(db);
      b = await play(s.url, hero);
      expect(inventory(b).bag.map((i) => i.uid)).toEqual(mine);
      expect(b.me.lvl).toBe(round + 1);
    }
    expect(new Set(mine).size).toBe(8);
  }, 90_000);

  const ways: [string, (c: ChildServer) => void][] = [['a parent asking over IPC', (c) => c.process.send!('shutdown')], ['the parent disappearing', (c) => c.process.disconnect()]];
  if (process.platform !== 'win32') ways.push(['SIGTERM', (c) => c.process.kill('SIGTERM')], ['SIGINT', (c) => c.process.kill('SIGINT')]);
  it.each(ways)('graceful, by %s: nothing is lost, not even the last moment', async (_, stop) => {
    const s = await start(db);
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    // The honest fight has had its test above.
    await adventure(b, false);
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

    const after = progress((await returnTo(db, hero)).b);
    expect({ ...after, x: 0, z: 0 }).toEqual({ ...before, x: 0, z: 0 });
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(0.001);
  }, 90_000);
});
