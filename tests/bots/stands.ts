/**
 * Somebody stands still on the continent for an hour or more, faster than the clock: which step took long in one go, and what was in it? A profile runs all the time, and of a long
 * step only the samples that fell into it are counted.
 *
 *   npx tsx tests/bots/stands.ts <x> <z> [minutes: 60] [ms that are long: 20] [people: 1] [walk]
 */
import { Session } from 'node:inspector/promises';
import { BRIARVALE, CONTINENT, FRONTIER, SANDBOX, mulberry32 } from '@frontier/shared';
import { runDevCommand } from '../../packages/server/src/dev/commands.ts';
import { applyIntent } from '../../packages/server/src/net/intents.ts';
import { buildSnapshot, collectEvents, createView, primeView } from '../../packages/server/src/net/snapshots.ts';
import { timeSystems } from '../../packages/server/src/sim/tick.ts';
import { createWorld, spawnPlayer, tickWorld, zoneOf } from '../../packages/server/src/sim/world.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { wallClock } from '../../packages/server/src/world/vale/night.ts';

const [X = -2485, Z = 1588, MIN = 60, LONG = 20, PEOPLE = 1] = process.argv.slice(2, 7).map(Number), WALK = process.argv[7] === 'walk', PIECE = 400, rng = mulberry32(7);
installRealLand();
let now = 0; wallClock.now = () => 1_798_400_000_000 + now;
const world = createWorld([SANDBOX, FRONTIER, BRIARVALE, CONTINENT], 11, 0, { start: 'briarvale' }), tick = (): void => { tickWorld(world, now += 50); };
const people = Array.from({ length: PEOPLE }, (_, i) => { const p = spawnPlayer(world.zones.get('briarvale')!, `Stand${'abcdefgh'[i]}`, i % 2 ? 'mage' : 'warrior'), view = createView(); primeView(view, p); return { p, view, yaw: 0 }; });
const quiet = (): void => { for (const { p, view } of people) { const z = zoneOf(world, p); collectEvents(view, z, p); buildSnapshot(view, z, p); p.outbox.length = 0; } for (const z of world.zones.values()) z.events.length = 0; }, dev = (cmd: object): void => { for (const { p } of people) runDevCommand(world, p, cmd as never); };
const breathe = (): Promise<void> => new Promise((r) => { setTimeout(r, 1); }), deaf = { command() {}, whisper() {} } as never;
// The towns are laid out in the first half minute after a start.
for (let i = 0; i < 1200; i++) { tick(); quiet(); await new Promise((r) => { setTimeout(r, 25); }); }
dev({ k: 'ready', level: 12, stay: true }); dev({ k: 'god', on: true }); dev({ k: 'goto', to: 'hollowdown' }); for (let i = 0; i < 200; i++) { tick(); quiet(); await breathe(); }
people.forEach(({ p }, i) => runDevCommand(world, p, { k: 'teleport', x: X + i * 9, z: Z } as never)); for (let i = 0; i < 1200; i++) { tick(); quiet(); if (i % 4 === 0) await breathe(); }

interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }
const s = new Session(); s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 250 });
const longest = new Map<string, number[]>(), steps: number[] = [];
let long: { at: number; from: number; to: number; what: string }[] = [], part: string[] = [];
timeSystems((system, zone, ms) => { if (ms > LONG) { part.push(`${system} in ${zone} ${ms.toFixed(0)}`); const k = `${system} in ${zone}`, l = longest.get(k) ?? []; l.push(ms); longest.set(k, l); } });
let shown = 0;
for (let t = 0; t < MIN * 1200; t += PIECE) {
  await s.post('Profiler.start'); const from = performance.now(); long = [];
  for (let i = 0; i < PIECE; i++) {
    if (WALK) for (const b of people) { if (rng() < 0.01) b.yaw = rng() * 6.283; applyIntent({ world, player: b.p, now, dev: 'all' as never, log() {}, broadcastChat() {}, friends: deaf, barter: deaf, desk: deaf }, { t: 'input', c: [0, 1, 2].map((k) => [b.p.control.receivedSeq + 1 + k, Math.sin(b.yaw), Math.cos(b.yaw), b.yaw, 0, 0]) } as never); }
    part = []; const a = performance.now(); tick(); const b = performance.now(); quiet(); steps.push(b - a); if (b - a > LONG) long.push({ at: now, from: a - from, to: b - from, what: part.join(', ') }); if (i % 4 === 0) await breathe();
  }
  const { profile: p } = await s.post('Profiler.stop') as { profile: { nodes: Node[]; samples?: number[]; timeDeltas?: number[]; startTime: number } };
  if (long.length === 0 || shown > 40) continue;
  const byId = new Map(p.nodes.map((n) => [n.id, n])), up = new Map<number, number>(); for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const name = (n: Node): string => `${n.callFrame.functionName || '(nameless)'} ${n.callFrame.url.split('/').slice(-1)}`;
  for (const l of long) {
    shown++; const all = new Map<string, number>(); let at = 0;
    (p.samples ?? []).forEach((id, i) => { const d = (p.timeDeltas?.[i] ?? 0) / 1000; at += d; if (at < l.from || at > l.to) return; const seen = new Set<string>(); for (let q: number | undefined = id; q !== undefined; q = up.get(q)) { const k = name(byId.get(q)!); if (!seen.has(k)) { seen.add(k); all.set(k, (all.get(k) ?? 0) + d); } } });
    console.log(`min ${(l.at / 60000).toFixed(2)}, day ${((wallClock.now() % 2_880_000) / 2_880_000).toFixed(2)}: ${(l.to - l.from).toFixed(0)} ms [${l.what}]\n    ${[...all].sort((x, y) => y[1] - x[1]).filter(([k]) => !/\(root\)|stands\.ts|tickWorld|tickZone|\(program\)/.test(k)).slice(0, 22).map(([k, ms]) => `${ms.toFixed(0)} ${k}`).join(' | ')}`);
  }
}
steps.sort((a, b) => a - b); const at = (q: number): string => steps[Math.min(steps.length - 1, Math.floor(steps.length * q))]!.toFixed(1);
console.log(`\n${X}/${Z}, ${PEOPLE} ${WALK ? 'walking' : 'standing'}, ${MIN} min: middle ${at(0.5)}, p95 ${at(0.95)}, p999 ${at(0.999)}, longest ${at(1)} ms`);
for (const [k, l] of [...longest].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${String(l.length).padStart(4)} times over ${LONG} ms: ${k}, at most ${Math.max(...l).toFixed(0)}`);
process.exit(0);
