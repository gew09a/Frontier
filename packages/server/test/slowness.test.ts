import { afterEach, expect, it } from 'vitest';
import { SANDBOX } from '@frontier/shared';
import { startServer } from '../src/server.ts';
import { account, between, createYardstick, type Pace, type Yardstick } from '../src/net/machine.ts';
import { WHOLE_WORLD, verdict, watchSlowness } from '../src/net/slowness.ts';
import type { LoopStats } from '../src/sim/loop.ts';
import { timeSystems, timing } from '../src/sim/tick.ts';
import { createWorld, spawnPlayer, tickWorld } from '../src/sim/world.ts';

/** Something heavy with a name one can find again. */
function theCulprit(ms: number): number { const end = performance.now() + ms; let x = 0; while (performance.now() < end) x += Math.sqrt(x + 1); return x; }
const sleep = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** As long as it takes: on a crowded machine a timer comes when it comes. */
const until = async (done: () => boolean): Promise<void> => { for (let i = 0; i < 2000 && !done(); i++) await sleep(5); };
const well: Pace = { now: 0.1, p95: 0.2, best: 0.1, times: 1, kept: 0.01, collector: 0.01, longest: 12 };
const yard = (p: Partial<Pace> = {}): Yardstick => ({ pace: () => ({ ...well, ...p }), swept: () => 0, sweeps: () => 'nothing', stop() {} });
const loop = (d: LoopStats): { duration(): LoopStats; interval(): LoopStats } => ({ duration: () => d, interval: () => ({ mean: 90, p95: 300, p99: 300, max: 950 }) });
afterEach(() => timeSystems(null));

