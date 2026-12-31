/**
 * Where a cave fits into the rock: `WORLD=frontline npx tsx scripts/frontline/cave-spots.ts <id>:<x>,<z>,<within>[,<node>] ...`. Looks round x, z for a face with level ground
 * before it and rock enough behind (wild/caves.ts decides), and prints x, z and yaw for lands/<land>.ts, `wilds`. With a node: only where that one is the nearest.
 */
import { contHeight, contRoads, waterAt } from '../../packages/shared/src/index.ts';
import { FRONT_PLAN, FRONT_WILDS, HAUNTS, settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { planDelve } from '../../packages/shared/src/frontline/wild/caves.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { onFoot } from '../../packages/server/test/frontFeet.ts';
installRealLand(); settleFrontline(); const feet = onFoot({ height: contHeight, water: waterAt }), roads = contRoads().flatMap((r) => (r.path ? [] : r.points)), STEP = 4;
for (const arg of process.argv.slice(2)) {
  const [id, rest] = arg.split(':') as [string, string], [cx, cz, R, node] = rest.split(',').map(Number) as [number, number, number, number?], w = FRONT_WILDS.find((q) => q.id === id)!, may: { x: number; z: number; yaw: number; v: number }[] = [];
  for (let x = cx - R; x <= cx + R; x += STEP) for (let z = cz - R; z <= cz + R; z += STEP) {
    if (Math.hypot(x - cx, z - cz) > R) continue; const h = contHeight(x, z); if (h < 1.2) continue;
    if (node !== undefined && [...FRONT_PLAN.nodes].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]!.id !== `shore.${node}`) continue;
    let best = { v: 0, a: 0 };
    for (let q = 0; q < 16; q++) {
      const a = (q * Math.PI) / 8, s = Math.sin(a), c = Math.cos(a), up = (d: number): number => contHeight(x + s * d, z + c * d) - h, near = Math.max(up(5) - up(2.5), up(7.5) - up(5), up(2.5));
      if (near < 2.7 || up(26) < 7 || Math.abs(up(-6)) > 2.2) continue; const v = Math.min(near, 4) + Math.min(up(26), 16) / 4 - Math.abs(up(-6)) - Math.abs(up(-12)) * 0.4; if (v > best.v) best = { v, a };
    }
    if (best.v > 0 && !roads.some((p) => Math.hypot(p.x - x, p.z - z) < 56) && !HAUNTS.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 14)) may.push({ x, z, yaw: Math.atan2(-Math.sin(best.a), -Math.cos(best.a)), v: best.v });
  }
  may.sort((a, b) => b.v - a.v); const good: { x: number; z: number; text: string; v: number }[] = []; let asked = 0;
  for (const m of may) {
    if (asked > 260 || good.length >= 6) break; if (good.some((g) => Math.hypot(g.x - m.x, g.z - m.z) < 40)) continue; asked++;
    const p = planDelve({ ...w, ...m }, contHeight, false), o = p.mouths[0]!; if (p.bank < 2.7 || p.cover < 1.1 || waterAt(o.x, o.z) !== null || !feet.reached(m.x, m.z) || !feet.reached(o.x - Math.sin(o.yaw) * 3, o.z - Math.cos(o.yaw) * 3)) continue;
    good.push({ ...m, text: `${m.x},${m.z},${m.yaw.toFixed(2)} (mouth ${o.x},${o.z}; bank ${p.bank.toFixed(1)}, rock over it ${p.cover.toFixed(1)}, ${contHeight(m.x, m.z).toFixed(0)} m high)` });
  }
  console.log(`${id}: ${may.length} faces, ${asked} asked; ${good.map((g) => g.text).join(' | ') || 'none'}`);
}
process.exit(0);
