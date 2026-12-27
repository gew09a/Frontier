import { Session } from 'node:inspector/promises';
import { ABILITIES, BRIARVALE, CONTINENT, FRONTIER, SANDBOX, TALES, isUnder, mulberry32, regionAt, type ClassId } from '@frontier/shared';
import { runDevCommand } from '../../packages/server/src/dev/commands.ts';
import { applyIntent, type IntentContext } from '../../packages/server/src/net/intents.ts';
import { buildSnapshot, collectEvents, createView, primeView, type ClientView } from '../../packages/server/src/net/snapshots.ts';
import type { EnemyEntity, PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { createWorld, spawnPlayer, tickWorld, zoneOf } from '../../packages/server/src/sim/world.ts';
import { startPlanter } from '../../packages/server/src/world/aldermark/planter.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { wallClock } from '../../packages/server/src/world/vale/night.ts';

/**
 * Hours of five people doing whatever comes into their heads, faster than the clock: hunting, dying, running away with everything after
 * them, standing on rocks, talking to whoever is there, going off to other countries, and leaving one of them behind who does nothing.
 * Looks for what makes a step of the simulation dear, and says which functions it was and what was going on.
 * Run: npx tsx tests/bots/soak.ts [seed] [hours of the game] [briarvale | continent | both]
 */
const seed = Number(process.argv[2] ?? 1), HOURS = Number(process.argv[3] ?? 2), WHERE = process.argv[4] ?? 'both';
const CLASSES: ClassId[] = ['warrior', 'mage', 'ranger', 'mage', 'warrior'], PIECE = 2000, MEAN_MS = 5, LONG_MS = 60;
installRealLand();
const dismiss = startPlanter(() => {}), rng = mulberry32(seed), zones = [BRIARVALE, SANDBOX, FRONTIER, CONTINENT];
let now = 1000;
const world = createWorld(zones, seed, now, { start: 'briarvale' }), vale = world.zones.get('briarvale')!;
// The hour of the day goes with the time that is played, from another hour for every seed.
const HOUR0 = 48 * 60_000 * ((seed * 0.37) % 1);
wallClock.now = () => HOUR0 + now;
const pick = <T>(l: readonly T[]): T | undefined => l[Math.floor(rng() * l.length)], chance = (p: number): boolean => rng() < p;
interface Bot { p: PlayerEntity; view: ClientView; to: { x: number; z: number } | null; until: number; mode: 'hunt' | 'roam' | 'flee' | 'climb' | 'stand' | 'talk'; ctx: IntentContext; req: number }
const deaf = { command() {}, whisper() {} } as never;
const bots: Bot[] = CLASSES.map((c, i) => {
  const p = spawnPlayer(vale, `Soak${'abcde'[i]}`, c), view = createView();
  primeView(view, p);
  return { p, view, to: null, until: 0, mode: 'roam', req: 0, ctx: { world, player: p, now, dev: 'all' as never, log() {}, broadcastChat() {}, friends: deaf, barter: deaf, desk: { quiet: () => 0 } as never } };
});
type Msg = Parameters<typeof applyIntent>[1];
const say = (b: Bot, msg: Msg): void => { b.ctx.now = now; applyIntent(b.ctx, msg); };
const dev = (b: Bot, cmd: Parameters<typeof runDevCommand>[2]): void => runDevCommand(world, b.p, cmd);
const near = (b: Bot, m: number): EnemyEntity[] => { const z = zoneOf(world, b.p), l: EnemyEntity[] = []; for (const e of z.awake.size ? z.awake.values() : z.enemies.values()) if (Math.hypot(e.move.x - b.p.move.x, e.move.z - b.p.move.z) < m) l.push(e); return l; };
const spells = Object.values(ABILITIES as Record<string, { id: string; classId?: string }>), errands = Object.keys(TALES as object).map((k) => `tale:${k}`);

/** What one of them takes it into his head to do for the next while. */
function decide(b: Bot, lone: boolean): void {
  const { x, z } = b.p.move, k = rng(), a = rng() * 6.28;
  b.until = now + 4000 + rng() * 26_000;
  b.mode = lone ? 'stand' : k < 0.5 ? 'hunt' : k < 0.66 ? 'roam' : k < 0.76 ? 'flee' : k < 0.84 ? 'climb' : k < 0.92 ? 'talk' : 'stand';
  const d = b.mode === 'flee' ? 90 : 20 + rng() * 60;
  b.to = b.mode === 'roam' || b.mode === 'flee' ? { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d } : null;
  if (b.mode === 'climb') { const h = zoneOf(world, b.p).collision; let best = -Infinity; for (let i = 0; i < 40; i++) { const px = x + (rng() - 0.5) * 50, pz = z + (rng() - 0.5) * 50, y = h.height(px, pz); if (y > best) { best = y; b.to = { x: px, z: pz }; } } }
  // Half of the time he gets up there by some way we do not know.
  if (b.mode === 'climb' && b.to && chance(0.5)) dev(b, { k: 'teleport', ...b.to });
}
function play(b: Bot, lone: boolean): void {
  const { p } = b, zone = zoneOf(world, p), at = p.move;
  if (p.state === 'dead') { if (chance(0.01)) say(b, { t: 'respawn' }); return; }
  if (now > b.until) decide(b, lone);
  let foe: EnemyEntity | undefined;
  if (b.mode === 'hunt') {
    foe = near(b, 60).filter((e) => e.state !== 'dead').sort((m, n) => Math.hypot(m.move.x - at.x, m.move.z - at.z) - Math.hypot(n.move.x - at.x, n.move.z - at.z))[0];
    b.to = foe ? { x: foe.move.x, z: foe.move.z } : b.to ?? { x: at.x + (rng() - 0.5) * 120, z: at.z + (rng() - 0.5) * 120 };
    if (foe && chance(0.1)) { say(b, { t: 'target', id: foe.id }); say(b, { t: 'auto', on: true }); }
    if (foe && chance(0.004)) dev(b, { k: 'kill', id: foe.id });
  }
  if (b.mode !== 'stand' && chance(0.12)) { const s = pick(spells.filter((o) => !o.classId || o.classId === p.classId)); if (s) say(b, { t: 'cast', req: ++b.req, abil: s.id, target: foe?.id ?? (chance(0.5) ? p.id : null), seq: p.control.receivedSeq }); }
  if (chance(0.02)) for (const e of near(b, 6)) if (e.state === 'dead') { say(b, { t: 'loot', id: e.id }); if (chance(0.3)) say(b, { t: 'skin', id: e.id }); }
  if (b.mode === 'talk' && chance(0.05)) {
    const who = pick([...zone.npcs.values()].filter((n) => Math.hypot(n.move.x - at.x, n.move.z - at.z) < 70));
    if (who) { b.to = { x: who.move.x + 1.5, z: who.move.z }; say(b, { t: 'interact', id: who.id }); }
    say(b, { t: 'quest', action: pick(['accept', 'accept', 'turnin', 'abandon'] as const)!, questId: pick(errands)! });
  }
  if (chance(0.002)) say(b, { t: 'sellJunk' });
  if (chance(0.002)) say(b, { t: 'useGood', id: pick(['potion', 'stew'])! });
  const far = b.to ? Math.hypot(b.to.x - at.x, b.to.z - at.z) : 0, go = b.to !== null && far > (foe ? (p.classId === 'warrior' ? 2 : 14) : 1.2), yaw = b.to ? Math.atan2(b.to.x - at.x, b.to.z - at.z) + (chance(0.05) ? rng() * 3 - 1.5 : 0) : p.move.yaw;
  if (b.mode === 'stand' && lone) return;
  const mx = go ? Math.sin(yaw) : 0, mz = go ? Math.cos(yaw) : 0;
  say(b, { t: 'input', c: [0, 1, 2].map((i) => [p.control.receivedSeq + 1 + i, mx, mz, yaw, chance(0.03) ? 1 : 0, 0]) as never });
}

/** Where they are off to next, together or each for himself. */
let scene = 0, lone = false, what = '';
function move(): void {
  scene++;
  lone = scene % 4 === 0;
  const land = WHERE === 'briarvale' ? false : WHERE === 'continent' ? true : scene % 8 > 4, level = land ? 8 + Math.floor(rng() * 12) : 1 + Math.floor(rng() * 9), together = chance(0.6);
  what = `${land ? 'continent' : 'briarvale'}, level ${level}, ${together ? 'together' : 'each for himself'}${lone ? ', nobody does anything any more' : ''}`;
  if (lone) { for (const b of bots) b.until = 0; return; }
  if (land && scene % 8 === 7) { what = 'the abbey, ' + what; pairs(); for (const b of bots) { if (b.p.state === 'dead') say(b, { t: 'respawn' }); dev(b, { k: 'ready', level: 14, stay: true }); dev(b, { k: 'god', on: chance(0.5) }); dev(b, { k: 'dungeon', id: 'drowned_abbey' } as never); b.until = 0; } return; }
  const goal = pick(land ? ['hollowdown', 'elderwood', 'dawnreach', 'sallowfen', 'cinderlands'] : ['larkwell'])!;
  for (const b of bots) {
    if (b.p.state === 'dead') say(b, { t: 'respawn' });
    dev(b, { k: 'ready', level, stay: true });
    dev(b, { k: 'god', on: chance(0.3) });
    const here = zoneOf(world, b.p).def.id;
    if (land || here !== 'briarvale') dev(b, { k: 'goto', to: goal });
    b.until = 0;
  }
  spread = together ? 0 : 1; settleAt = now + 12_000;
}
let spread = 0, settleAt = Infinity;
const quiet: string[] = [];
/** Out of the town they came to, to where things live. */
function setDown(): void {
  settleAt = Infinity;
  let spot: { x: number; z: number } | null = null;
  for (const b of bots) {
    const z = zoneOf(world, b.p), c = b.p.move, B = z.def.bounds;
    if (!spot || spread) for (let i = 0; i < 60; i++) {
      const on = z.def.id === 'continent', x: number = on ? c.x + (rng() - 0.5) * 1200 : B.minX + rng() * (B.maxX - B.minX), y: number = on ? c.z + (rng() - 0.5) * 1200 : B.minZ + rng() * (B.maxZ - B.minZ);
      if (isUnder(x) || (on && !regionAt(x, y)) || (z.collision.water?.(x, y)?.depth ?? 0) > 1) continue;
      spot = { x, z: y }; break;
    }
    if (spot) dev(b, { k: 'teleport', x: spot.x + (rng() - 0.5) * 6, z: spot.z + (rng() - 0.5) * 6 });
  }
}

const thread = (process as { threadCpuUsage?: typeof process.cpuUsage }).threadCpuUsage ?? process.cpuUsage, cpu = (): number => { const u = thread.call(process); return (u.user + u.system) / 1000; };
interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }
const s = new Session(); s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 1000 }); await s.post('Profiler.start');
async function piece(): Promise<string> {
  const { profile: p } = await s.post('Profiler.stop') as { profile: { nodes: Node[]; samples?: number[]; timeDeltas?: number[] } };
  await s.post('Profiler.start');
  const byId = new Map(p.nodes.map((n) => [n.id, n])), up = new Map<number, number>(), own = new Map<string, number>(), all = new Map<string, number>();
  for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  const name = (n: Node): string => `${n.callFrame.functionName || '(nameless)'} ${n.callFrame.url.split('/').slice(-1)}:${n.callFrame.lineNumber + 1}`;
  (p.samples ?? []).forEach((id, i) => { const us = p.timeDeltas?.[i] ?? 0, n = byId.get(id)!; if (/^\((idle|root)\)/.test(n.callFrame.functionName)) return; own.set(name(n), (own.get(name(n)) ?? 0) + us); const seen = new Set<string>(); for (let a: number | undefined = id; a !== undefined; a = up.get(a)) { const k = name(byId.get(a)!); if (!seen.has(k)) { seen.add(k); all.set(k, (all.get(k) ?? 0) + us); } } });
  const top = (m: Map<string, number>, n: number): string => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, us]) => `${(us / 1000).toFixed(0)} ${k}`).join(' | ');
  return `\n     own ms: ${top(own, 10)}\n     with all below: ${top(all, 34)}`;
}
const goingsOn = (): string => [...world.zones].filter(([, z]) => z.players.size).map(([k, z]) => { const st = new Map<string, number>(); for (const e of z.lively.values()) if (e.kind === 'enemy') st.set(e.ai.state, (st.get(e.ai.state) ?? 0) + 1); return `${k}: ${[...z.players.values()].map((p) => `${p.state} ${p.move.x.toFixed(0)}/${p.move.y.toFixed(0)}/${p.move.z.toFixed(0)}`).join(', ')}; ${z.enemies.size} enemies, ${z.lively.size} lively, ${[...st].map(([a, n]) => `${n} ${a}`).join(' ')}; ${z.entities.size} all, ${z.impacts.length} impacts, ${z.telegraphs.length} telegraphs, ${z.fields.length} fields, ${z.departures.length} leaving`; }).join(' || ');

