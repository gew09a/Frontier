import { expect, it } from 'vitest';
import { watchSlowness } from '../src/net/slowness.ts';
import { spawnPlayer } from '../src/sim/world.ts';
import { createWorld } from '../src/sim/world.ts';
import { SANDBOX } from '@frontier/shared';

/** Something heavy with a name one can find again. */
function theCulprit(ms: number): number { const end = performance.now() + ms; let x = 0; while (performance.now() < end) x += Math.sqrt(x + 1); return x; }

it('a server that cannot keep up writes down why: how slow, who is where without a name, and which function eats the time', async () => {
  const world = createWorld([SANDBOX], 1, 0), lines: string[] = [], p = spawnPlayer(world.startZone, 'Isolde', 'mage');
  const load = setInterval(() => theCulprit(25), 30), slow = watchSlowness({ world, loop: { duration: () => ({ mean: 60, p95: 250, max: 900 }), interval: () => ({ mean: 90, p95: 300, max: 950 }) }, log: (l) => lines.push(l), lookEveryMs: 40, profileMs: 400 });
  for (let i = 0; i < 100 && lines.length < 5; i++) await new Promise((r) => { setTimeout(r, 50); });
  clearInterval(load); slow.stop();
  expect(lines[0]).toMatch(/^\[slow\] a step takes 60 ms on average, one in twenty 250, the longest 900; heap \d+/);
  expect(lines[1]).toContain(`players idle at ${p.move.x.toFixed(0)}/`);
  expect(lines.find((l) => l.includes('the machine'))).toMatch(/the same sum takes [\d.]+ ms.*stolen by others/);
  expect(lines.find((l) => l.startsWith('[slow] of a processor:'))).toMatch(/: [1-9]\d*% ours \(all threads\), \d+% the system's, \d+ pages from the disk, \d+ new ones, put aside \d+ times$/);
  expect(lines.join('\n')).not.toContain('Isolde');
  expect(lines.find((l) => l.startsWith('[slow] itself:'))).toContain('theCulprit test/slowness.test.ts');
}, 20_000);
it('a quick one says nothing', async () => {
  const lines: string[] = [], slow = watchSlowness({ world: createWorld([SANDBOX], 1, 0), loop: { duration: () => ({ mean: 3, p95: 6, max: 80 }), interval: () => ({ mean: 50, p95: 52, max: 90 }) }, log: (l) => lines.push(l), lookEveryMs: 10 });
  await new Promise((r) => { setTimeout(r, 150); }); slow.stop();
  expect(lines).toEqual([]);
});
