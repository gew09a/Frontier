import { installRealLand } from '../../packages/server/src/world/land.ts';
import * as F from '@frontier/shared/frontline';
import { CONTINENT } from '@frontier/shared';
import { createWorld, spawnPlayer, tickWorld } from '../../packages/server/src/sim/world.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
installRealLand(); const bare = process.env.BARE === '1', world = createWorld([CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, f = warIn(zone)!; let now = 0;
const net = F.outpostNet(F.FRONT_PLAN), ids = Object.keys(f.war.front!.line!), walls = ids.map((id) => F.wallWorks(net, (s) => F.siteNo(net, s), id)!), all = walls.flatMap((w) => w.paces);
if (bare) { const front = F.copyOutposts(f.war.front!); front.line = Object.fromEntries(ids.map((k) => [k, { built: 0 }])); for (const w of Object.values(front.posts)) if (w.by === 'ours') { w.men = Math.min(w.men, 3); w.built = Math.min(1, w.built); } front.reserve = 0; f.war = { ...f.war, front }; }
const ps = Array.from({ length: 60 }, (_, i) => { const p = spawnPlayer(zone, `P${i}`, 'warrior'); p.god = true; return p; });
const step = (n: number, took: number[] = []): number[] => { for (let i = 0; i < n; i++) { for (const p of ps) { p.lastInputAt = now; p.outbox.length = 0; } if (bare && f.war.front!.line) for (const k in f.war.front!.line) f.war.front!.line[k]!.built = 0; const a = performance.now(); tickWorld(world, now += 50); took.push(performance.now() - a); } return took; };
step(40); ps.forEach((p, i) => { const q = all[Math.floor((i / 60) * all.length)]!; teleportPlayer(zone, p, q.x - q.nx * 10, q.z - q.nz * 10); }); const come = step(400); step(200); const t = step(600).sort((a, b) => a - b), mean = t.reduce((a, b) => a + b, 0) / t.length;
console.log(bare ? 'without' : 'with', 'our line: mean', mean.toFixed(2), 'ms, 95 of 100', t[Math.floor(t.length * 0.95)]!.toFixed(2), 'most', t.at(-1)!.toFixed(1), '; while all of it comes to life, most', Math.max(...come).toFixed(1), 'soldiers', f.soldiers.size, 'living', zone.entities.size);
