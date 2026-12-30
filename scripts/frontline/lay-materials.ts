/**
 * Lays out where the materials of the lands beyond the portal are taken: `WORLD=frontline npx tsx scripts/frontline/lay-materials.ts`. Run it again when the land has
 * changed: what one can still get to stays where it is, with its number. Like scripts/crafts/lay.ts, which does it for the Aldermark.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { biomeAt, contHeight, contRoadDistance, contRoads, contSlope, hashString, regionAt, waterAt } from '../../packages/shared/src/index.ts';
import { bordersOf, COUNTERS, FRONT_CAVES, frontCell, FRONT_MATERIALS, FRONT_PLAN, HALLS, HAUNTS, homeNow, LAND_GOODS, settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

type Row = readonly [n: number, x: number, z: number, yaw: number];
const FILE = new URL('../../packages/shared/src/frontline/gear/spots.ts', import.meta.url);
const old = existsSync(FILE) ? ((await import(FILE.href)) as { FRONT_SPOTS: Readonly<Record<string, Readonly<Record<string, readonly Row[]>>>> }).FRONT_SPOTS : {};
installRealLand(); settleFrontline();
const luck = (...k: (string | number)[]): number => (hashString(k.join(' ')) % 100_003) / 100_003, tenth = (n: number): number => Math.round(n * 10) / 10;
const roads = contRoads().flatMap((r) => r.points.map((p) => ({ x: p.x, z: p.z })));
/** So far beyond the outermost roads the land is looked at: to the foot of the mountains. Everywhere one gets on foot from the portal: squares of five metres, never too steep, never through deep water. What lies on an island in the rock is of no use to anybody. */
const ROUND_M = 1900, STEP_M = 5, all0 = { minX: Math.min(...roads.map((p) => p.x)) - ROUND_M, minZ: Math.min(...roads.map((p) => p.z)) - ROUND_M }, W = Math.ceil((Math.max(...roads.map((p) => p.x)) + ROUND_M - all0.minX) / STEP_M), H = Math.ceil((Math.max(...roads.map((p) => p.z)) + ROUND_M - all0.minZ) / STEP_M), foot = new Uint8Array(W * H);
{
  const at = (i: number): [number, number] => [all0.minX + (i % W) * STEP_M, all0.minZ + Math.floor(i / W) * STEP_M], cell = (x: number, z: number): number => Math.round((x - all0.minX) / STEP_M) + W * Math.round((z - all0.minZ) / STEP_M), high = new Float32Array(W * H).fill(NaN), h = (i: number): number => (Number.isNaN(high[i]!) ? high[i] = contHeight(...at(i)) : high[i]!);
  const q = [cell(FRONT_PLAN.start.x, FRONT_PLAN.start.z)]; foot[q[0]!] = 1;
  while (q.length) { const i = q.pop()!, c = i % W, r = Math.floor(i / W); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const u = c + dc, v = r + dr, j = v * W + u; if (u < 1 || v < 1 || u >= W - 1 || v >= H - 1 || foot[j] || h(j) - h(i) > 0.62 * STEP_M || (waterAt(...at(j))?.depth ?? 0) > 1) continue; foot[j] = 1; q.push(j); } }
}
const reach = (x: number, z: number): boolean => foot[Math.round((x - all0.minX) / STEP_M) + W * Math.round((z - all0.minZ) / STEP_M)] === 1;
// Nothing behind the portal: the camp's wall stands between it and whoever is sent for his first iron, and the arrow would lead him into that wall.
const places = [{ x: FRONT_PLAN.portal.x, z: FRONT_PLAN.portal.z, r: 75 }, ...FRONT_PLAN.nodes.map((n) => ({ x: n.x, z: n.z, r: n.r + 8 })), ...FRONT_PLAN.nodes.flatMap((n) => [...n.camps.map((c) => ({ x: c.x, z: c.z, r: c.r + 4 })), { x: n.yard.x, z: n.yard.z, r: 18 }]), { ...FRONT_PLAN.portal, r: 24 },
  // Nor among the tents of whoever is at work there, in a den, before the door of a hall or in the mouth of a cave.
  ...HAUNTS.map((h) => ({ x: h.x, z: h.z, r: h.r })), ...FRONT_PLAN.wilds.map((w) => ({ x: w.x, z: w.z, r: w.r + 6 })), ...FRONT_PLAN.pickets.map((q) => ({ x: q.x, z: q.z, r: q.r + 4 })), ...HALLS.map((h) => ({ x: h.at.x, z: h.at.z, r: 40 })), ...FRONT_CAVES.map((c) => { const m = c.plan(contHeight).mouths[0]!; return { x: m.x, z: m.z, r: 14 }; }), ...COUNTERS.map((c) => ({ ...c, r: 14 }))];