it('a server that cannot keep up writes down why: how slow, who is where without a name, what a step is made of, and which function eats the time', async () => {
  const world = createWorld([SANDBOX], 1, 0), lines: string[] = [], p = spawnPlayer(world.startZone, 'Isolde', 'mage');
  const slow = watchSlowness({ world, loop: loop({ mean: 20, p95: 40, p99: 40, max: 45 }), log: (l) => lines.push(l), lookEveryMs: 40, profileMs: 400, fewSteps: 3, yard: yard() });
  let now = 0; const load = setInterval(() => { theCulprit(25); tickWorld(world, now += 50); timing()?.(WHOLE_WORLD, '', 5); timing()?.('telling the players', '', 30); }, 30);
  for (let i = 0; i < 100 && !lines.some((l) => l.includes('with all below')); i++) await sleep(50);
  clearInterval(load); slow.stop();
  expect(lines[0]).toMatch(/^\[slow\] a step takes 20\.0 ms on average, one in twenty 40, the longest 45; heap \d+/);
  expect(lines[1]).toMatch(/it is the game: .* takes 0\.10 ms/);
  expect(lines[2]).toContain(`players idle at ${p.move.x.toFixed(0)}/`);
  expect(lines[3]).toMatch(/^\[slow\] a step is made of telling the players 30\.00 ms \(\d+%\), .*between the zones [2345]\.\d+ ms/);
  expect(lines.find((l) => l.startsWith('[slow] taken from us:'))).toMatch(/waiting for a processor/);
  expect(lines.find((l) => l.startsWith('[slow] of one processor:'))).toMatch(/: [1-9]\d*% our own work, \d+% the system's/);
  expect(lines.join('\n')).not.toContain('Isolde');
  expect(lines.find((l) => l.startsWith('[slow] itself:'))).toContain('theCulprit test/slowness.test.ts');
}, 20_000);
it('the profiler holds everybody up, so it is only asked where the game is at fault and a step has time to spare', async () => {
  for (const [mean, pace, asked] of [[20, {}, true], [30, {}, false], [20, { times: 2.1 }, false]] as const) {
    const world = createWorld([SANDBOX], 1, 0), lines: string[] = [], slow = watchSlowness({ world, loop: loop({ mean, p95: 40, p99: 40, max: 45 }), log: (l) => lines.push(l), lookEveryMs: 20, profileMs: 60, fewSteps: 1, yard: yard(pace) });
    let now = 0; for (let i = 0; i < 100 && !lines.some((l) => l.includes(asked ? 'with all below' : 'of one processor')); i++) { tickWorld(world, now += 50); timing()?.(WHOLE_WORLD, '', 5); await sleep(30); }
    slow.stop();
    expect([mean, lines.some((l) => l.includes('itself:'))]).toEqual([mean, asked]);
  }
}, 30_000);
it('a quick one says nothing but how things stand, now and then', async () => {
  const lines: string[] = [], slow = watchSlowness({ world: createWorld([SANDBOX], 1, 0), loop: loop({ mean: 3, p95: 6, p99: 6, max: 80 }), log: (l) => lines.push(l), lookEveryMs: 10, pulseMs: 60, yard: yard() });
  await sleep(200); slow.stop();
  expect(lines.length).toBeGreaterThan(0);
  expect(lines.filter((l) => !l.startsWith('[pace] a step takes 3.0 ms'))).toEqual([]);
});
it('tells the machine from the game and from the collector', () => {
  expect(verdict({ ...well, now: 0.4, times: 4 }, 48)).toMatch(/^it is the machine: everything takes 4\.0 times as long as in its best minute, a step would be 12\.0 ms there/);
  expect(verdict({ ...well, kept: 0.84 }, 50)).toMatch(/^it is the machine: others have the processor for 84% of the time we want it, a step would be 8\.0 ms without them/);
  expect(verdict({ ...well, collector: 0.4, longest: 900 }, 48)).toMatch(/^it is the collector of memory/);
  expect(verdict(well, 48)).toMatch(/^it is the game/);
});
it('after something that took long in one go it names the part of the step in which it happens again, in one line, and how much of it was the collector', async () => {
  const world = createWorld([SANDBOX], 1, 0), lines: string[] = [], slow = watchSlowness({ world, loop: loop({ mean: 5, p95: 9, p99: 9, max: 1475 }), log: (l) => lines.push(l), lookEveryMs: 10, yard: { ...yard(), swept: () => 120 } });
  await sleep(40);
  // Something in the middle of a step that works for a fifth of a second.
  const { slots } = world.startZone; let now = 0;
  Object.defineProperty(world.startZone, 'slots', { get() { theCulprit(200); return slots; } });
  tickWorld(world, now += 50); tickWorld(world, now += 50);
  await sleep(100); slow.stop();
  expect(lines).toEqual([expect.stringMatching(/^\[slow\] 2 times a part of a step took more than 50 ms in one go, always the same one: runSpawner in \S+ \d{3} \(the collector 120 of it\)$/)]);
});
it('the yardstick notices that the same work has become slower, and knows how it was at its best', async () => {
  let ms = 1, calls = 0; const y = createYardstick({ everyMs: 1, work: () => { calls++; return ms; } }); calls = 0;
  await until(() => y.pace().best === 1 && calls >= 60); expect(y.pace()).toMatchObject({ now: 1, best: 1, times: 1 });
  ms = 3; calls = 0; await until(() => calls >= 120); const p = y.pace(); y.stop();
  expect(p).toMatchObject({ now: 3, best: 1, times: 3 });
});
it('it notices somebody who takes the processor in bursts too: one piece of work in fifteen, and that one sixty times as long', async () => {
  let robbed = false, n = 0, ran = 0, waited = 0, calls = 0;
  const y = createYardstick({ everyMs: 1, work: () => { calls++; return robbed && ++n % 15 === 0 ? 61 : 1; }, turns: () => ({ ran: ran += 5, waited: waited += robbed ? 20 : 0 }) }); calls = 0;
  await until(() => calls >= 60); expect(y.pace()).toMatchObject({ times: 1, kept: 0 });
  robbed = true; calls = 0; await until(() => calls >= 135); const p = y.pace(); y.stop();
  expect(p.times).toBeGreaterThan(4); expect(p.times).toBeLessThan(6); expect(p.kept).toBeCloseTo(0.8, 1);
  expect(verdict(p, 14)).toMatch(/^it is the machine/);
});
it('the real piece of work is small, and the collector is seen', async () => {
  const y = createYardstick({ everyMs: 5 }), from = performance.now(); let junk: number[][] = [];
  for (let i = 0; i < 60; i++) { for (let k = 0; k < 40; k++) junk.push(new Array<number>(5000).fill(k)); if (i % 10 === 0) junk = []; await sleep(5); }
  const p = y.pace(), said = y.sweeps(), swept = y.swept(from, performance.now()); y.stop();
  expect(p.now).toBeGreaterThan(0); expect(p.now).toBeLessThan(20); expect(p.collector).toBeGreaterThan(0);
  expect(said).toMatch(/what is young \d+ times a minute, [\d.]+ ms each, \d+ at most/); expect(swept).toBeGreaterThan(0);
});
it('says how much was taken from us and which thread has worked', () => {
  const a = account(); theCulprit(300);
  const [taken, used] = between(a);
  expect(taken).toMatch(/^taken from us: (\d+|\?)% of the machine by others on the same iron, \d+% of the time waiting for a processor, \d+ ms held back by the container; \d+ processors$/);
  expect(used).toMatch(/^of one processor: \d+% our own work, \d+% the system's for us, \d+ pages from the disk/);
});
it('a server that cannot start says why, and not that its own watch was not there yet', async () => {
  const start = (port: number) => startServer({ ephemeral: true, zones: [SANDBOX], port, log() {} }), first = await start(0);
  await expect(start(first.port).then((s) => s.close())).rejects.toMatchObject({ code: 'EADDRINUSE' });
  await first.close();
}, 30_000);
