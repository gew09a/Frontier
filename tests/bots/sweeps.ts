/**
 * How long the collector of memory holds everybody up under a small steady load (one or a few people standing in a town of the continent), at the pace of the clock. Start it with the
 * settings one wants to compare; with others robbing the processors (tests/bots/thief.mjs, one for each) it shows what is left of them on a machine that is shared.
 *
 *   node --max-semi-space-size=32 --import tsx tests/bots/sweeps.ts [people: 1] [seconds: 60] [name]
 */
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { PerformanceObserver } from 'node:perf_hooks';
import { BRIARVALE, CONTINENT, FRONTIER, SANDBOX } from '@frontier/shared';
import { runDevCommand } from '../../packages/server/src/dev/commands.ts';
import { buildSnapshot, collectEvents, createView, primeView } from '../../packages/server/src/net/snapshots.ts';
import { timeSystems } from '../../packages/server/src/sim/tick.ts';
import { createWorld, spawnPlayer, tickWorld, zoneOf } from '../../packages/server/src/sim/world.ts';
import { tidyUp } from '../../packages/server/src/tidy.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

const PEOPLE = Number(process.argv[2] ?? 1), SECONDS = Number(process.argv[3] ?? 60), NAME = process.argv[4] ?? process.execArgv.filter((a) => !/import|tsx|require/.test(a)).join(' ');
installRealLand();
let now = 0; const world = createWorld([SANDBOX, FRONTIER, BRIARVALE, CONTINENT], 11, 0, { start: 'briarvale' });
const people = Array.from({ length: PEOPLE }, (_, i) => { const p = spawnPlayer(world.zones.get('briarvale')!, `Sweep${'abcdefgh'[i]}`, i % 2 ? 'mage' : 'warrior'), view = createView(); primeView(view, p); return { p, view }; });
let bytes = 0; const step = (): void => { tickWorld(world, now += 50); for (const { p, view } of people) { const z = zoneOf(world, p); collectEvents(view, z, p); bytes += Buffer.from(buildSnapshot(view, z, p)).length; p.outbox.length = 0; } for (const z of world.zones.values()) z.events.length = 0; };
const NAMES: Record<number, string> = { 1: 'young', 2: 'young (minor)', 4: 'all of it', 8: 'a slice of marking', 16: 'weak ones' };
let pauses: { at: number; ms: number; kind: number }[] = [], pieces: { what: string; at: number; ms: number }[] = [];
new PerformanceObserver((l) => { for (const e of l.getEntries()) pauses.push({ at: e.startTime, ms: e.duration, kind: (e as unknown as { detail: { kind: number } }).detail.kind }); }).observe({ entryTypes: ['gc'] });
const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
for (let i = 0; i < 700; i++) { step(); await wait(25); }
for (const { p } of people) { runDevCommand(world, p, { k: 'ready', level: 12, stay: true } as never); runDevCommand(world, p, { k: 'god', on: true } as never); runDevCommand(world, p, { k: 'goto', to: 'hollowdown' } as never); }
for (let i = 0; i < 400; i++) { step(); await wait(10); }
// NAIL=1: the game on the first processor, all its helpers on the second. With a thief on that one it is as where the theft happens below the system, which goes on
// believing that they work.
if (process.env.NAIL) for (const id of readdirSync('/proc/self/task')) execFileSync('taskset', ['-cp', Number(id) === process.pid ? '0' : '1', id], { stdio: 'ignore' });
tidyUp(); await wait(500); pauses = []; bytes = 0;
timeSystems((system, zone, ms) => { if (ms > 15) pieces.push({ what: `${system} in ${zone}`, at: performance.now(), ms }); });
const steps: number[] = [], from = performance.now(); let due = from;
while (performance.now() - from < SECONDS * 1000) { due += 50; const w = due - performance.now(); if (w > 0) await wait(w); else if (w < -500) due = performance.now(); const a = performance.now(); step(); steps.push(performance.now() - a); }
await wait(200); const took = (performance.now() - from) / 1000; steps.sort((a, b) => a - b); const at = (q: number): string => steps[Math.min(steps.length - 1, Math.floor(steps.length * q))]!.toFixed(1), sum = (l: { ms: number }[]): number => l.reduce((n, p) => n + p.ms, 0);
console.log(`${NAME || 'as it is'}: a step ${(steps.reduce((a, b) => a + b, 0) / steps.length).toFixed(2)} ms, p95 ${at(0.95)}, p99 ${at(0.99)}, longest ${at(1)}; collector ${((sum(pauses) / took / 10)).toFixed(2)}% | ${[...new Set(pauses.map((p) => p.kind))].map((k) => { const l = pauses.filter((p) => p.kind === k); return `${NAMES[k] ?? k}: ${(l.length / took * 60).toFixed(0)} a minute, ${(sum(l) / l.length).toFixed(1)} each, longest ${Math.max(...l.map((p) => p.ms)).toFixed(0)}`; }).join('; ')} | ${(process.memoryUsage().rss / 1e6).toFixed(0)} MB resident, heap ${(process.memoryUsage().heapUsed / 1e6).toFixed(0)}`);
const with_ = pieces.map((p) => ({ ...p, swept: pauses.reduce((n, g) => n + Math.max(0, Math.min(p.at, g.at + g.ms) - Math.max(p.at - p.ms, g.at)), 0) })).sort((a, b) => b.ms - a.ms);
if (pieces.length) console.log(`    ${pieces.length} parts of a step over 15 ms: ${with_.slice(0, 5).map((p) => `${p.what} ${p.ms.toFixed(0)} (collector ${p.swept.toFixed(0)})`).join(', ')}`);
process.exit(0);