/** And not in what stands by the roads. */
const CELL = 64, stands = (x: number, z: number): boolean => frontCell(Math.floor(x / CELL), Math.floor(z / CELL)).clears.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.5);
/** The lines, too, whoever holds them: what lies under a wall nobody can dig up. */
const line = bordersOf(FRONT_PLAN).flatMap((b) => b.stretches.flatMap((q) => q.points)), clear = (x: number, z: number): boolean => line.every((q) => Math.hypot(q.x - x, q.z - z) > 9);
/** Round the camp nobody is sent to the edge of a cliff or under it: he walks straight at what he sees. */
const NEAR_M = 560, plain = (x: number, z: number): boolean => {
  const { x: hx, z: hz } = FRONT_PLAN.portal, d = Math.hypot(hx - x, hz - z); if (d > NEAR_M) return true;
  for (let a = 0; a < 8; a++) for (const r of [7, 14]) if (contSlope(x + Math.sin(a * 0.785) * r, z + Math.cos(a * 0.785) * r, 3) > 0.7) return false;
  for (let k = 6; k < Math.min(110, d - 80); k += 6) { const u = x + ((hx - x) * k) / d, v = z + ((hz - z) * k) / d; if (contSlope(u, v, 3) > 0.7 || (waterAt(u, v)?.depth ?? 0) > 1.6) return false; }
  return true;
};
const free = (x: number, z: number): boolean => clear(x, z) && regionAt(x, z) !== null && !waterAt(x, z) && contSlope(x, z, 2) < 0.5 && contRoadDistance(x, z) > 4 && places.every((p) => Math.hypot(p.x - x, p.z - z) > p.r) && !stands(x, z) && plain(x, z) && reach(x, z);
const steep = (x: number, z: number): number => { let m = 0; for (let a = 0; a < 8; a++) m = Math.max(m, contSlope(x + Math.sin(a * 0.785) * 8, z + Math.cos(a * 0.785) * 8, 3)); return m; };
const likes = (family: string, x: number, z: number): number => {
  const near = contRoadDistance(x, z) < 60 ? 1.25 : 1, wood = /broadleaf|oldgrowth|conifer|taiga|gloam|jungle/.test(biomeAt(x, z)), s = contSlope(x, z, 3);
  return near * (family === 'metal' ? (steep(x, z) > 0.7 ? 2.5 : steep(x, z) > 0.45 ? 1.4 : 0.15) : family === 'timber' ? (s < 0.32 ? (wood ? 2 : 0.6) : 0) : s < 0.4 ? (wood ? 0.7 : 1) : 0);
};
const xs = roads.map((p) => p.x), zs = roads.map((p) => p.z), box = { minX: Math.min(...xs) - ROUND_M, maxX: Math.max(...xs) + ROUND_M, minZ: Math.min(...zs) - ROUND_M, maxZ: Math.max(...zs) + ROUND_M }, STEP = 14;
const spots: { x: number; z: number; country: string }[] = [];
for (let x = box.minX; x < box.maxX; x += STEP) for (let z = box.minZ; z < box.maxZ; z += STEP) { const px = tenth(x + luck(x, z) * STEP), pz = tenth(z + luck(z, x, 1) * STEP); if (free(px, pz)) spots.push({ x: px, z: pz, country: regionAt(px, pz)! as string }); }
/** What is at home in a country lies there so often on a square kilometre, by its step, but never fewer than this and never more than that; and half as often where it lies besides (goods/, `also`). */
const PER_KM2 = [15, 13, 10], LEAST = 30, MOST = 110, BEST = 10, APART = [48, 48, 48, 60], out: Record<string, Record<string, Row[]>> = {}, all: { x: number; z: number }[] = [], byStep = (id: string): number => FRONT_MATERIALS.findIndex((m) => m.id === id) % 4;
const km2 = (c: string): number => (spots.filter((s) => s.country === c).length * STEP * STEP) / 1e6, many = (step: number, c: string, share: number): number => (step === 3 ? BEST : Math.round(Math.max(LEAST, Math.min(MOST, PER_KM2[step]! * km2(c))) * share));
/** Whoever has just come through finds only the plainest near by: nothing better within so many metres of the portal. And of that there is enough round the camp, wherever the countries lie (`FIRST`). */
const FAR_M = [0, 750, 1300, 0], FIRST = { near: 120, far: 430, each: 12, apart: 42 } as const, home = FRONT_PLAN.portal, off = (s: { x: number; z: number }): number => Math.hypot(s.x - home.x, s.z - home.z);
const lies: { m: (typeof FRONT_MATERIALS)[number]; c: string; most: number }[] = [];
for (const m of FRONT_MATERIALS) if (m.region) lies.push({ m, c: m.region as string, most: many(byStep(m.id), m.region as string, 1) });
for (const g of LAND_GOODS) for (const [c, ids] of Object.entries(g.also ?? {})) if (homeNow(c) === c) for (const id of ids) lies.push({ m: FRONT_MATERIALS.find((m) => m.id === id)!, c, most: many(byStep(id), c, 0.5) });
for (const { m, c } of lies) { const kept = (old[c]?.[m.id] ?? []).filter((r) => free(r[1], r[2]) && regionAt(r[1], r[2]) === c && off({ x: r[1], z: r[2] }) > FAR_M[byStep(m.id)]!); (out[c] ??= {})[m.id] = kept.slice(); for (const r of kept) all.push({ x: r[1], z: r[2] }); }
// The best of a land lies round its main place, and nowhere else.
const BY_SEAT = 620, seats = FRONT_PLAN.nodes.filter((n) => n.ring === 4);
const want = lies.map(({ m, c, most }) => ({ m, c, most, step: byStep(m.id), used: Math.max(0, ...(old[c]?.[m.id] ?? []).map((r) => r[0])), spots: spots.filter((s) => s.country === c && off(s) > FAR_M[byStep(m.id)]! && (byStep(m.id) < 3 || seats.some((n) => Math.hypot(n.x - s.x, n.z - s.z) < BY_SEAT))).map((s) => ({ ...s, v: likes(m.family, s.x, s.z) * (0.5 + 0.5 * luck(m.id, s.x, s.z)) })).filter((s) => s.v > 0).sort((a, b) => b.v - a.v) }));
const put = (o: (typeof want)[number], i: number): void => { const s = o.spots.splice(i, 1)[0]!; out[o.c]![o.m.id]!.push([++o.used, s.x, s.z, Math.round(Math.atan2(contHeight(s.x - 2, s.z) - contHeight(s.x + 2, s.z), contHeight(s.x, s.z - 2) - contHeight(s.x, s.z + 2)) * 100) / 100]); all.push(s); };
for (const id of new Set(want.filter((o) => o.step === 0).map((o) => o.m.id))) {
  const of = want.filter((o) => o.m.id === id), near = (): Row[] => of.flatMap((o) => out[o.c]![id]!).filter((r) => { const d = off({ x: r[1], z: r[2] }); return d > FIRST.near && d < FIRST.far; });
  for (let n = near(); n.length < FIRST.each; n = near()) {
    const best = of.flatMap((o) => { const i = o.spots.findIndex((s) => off(s) > FIRST.near && off(s) < FIRST.far && n.every((r) => Math.hypot(r[1] - s.x, r[2] - s.z) > FIRST.apart) && all.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > 13)); return i < 0 ? [] : [{ o, i, v: o.spots[i]!.v }]; }).sort((a, b) => b.v - a.v)[0];
    if (!best) break; put(best.o, best.i);
  }
}
for (let more = true; more;) {
  more = false;
  for (const o of want) {
    const mine = out[o.c]![o.m.id]!;
    if (mine.length >= o.most) continue;
    const i = o.spots.findIndex((s) => mine.every((r) => Math.hypot(r[1] - s.x, r[2] - s.z) > APART[o.step]!) && all.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > 13));
    if (i < 0) { o.spots.length = 0; continue; }
    put(o, i); more = true;
  }
}
for (const o of want) console.log(o.c, o.m.id, out[o.c]![o.m.id]!.length, 'of', o.most);
console.log(spots.length, 'free spots');
const text = Object.entries(out).map(([c, by]) => `  ${c}: {\n${Object.entries(by).map(([m, rows]) => `    ${m}: [${rows.map((r) => `[${r.join(', ')}]`).join(', ')}],`).join('\n')}\n  },`).join('\n');
writeFileSync(FILE, `/** Written by scripts/frontline/lay-materials.ts. Country, material, then number, x, z and which way it looks. A number that has gone is never given again. */\nexport const FRONT_SPOTS: Readonly<Record<string, Readonly<Record<string, readonly (readonly [n: number, x: number, z: number, yaw: number])[]>>>> = {\n${text}\n};\n`);
