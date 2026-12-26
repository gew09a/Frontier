/**
 * Before land that has been worked over goes online: everybody who is saved somewhere on the old one logs in on the new one. Where does he
 * wake up, does he get away from there, and how far is that from where he was?
 *
 *   npx tsx scripts/realm/standing.ts <commit with the land that is online> [country ...]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BRIARVALE, CONTINENT, SANDBOX, contRoadDistance, mulberry32, SWIM_DEPTH, type RegionId } from '@frontier/shared';
import { captureState, type LoadedCharacter } from '../../packages/server/src/db/state.ts';
import { createPlayer } from '../../packages/server/src/sim/entities.ts';
import { createWorld, spawnCharacter } from '../../packages/server/src/sim/world.ts';
import { installRealLand, readLand } from '../../packages/server/src/world/land.ts';
import { getsAway, holds, swims } from '../../packages/server/test/afoot.ts';

const [before, ...countries] = process.argv.slice(2);
if (!before) { console.error('Which commit has the land that is online?'); process.exit(2); }
const dir = mkdtempSync(join(tmpdir(), 'frontier-land-'));
for (const f of ['land.json', 'land.bin']) writeFileSync(join(dir, f), execFileSync('git', ['show', `${before}:packages/shared/assets/continent/${f}`], { maxBuffer: 1e8 }));
const old = readLand(pathToFileURL(`${dir}/`)), now = installRealLand();
rmSync(dir, { recursive: true });
const world = createWorld([SANDBOX, BRIARVALE, CONTINENT], 3, 0, { start: 'briarvale' }), w = world.zones.get('continent')!.collision, rng = mulberry32(7);

/** Somebody could stand there on the old land. */
const stood = (x: number, z: number): boolean => { const h = old.height(x, z), q = old.water(x, z); if (q && (q.level - SWIM_DEPTH > h || (q.kind === 'lava' && q.depth > 0.2))) return false; return Math.hypot(old.height(x + 0.5, z) - old.height(x - 0.5, z), old.height(x, z + 0.5) - old.height(x, z - 0.5)) < 0.7; };
const regions = [...new Set(old.sites.map((s) => s.region))].filter((r): r is RegionId => r !== null && (countries.length === 0 || countries.includes(r))).sort();
const base = createPlayer(1, 'Late', 'warrior', 60, 0, 0, 0, w);
base.zoneId = 'continent';
const load = (x: number, z: number): LoadedCharacter => ({ id: `c${rng()}`, name: 'Late', classId: 'warrior', lease: 'x', version: 1, rewards: [], awayMs: 1000, state: { ...captureState(base), hp: 50, zone: 'continent', at: { x, z, yaw: 1 } } });

let doubtful = 0, all = 0;
for (const region of regions) {
  // Where people are: along the roads, up to a stone's throw from them, and round the places that have a name.
  const spots: { x: number; z: number }[] = [], add = (x: number, z: number, within: number): void => { const a = rng() * 2 * Math.PI, r = Math.sqrt(rng()) * within, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (old.region(px, pz) === region && stood(px, pz)) spots.push({ x: px, z: pz }); };
  for (const r of old.roads) for (const [i, p] of r.points.entries()) if (i % 6 === 0) { add(p.x, p.z, 2); add(p.x, p.z, 90); }
  for (const s of old.sites) if (s.region === region) for (let i = 0; i < 12; i++) add(s.x, s.z, 60);
  while (spots.length > 700) spots.splice(Math.floor(rng() * spots.length), 1);
  let moved = 0, stone = 0, far = 0, swimming = 0, slowest = 0; const wrong: string[] = [];
  for (const p of spots) {
    const t = performance.now(), { zone, player } = spawnCharacter(world, load(p.x, p.z)), took = performance.now() - t, m = player.move, d = Math.hypot(m.x - p.x, m.z - p.z);
    slowest = Math.max(slowest, took);
    if (d > 0.6) moved++;
    if (d > 62) stone++; else far = Math.max(far, d);
    // A new lake: he swims, and there is a shore.
    if (swims(w, m.x, m.z) && d < 0.1) { swimming++; } else if (!holds(w, m.x, m.z) || !getsAway(w, contRoadDistance, m.x, m.z)) wrong.push(`${p.x.toFixed(1)},${p.z.toFixed(1)} -> ${m.x.toFixed(1)},${m.z.toFixed(1)}`);
    zone.players.delete(player.id); zone.grid.remove(player);
  }
  const differs = spots.filter((p) => Math.abs(old.height(p.x, p.z) - now.height(p.x, p.z)) > 1).length;
  doubtful += wrong.length; all += spots.length;
  console.log(`${region.padEnd(12)} ${spots.length} places, the ground is another at ${differs}; put elsewhere ${moved}, the furthest ${far.toFixed(1)} m; woken at a stone ${stone}; swimming ${swimming}; doubtful ${wrong.length}; slowest ${slowest.toFixed(0)} ms${wrong.slice(0, 5).map((l) => `\n    ${l}`).join('')}`);
}
// On steep flanks between trees the grid of the check says no where a body slides through: a few of them mean nothing.
console.log(`${all} places, ${doubtful} of them doubtful`);
process.exit(doubtful > all / 50 ? 1 : 0);
