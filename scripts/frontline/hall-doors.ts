/**
 * Where the door of a hall could stand near a place of the second world: level, beside a road, dry, clear of camps, of other places and of whatever stands there for ever.
 *   WORLD=frontline npx tsx scripts/frontline/hall-doors.ts shore.2 [metres it reaches back 18]
 * The best come first; then look at them: preview.html?mode=continent&world=frontline&x=..&z=..&fronts=<hall>
 */
import { contHeight, contSlope, waterAt } from '../../packages/shared/src/index.ts';
import { FRONT_PLAN, frontCell, settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
installRealLand(); settleFrontline();
const id = process.argv[2]!, n = FRONT_PLAN.nodes.find((o) => o.id === id)!, back = Number(process.argv[3] ?? 18);
const seg = (x: number, z: number): { d: number; px: number; pz: number } => { let b = { d: Infinity, px: 0, pz: 0 }; for (const w of FRONT_PLAN.ways) for (let i = 1; i < w.points.length; i++) { const [ax, az] = w.points[i - 1]!, [bx, bz] = w.points[i]!, ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / Math.max(1e-6, ux * ux + uz * uz))), px = ax + ux * t, pz = az + uz * t, d = Math.hypot(px - x, pz - z); if (d < b.d) b = { d, px, pz }; } return b; };
const things: { x: number; z: number; r: number }[] = []; for (let cx = Math.floor((n.x - 420) / 64); cx <= (n.x + 420) / 64; cx++) for (let cz = Math.floor((n.z - 420) / 64); cz <= (n.z + 420) / 64; cz++) things.push(...frontCell(cx, cz).clears);
console.log(n.name, n.x, n.z, 'r', n.r, 'camps', n.camps.map((c) => `${c.x},${c.z} r${c.r}`).join(' | '), 'yard', n.yard.x, n.yard.z);
const out: { x: number; z: number; yaw: number; rough: number; road: number; far: number; score: number }[] = [];
for (let x = n.x - 260; x <= n.x + 260; x += 6) for (let z = n.z - 260; z <= n.z + 260; z += 6) {
  const far = Math.hypot(x - n.x, z - n.z); if (far < n.r + 22 || far > n.r + 190) continue;
  if (FRONT_PLAN.nodes.some((o) => o !== n && Math.hypot(o.x - x, o.z - z) < o.r + 60) || FRONT_PLAN.nodes.some((o) => o.camps.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 42)) || FRONT_PLAN.wilds.some((w) => Math.hypot(w.x - x, w.z - z) < w.r + 40) || things.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 38)) continue;
  const s = seg(x, z); if (s.d < 26 || s.d > 75) continue;
  const yaw = Math.atan2(s.px - x, s.pz - z), sy = Math.sin(yaw), cy = Math.cos(yaw), hs: number[] = []; let wet = false;
  for (let a = -9; a <= 20; a += 3) for (let b = -back; b <= 14; b += 3) { const px = x + a * cy + b * sy, pz = z - a * sy + b * cy; hs.push(contHeight(px, pz)); if (waterAt(px, pz) !== null) wet = true; }
  if (wet) continue;
  const lo = Math.min(...hs), hi = Math.max(...hs); let steep = 0; for (let t = 0; t <= 1; t += 0.1) steep = Math.max(steep, contSlope(x + (s.px - x) * t, z + (s.pz - z) * t));
  if (steep > 0.45) continue;
  out.push({ x, z, yaw, rough: hi - lo, road: s.d, far, score: (hi - lo) + steep * 3 + s.d / 60 + far / 200 });
}
out.sort((a, b) => a.score - b.score);
for (const o of out.slice(0, 14)) console.log(`${o.x}, ${o.z}, yaw ${o.yaw.toFixed(2)}  rough ${o.rough.toFixed(1)}  road ${o.road.toFixed(0)}  from node ${o.far.toFixed(0)}  height ${contHeight(o.x, o.z).toFixed(1)}`);
