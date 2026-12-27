/**
 * What one ordinary thing costs in one go, on ground nobody has been on since the start: getting up again after dying, coming back into the world,
 * the first step into a dungeon. Everybody else stands still for as long. Milliseconds of processor, so a busy machine does not matter.
 *
 *   npx tsx tests/bots/longest.ts [how many of each: 60]
 */
import { BRIARVALE, CONTINENT, FRONTIER, SANDBOX, isUnder, mulberry32, regionAt, waystoneAt, waystoneSites } from '@frontier/shared';
import { respawn } from '../../packages/server/src/sim/combat/death.ts';
import { spawnCharacter, spawnPlayer, tickWorld, movePlayer, createWorld } from '../../packages/server/src/sim/world.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import type { LoadedCharacter } from '../../packages/server/src/db/state.ts';

const N = Number(process.argv[2] ?? 60), rng = mulberry32(5), used = (): number => { const u = process.threadCpuUsage(); return (u.user + u.system) / 1000; };
const cost = (f: () => void): number => { const a = used(); f(); return used() - a; };
const say = (what: string, all: number[]): void => { all.sort((a, b) => a - b); const at = (s: number): string => (all[Math.min(all.length - 1, Math.floor(all.length * s))] ?? 0).toFixed(1); console.log(`${what.padEnd(58)} ${String(all.length).padStart(4)} times: middle ${at(0.5)}, one in ten ${at(0.9)}, longest ${at(1)} ms`); };
installRealLand();
const world = createWorld([SANDBOX, FRONTIER, BRIARVALE, CONTINENT], 5, 0, { start: 'briarvale' }), vale = world.zones.get('briarvale')!, land = world.zones.get('continent')!;
let now = 0; const tick = (): void => { tickWorld(world, now += 50); for (const z of world.zones.values()) z.events.length = 0; };
for (let i = 0; i < 100; i++) tick();
// The towns are laid out in the first seconds after a start; that is over by the time anybody dies.
await new Promise((r) => { setTimeout(r, 20_000); });
const p = spawnPlayer(vale, 'Longa', 'warrior'), stones = waystoneSites();
{ const l: number[] = []; for (let i = 0; i < N; i++) { teleportPlayer(vale, p, (rng() - 0.5) * 500, (rng() - 0.5) * 500); tick(); p.state = 'dead'; p.hp = 0; l.push(cost(() => respawn(vale, p))); tick(); } say('dead in Briarvale, up again', l); }
{ const l: number[] = [], after: number[] = []; movePlayer(world, p, 'continent', { x: waystoneAt(stones[0]!).x, z: waystoneAt(stones[0]!).z, yaw: 0 }); p.ways = stones.map((s) => s.id);
  for (let i = 0; i < N; i++) { const s = waystoneAt(stones[Math.floor(rng() * stones.length)]!), a = rng() * 6.283, d = 260 + rng() * 300, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d; if (!regionAt(x, z)) continue; teleportPlayer(land, p, x, z); for (let k = 0; k < 60; k++) tick(); p.state = 'dead'; p.hp = 0; for (let k = 0; k < 40; k++) tick(); l.push(cost(() => respawn(land, p))); after.push(cost(tick)); for (let k = 0; k < 20; k++) after.push(cost(tick)); }
  say('dead on the continent, up again (two seconds later)', l); say('  a step in the second after that', after); }
{ const l: number[] = []; const base = { id: 'x', name: 'Longb', classId: 'mage' as const, awayMs: 3.6e6, state: { zone: 'continent', at: { x: 0, z: 0, yaw: 0 }, hp: 50, resource: null, level: 14, xp: 0, inv: p.inv, bank: p.bank, quests: p.quests, tales: p.tales, seen: [], skills: null, ways: [...p.ways], finds: p.finds, crafts: p.crafts, talents: p.talents, bar: null } } as unknown as LoadedCharacter;
  for (let i = 0; i < N; i++) { const s = waystoneAt(stones[Math.floor(rng() * stones.length)]!), x = s.x + (rng() - 0.5) * 700, z = s.z + (rng() - 0.5) * 700; if (!regionAt(x, z) || isUnder(x)) continue; let q: ReturnType<typeof spawnCharacter> | null = null; l.push(cost(() => { q = spawnCharacter(world, { ...base, id: `x${i}`, state: { ...base.state, at: { x, z, yaw: 0 } } }); })); if (q) { const { zone, player } = q as ReturnType<typeof spawnCharacter>; zone.entities.delete(player.id); zone.players.delete(player.id); zone.lively.delete(player.id); zone.grid.remove(player); zone.roster = null; } }
  say('back into the world, on the continent', l); }
{ const l: number[] = []; for (let i = 0; i < 12; i++) { l.push(cost(() => movePlayer(world, p, 'drowned_abbey'))); l.push(cost(tick)); for (let k = 0; k < 5; k++) tick(); movePlayer(world, p, 'continent'); tick(); for (const c of [...world.copies.all.values()]) { world.copies.all.delete(c.key); world.zones.delete(c.key); } } console.log(`the first step into the abbey, each time a new one: ${l.map((v) => v.toFixed(0)).join(' ')} ms`); }
process.exit(0);