const T = HOURS * 72_000, everything: number[] = [];
let times: number[] = [], bad = 0, longest: { ms: number; at: string } = { ms: 0, at: '' };
move(); setDown();
const pairs = (): void => { for (const b of bots.slice(1)) { say(bots[0]!, { t: 'party', cmd: { k: 'invite', name: b.p.name } }); say(b, { t: 'party', cmd: { k: 'accept' } }); } };
pairs();
for (let t = 1; t <= T; t++) {
  if (t % 9600 === 0) { move(); if (chance(0.3)) pairs(); }
  if (now >= settleAt) setDown();
  for (const b of bots) { try { play(b, lone); } catch (err) { console.log(`seed ${seed}: ${b.mode} threw ${String(err)}`); } }
  if (t % 5 === 0) await new Promise((r) => { setTimeout(r, 0); });
  const a = cpu();
  try { tickWorld(world, now += 50); } catch (err) { console.log(`seed ${seed} min ${(t / 1200).toFixed(0)}: step failed: ${err instanceof Error ? err.stack : String(err)}`); }
  for (const b of bots) { const z = zoneOf(world, b.p); collectEvents(b.view, z, b.p); b.p.outbox.length = 0; buildSnapshot(b.view, z, b.p); }
  for (const z of world.zones.values()) z.events.length = 0;
  const ms = cpu() - a;
  times.push(ms);
  if (ms > longest.ms) longest = { ms, at: goingsOn() };
  if (t % PIECE) continue;
  const mean = times.reduce((x, y) => x + y, 0) / times.length, sorted = [...times].sort((x, y) => x - y), text = await piece();
  everything.push(mean);
  if (lone) quiet.push(`${(t / 1200).toFixed(0)}:${mean.toFixed(2)}`);
  const slow = mean > MEAN_MS || longest.ms > LONG_MS;
  if (slow) { bad++; console.log(`seed ${seed} min ${(t / 1200).toFixed(1)} [${what}] mean ${mean.toFixed(1)}, p95 ${sorted[Math.floor(PIECE * 0.95)]!.toFixed(1)}, longest ${longest.ms.toFixed(0)} ms\n     longest at ${longest.at}\n     now ${goingsOn()}${text}`); }
  else if (t % (PIECE * 12) === 0) console.log(`seed ${seed} min ${(t / 1200).toFixed(0)} [${what}] mean ${mean.toFixed(1)}, p95 ${sorted[Math.floor(PIECE * 0.95)]!.toFixed(1)}, longest ${longest.ms.toFixed(0)}, ${Math.round(process.memoryUsage().heapUsed / 1e6)} MB; modes ${bots.map((b) => `${b.p.state === 'dead' ? 'dead' : b.mode}`).join(' ')}; level ${bots.map((b) => b.p.level).join(' ')}`);
  times = []; longest = { ms: 0, at: '' };
}
everything.sort((a, b) => a - b);
console.log(`seed ${seed}: ${HOURS} hours, pieces of ${PIECE} steps: median ${everything[everything.length >> 1]!.toFixed(2)} ms, dearest ${everything.at(-1)!.toFixed(2)}; dear pieces ${bad}\n  while nobody did anything (minute:ms): ${quiet.join(' ')}`);
dismiss(); process.exit(0);
