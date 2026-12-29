/**
 * Lays out where the materials of the lands beyond the portal are taken: `WORLD=frontline npx tsx scripts/frontline/lay-materials.ts`. Run it again when the land has
 * changed: what one can still get to stays where it is, with its number. Like scripts/crafts/lay.ts, which does it for the Aldermark.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { biomeAt, contHeight, contRoadDistance, contRoads, contSlope, hashString, regionAt, waterAt } from '../../packages/shared/src/index.ts';
import { FRONT_MATERIALS, FRONT_PLAN, settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

type Row = readonly [n: number, x: number, z: number, yaw: number];
const FILE = new URL('../../packages/shared/src/frontline/gear/spots.ts', import.meta.url);
const old = existsSync(FILE) ? ((await import(FILE.href)) as { FRONT_SPOTS: Readonly<Record<string, Readonly<Record<string, readonly Row[]>>>> }).FRONT_SPOTS : {};
installRealLand(); settleFrontline();
const luck = (...k: (string | number)[]): number => (hashString(k.join(' ')) % 100_003) / 100_003, tenth = (n: number): number => Math.round(n * 10) / 10;
const roads = contRoads().flatMap((r) => r.points.map((p) => ({ x: p.x, z: p.z })));
/** One walks to it from the road: dry all the way and never too steep. */
const reach = (x: number, z: number): boolean => {
  let q = roads[0]!, d = Infinity; for (const p of roads) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; q = p; } }
  if (d > 110) return false;
  for (let t = 0; t <= d; t += 3) { const k = t / Math.max(1, d), a = q.x + (x - q.x) * k, b = q.z + (z - q.z) * k; if (waterAt(a, b) || contSlope(a, b, 2) > 0.62) return false; }
  return true;
};
// Nothing behind the portal: the camp's wall stands between it and whoever is sent for his first iron, and the arrow would lead him into that wall.
const places = [{ x: FRONT_PLAN.portal.x, z: FRONT_PLAN.portal.z, r: 75 }, ...FRONT_PLAN.nodes.map((n) => ({ x: n.x, z: n.z, r: n.r + 8 })), ...FRONT_PLAN.nodes.flatMap((n) => [...n.camps.map((c) => ({ x: c.x, z: c.z, r: c.r + 4 })), { x: n.yard.x, z: n.yard.z, r: 18 }]), { ...FRONT_PLAN.portal, r: 24 }];
const free = (x: number, z: number): boolean => regionAt(x, z) !== null && !waterAt(x, z) && contSlope(x, z, 2) < 0.5 && contRoadDistance(x, z) > 4 && places.every((p) => Math.hypot(p.x - x, p.z - z) > p.r) && reach(x, z);
const steep = (x: number, z: number): number => { let m = 0; for (let a = 0; a < 8; a++) m = Math.max(m, contSlope(x + Math.sin(a * 0.785) * 8, z + Math.cos(a * 0.785) * 8, 3)); return m; };
const likes = (family: string, x: number, z: number): number => {
  const near = contRoadDistance(x, z) < 40 ? 1.5 : 1, wood = /broadleaf|oldgrowth|conifer|taiga|gloam|jungle/.test(biomeAt(x, z)), s = contSlope(x, z, 3);
  return near * (family === 'metal' ? (steep(x, z) > 0.7 ? 2.5 : steep(x, z) > 0.45 ? 1.4 : 0.15) : family === 'timber' ? (s < 0.32 ? (wood ? 2 : 0.6) : 0) : s < 0.4 ? (wood ? 0.7 : 1) : 0);
};
const xs = roads.map((p) => p.x), zs = roads.map((p) => p.z), box = { minX: Math.min(...xs) - 120, maxX: Math.max(...xs) + 120, minZ: Math.min(...zs) - 120, maxZ: Math.max(...zs) + 120 }, STEP = 14;
const spots: { x: number; z: number; country: string }[] = [];
for (let x = box.minX; x < box.maxX; x += STEP) for (let z = box.minZ; z < box.maxZ; z += STEP) { const px = tenth(x + luck(x, z) * STEP), pz = tenth(z + luck(z, x, 1) * STEP); if (free(px, pz)) spots.push({ x: px, z: pz, country: regionAt(px, pz)! as string }); }
const MOST = [16, 18, 16, 5], APART = [48, 48, 48, 70], out: Record<string, Record<string, Row[]>> = {}, all: { x: number; z: number }[] = [], byStep = (id: string): number => FRONT_MATERIALS.findIndex((m) => m.id === id) % 4;
for (const m of FRONT_MATERIALS) if (m.region) { const c = m.region as string, kept = (old[c]?.[m.id] ?? []).filter((r) => free(r[1], r[2]) && regionAt(r[1], r[2]) === c); (out[c] ??= {})[m.id] = kept.slice(); for (const r of kept) all.push({ x: r[1], z: r[2] }); }
// The best of a land lies round its main place, and nowhere else.
const BY_SEAT = 480, seats = FRONT_PLAN.nodes.filter((n) => n.ring === 4);
const want = FRONT_MATERIALS.filter((m) => m.region).map((m) => ({ m, step: byStep(m.id), used: Math.max(0, ...(old[m.region as string]?.[m.id] ?? []).map((r) => r[0])), spots: spots.filter((s) => s.country === (m.region as string) && (byStep(m.id) < 3 || seats.some((n) => Math.hypot(n.x - s.x, n.z - s.z) < BY_SEAT))).map((s) => ({ ...s, v: likes(m.family, s.x, s.z) * (0.5 + 0.5 * luck(m.id, s.x, s.z)) })).filter((s) => s.v > 0).sort((a, b) => b.v - a.v) }));
for (let more = true; more;) {
  more = false;
  for (const o of want) {
    const mine = out[o.m.region as string]![o.m.id]!;
    if (mine.length >= MOST[o.step]!) continue;
    const i = o.spots.findIndex((s) => mine.every((r) => Math.hypot(r[1] - s.x, r[2] - s.z) > APART[o.step]!) && all.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > 13));
    if (i < 0) { o.spots.length = 0; continue; }
    const s = o.spots.splice(i, 1)[0]!; mine.push([++o.used, s.x, s.z, Math.round(Math.atan2(contHeight(s.x - 2, s.z) - contHeight(s.x + 2, s.z), contHeight(s.x, s.z - 2) - contHeight(s.x, s.z + 2)) * 100) / 100]); all.push(s); more = true;
  }
}
for (const o of want) console.log(o.m.region, o.m.id, out[o.m.region as string]![o.m.id]!.length, 'of', MOST[o.step]);
console.log(spots.length, 'free spots');
const text = Object.entries(out).map(([c, by]) => `  ${c}: {\n${Object.entries(by).map(([m, rows]) => `    ${m}: [${rows.map((r) => `[${r.join(', ')}]`).join(', ')}],`).join('\n')}\n  },`).join('\n');
writeFileSync(FILE, `/** Written by scripts/frontline/lay-materials.ts. Country, material, then number, x, z and which way it looks. A number that has gone is never given again. */\nexport const FRONT_SPOTS: Readonly<Record<string, Readonly<Record<string, readonly (readonly [n: number, x: number, z: number, yaw: number])[]>>>> = {\n${text}\n};\n`);
