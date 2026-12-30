/**
 * Lays out where the materials of the lands beyond the portal are taken: `WORLD=frontline npx tsx scripts/frontline/lay-materials.ts`. Run it again when the land has
 * changed: what one can still get to stays where it is, with its number. Like scripts/crafts/lay.ts, which does it for the Aldermark.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { biomeAt, cellGround, contHeight, contRoadDistance, contRoads, contSlope, hashString, regionAt, waterAt } from '../../packages/shared/src/index.ts';
import { bordersOf, COUNTERS, FRONT_CAVES, frontCell, FRONT_MATERIALS, FRONT_PLAN, HALLS, HAUNTS, homeNow, LAND_GOODS, roundsOf, settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { onFoot } from '../../packages/server/test/frontFeet.ts';

type Row = readonly [n: number, x: number, z: number, yaw: number];
const FILE = new URL('../../packages/shared/src/frontline/gear/spots.ts', import.meta.url);
const old = existsSync(FILE) ? ((await import(FILE.href)) as { FRONT_SPOTS: Readonly<Record<string, Readonly<Record<string, readonly Row[]>>>> }).FRONT_SPOTS : {};
installRealLand(); settleFrontline();
const luck = (...k: (string | number)[]): number => (hashString(k.join(' ')) % 100_003) / 100_003, tenth = (n: number): number => Math.round(n * 10) / 10;
const roads = contRoads().flatMap((r) => r.points.map((p) => ({ x: p.x, z: p.z })));
/** So far beyond the outermost roads the land is looked at: to the foot of the mountains. */
const ROUND_M = 1900;
/** Everywhere one gets on foot from the portal. What lies on a ledge in the rock is of no use to anybody. */
const reach = onFoot({ height: contHeight, water: waterAt }).reached;
// Nothing behind the portal: the camp's wall stands between it and whoever is sent for his first iron, and the arrow would lead him into that wall.
const places = [{ x: FRONT_PLAN.portal.x, z: FRONT_PLAN.portal.z, r: 75 }, ...FRONT_PLAN.nodes.map((n) => ({ x: n.x, z: n.z, r: n.r + 8 })), ...FRONT_PLAN.nodes.flatMap((n) => [...n.camps.map((c) => ({ x: c.x, z: c.z, r: c.r + 4 })), { x: n.yard.x, z: n.yard.z, r: 18 }]), { ...FRONT_PLAN.portal, r: 24 },
  // Nor among the tents of whoever is at work there, in a den, before the door of a hall or in the mouth of a cave.
  ...HAUNTS.map((h) => ({ x: h.x, z: h.z, r: h.r })), ...FRONT_PLAN.wilds.map((w) => ({ x: w.x, z: w.z, r: w.r + 6 })), ...FRONT_PLAN.pickets.map((q) => ({ x: q.x, z: q.z, r: q.r + 4 })), ...HALLS.map((h) => ({ x: h.at.x, z: h.at.z, r: 40 })), ...FRONT_CAVES.map((c) => { const m = c.plan(contHeight).mouths[0]!; return { x: m.x, z: m.z, r: 14 }; }), ...COUNTERS.map((c) => ({ ...c, r: 14 })),
  // Nor where theirs, or ours, fell and dig (line/spots.ts).
  ...FRONT_PLAN.nodes.flatMap((n) => roundsOf(FRONT_PLAN, n.id)).flatMap((q) => (q.kind === 'gang' || q.kind === 'watch' ? [{ x: q.path[0]!.x, z: q.path[0]!.z, r: 14 }] : []))];
/** And not in what stands by the roads. */
const CELL = 64, stands = (x: number, z: number): boolean => frontCell(Math.floor(x / CELL), Math.floor(z / CELL)).clears.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.5);
/** The lines, too, whoever holds them: what lies under a wall nobody can dig up. */
const line = bordersOf(FRONT_PLAN).flatMap((b) => b.stretches.flatMap((q) => q.points)), clear = (x: number, z: number): boolean => line.every((q) => Math.hypot(q.x - x, q.z - z) > 9);
/** Nor so close to a trunk or a stone that one cannot get at it. Asked last: the growth of a square is some work. */
const among = (s: { x: number; z: number }): boolean => { for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) for (const p of cellGround(Math.floor(s.x / CELL) + dx, Math.floor(s.z / CELL) + dz).scatter) if (Math.hypot(p.x - s.x, p.z - s.z) < p.r + 1.9) return true; return false; };
/** Round the camp nobody is sent to the edge of a cliff or under it: he walks straight at what he sees. */
const NEAR_M = 560, plain = (x: number, z: number): boolean => {
  const { x: hx, z: hz } = FRONT_PLAN.portal, d = Math.hypot(hx - x, hz - z); if (d > NEAR_M) return true; if (contHeight(x, z) < 3) return false;
  for (let a = 0; a < 8; a++) for (const r of [7, 14, 22]) if (contSlope(x + Math.sin(a * 0.785) * r, z + Math.cos(a * 0.785) * r, 3) > 0.7) return false;
  for (let k = 6; k < Math.min(200, d - 80); k += 6) { const u = x + ((hx - x) * k) / d, v = z + ((hz - z) * k) / d; if (contSlope(u, v, 3) > 0.7 || (waterAt(u, v)?.depth ?? 0) > 1.6) return false; }
  return true;
};
const free = (x: number, z: number): boolean => clear(x, z) && regionAt(x, z) !== null && !waterAt(x, z) && contSlope(x, z, 2) < 0.5 && contRoadDistance(x, z) > 4 && places.every((p) => Math.hypot(p.x - x, p.z - z) > p.r) && !stands(x, z) && plain(x, z) && reach(x, z);
const steep = (x: number, z: number): number => { let m = 0; for (let a = 0; a < 8; a++) m = Math.max(m, contSlope(x + Math.sin(a * 0.785) * 8, z + Math.cos(a * 0.785) * 8, 3)); return m; };
const likes = (family: string, x: number, z: number): number => {
  // Nothing grows on the bare beach.
  if (family !== 'metal' && biomeAt(x, z) === 'beach') return 0;
  const near = contRoadDistance(x, z) < 60 ? 1.25 : 1, wood = /broadleaf|oldgrowth|conifer|taiga|gloam|jungle/.test(biomeAt(x, z)), s = contSlope(x, z, 3);
  return near * (family === 'metal' ? (steep(x, z) > 0.7 ? 2.5 : steep(x, z) > 0.45 ? 1.4 : steep(x, z) > 0.3 ? 0.6 : 0.15) : family === 'timber' ? (s < 0.32 ? (wood ? 2 : 0.6) : 0) : s < 0.4 ? (wood ? 0.7 : 1) : 0);
};
const xs = roads.map((p) => p.x), zs = roads.map((p) => p.z), box = { minX: Math.min(...xs) - ROUND_M, maxX: Math.max(...xs) + ROUND_M, minZ: Math.min(...zs) - ROUND_M, maxZ: Math.max(...zs) + ROUND_M }, STEP = 14;
const spots: { x: number; z: number; country: string }[] = [];
for (let x = box.minX; x < box.maxX; x += STEP) for (let z = box.minZ; z < box.maxZ; z += STEP) { const px = tenth(x + luck(x, z) * STEP), pz = tenth(z + luck(z, x, 1) * STEP); if (free(px, pz)) spots.push({ x: px, z: pz, country: regionAt(px, pz)! as string }); }
/** What is at home in a country lies there so often on a square kilometre, by its step, but never fewer than this and never more than that; and half as often where it lies besides (goods/, `also`). */
const PER_KM2 = [15, 14, 14], LEAST = 30, MOST = 110, BEST = 10, APART = [48, 48, 48, 60], out: Record<string, Record<string, Row[]>> = {}, all: { x: number; z: number }[] = [], byStep = (id: string): number => FRONT_MATERIALS.findIndex((m) => m.id === id) % 4;
const km2 = (c: string): number => (spots.filter((s) => s.country === c).length * STEP * STEP) / 1e6, many = (step: number, c: string, share: number): number => (step === 3 ? BEST : Math.round(Math.max(LEAST, Math.min(MOST, PER_KM2[step]! * km2(c))) * share));
/** Whoever has just come through finds only the plainest near by: nothing better within so many metres of the portal. And of that there is enough round the camp, wherever the countries lie (`FIRST`). */
const FAR_M = [0, 750, 1300, 0], FIRST = { near: 120, far: 430, each: 12, apart: 42 } as const,
  /** What the first evening asks most of lies together, as it does in nature: ore along a rocky slope, flax in one corner of a meadow. So he finds the place once and fills his bag there, instead of running from one lump to the next all round the camp. Whoever makes mail wants 67 of iron before that evening is over, whoever makes cloth 49 of flax, and what he has taken is not there again until it is over. */
  HEAPS: Readonly<Partial<Record<string, { heaps: number; each: number }>>> = { metal: { heaps: 3, each: 9 }, fibre: { heaps: 3, each: 7 } }, HEAP = { near: 140, far: 360, r: 44, apart: 13, others: 85, /** Rock comes out of a slope, and not out of a flat meadow: no ground that is worth less to it. */ least: { metal: 0.3 } as Readonly<Partial<Record<string, number>>> } as const, home = FRONT_PLAN.portal, off = (s: { x: number; z: number }): number => Math.hypot(s.x - home.x, s.z - home.z);
const lies: { m: (typeof FRONT_MATERIALS)[number]; c: string; most: number }[] = [];
for (const m of FRONT_MATERIALS) if (m.region) lies.push({ m, c: m.region as string, most: many(byStep(m.id), m.region as string, 1) });
for (const g of LAND_GOODS) for (const [c, ids] of Object.entries(g.also ?? {})) if (homeNow(c) === c) for (const id of ids) lies.push({ m: FRONT_MATERIALS.find((m) => m.id === id)!, c, most: many(byStep(id), c, 0.5) });
for (const { m, c } of lies) { const kept = (old[c]?.[m.id] ?? []).filter((r) => free(r[1], r[2]) && regionAt(r[1], r[2]) === c && off({ x: r[1], z: r[2] }) > FAR_M[byStep(m.id)]! && likes(m.family, r[1], r[2]) > 0 && !among({ x: r[1], z: r[2] })); (out[c] ??= {})[m.id] = kept.slice(); for (const r of kept) all.push({ x: r[1], z: r[2] }); }
// The best of a land lies round its main place, and nowhere else.
const BY_SEAT = 620, seats = FRONT_PLAN.nodes.filter((n) => n.ring === 4);
const want = lies.map(({ m, c, most }) => ({ m, c, most, step: byStep(m.id), used: Math.max(0, ...(old[c]?.[m.id] ?? []).map((r) => r[0])), spots: spots.filter((s) => s.country === c && off(s) > FAR_M[byStep(m.id)]! && (byStep(m.id) < 3 || seats.some((n) => Math.hypot(n.x - s.x, n.z - s.z) < BY_SEAT))).map((s) => ({ ...s, v: likes(m.family, s.x, s.z) * (0.5 + 0.5 * luck(m.id, s.x, s.z)) })).filter((s) => s.v > 0).sort((a, b) => b.v - a.v) }));
const put = (o: (typeof want)[number], i: number): void => { const s = o.spots.splice(i, 1)[0]!; out[o.c]![o.m.id]!.push([++o.used, s.x, s.z, Math.round(Math.atan2(contHeight(s.x - 2, s.z) - contHeight(s.x + 2, s.z), contHeight(s.x, s.z - 2) - contHeight(s.x, s.z + 2)) * 100) / 100]); all.push(s); };
for (const id of new Set(want.filter((o) => o.step === 0).map((o) => o.m.id))) {
  const of = want.filter((o) => o.m.id === id), near = (): Row[] => of.flatMap((o) => out[o.c]![id]!).filter((r) => { const d = off({ x: r[1], z: r[2] }); return d > FIRST.near && d < FIRST.far; });
  for (let n = near(); n.length < FIRST.each; n = near()) {
    const best = of.flatMap((o) => { const i = o.spots.findIndex((s) => off(s) > FIRST.near && off(s) < FIRST.far && n.every((r) => Math.hypot(r[1] - s.x, r[2] - s.z) > FIRST.apart) && all.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > 13) && !among(s)); return i < 0 ? [] : [{ o, i, v: o.spots[i]!.v }]; }).sort((a, b) => b.v - a.v)[0];
    if (!best) break; put(best.o, best.i);
  }
}
for (const id of new Set(want.filter((o) => o.step === 0).map((o) => o.m.id))) {
  const of = want.filter((o) => o.m.id === id), h = HEAPS[of[0]!.m.family], least = HEAP.least[of[0]!.m.family] ?? 0, had: { x: number; z: number }[] = []; if (!h) continue;
  const all1 = (): Row[] => of.flatMap((o) => out[o.c]![id]!), close = (a: { x: number; z: number }, x: number, z: number, r: number): boolean => Math.hypot(a.x - x, a.z - z) < r;
  // Those from the last time first.
  for (const [, x, z] of all1()) { const d = off({ x, z }); if (d > HEAP.near && d < HEAP.far && all1().filter((r) => close({ x, z }, r[1], r[2], HEAP.r)).length >= h.each && had.every((q) => !close(q, x, z, HEAP.others))) had.push({ x, z }); }
  while (had.length < h.heaps) {
    const may = of.flatMap((o) => o.spots.filter((s) => s.v >= least && off(s) > HEAP.near && off(s) < HEAP.far + HEAP.r)).filter((s) => all.every((q) => !close(q, s.x, s.z, HEAP.apart)) && !among(s));
    // The richest ground for it, and of two as good the one nearer to the camp.
    const worth = (c: { x: number; z: number }): number => may.filter((s) => close(s, c.x, c.z, HEAP.r)).sort((a, b) => b.v - a.v).slice(0, h.each * 2).reduce((n, s) => n + s.v, 0) * (1.6 - off(c) / HEAP.far);
    const at = may.filter((s) => off(s) < HEAP.far && had.every((q) => !close(q, s.x, s.z, HEAP.others))).map((s) => ({ s, w: worth(s) })).sort((a, b) => b.w - a.w)[0]?.s; if (!at) break;
    had.push({ x: at.x, z: at.z });
    for (let n = all1().filter((r) => close(at, r[1], r[2], HEAP.r)).length; n < h.each; n++) {
      const best = of.flatMap((o) => { const i = o.spots.findIndex((s) => s.v >= least && close(at, s.x, s.z, HEAP.r) && all.every((q) => !close(q, s.x, s.z, HEAP.apart)) && !among(s)); return i < 0 ? [] : [{ o, i, v: o.spots[i]!.v }]; }).sort((a, b) => b.v - a.v)[0];
      if (!best) break; put(best.o, best.i);
    }
  }
  console.log('heaps of', id, had.map((q) => `${Math.round(q.x)},${Math.round(q.z)} (${Math.round(off(q))} m): ${all1().filter((r) => close(q, r[1], r[2], HEAP.r)).length}`).join('; '));
}
for (let more = true; more;) {
  more = false;
  for (const o of want) {
    const mine = out[o.c]![o.m.id]!;
    if (mine.length >= o.most) continue;
    const i = o.spots.findIndex((s) => mine.every((r) => Math.hypot(r[1] - s.x, r[2] - s.z) > APART[o.step]!) && all.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > 13) && !among(s));
    if (i < 0) { o.spots.length = 0; continue; }
    put(o, i); more = true;
  }
}
for (const o of want) console.log(o.c, o.m.id, out[o.c]![o.m.id]!.length, 'of', o.most);
console.log(spots.length, 'free spots');
const text = Object.entries(out).map(([c, by]) => `  ${c}: {\n${Object.entries(by).map(([m, rows]) => `    ${m}: [${rows.map((r) => `[${r.join(', ')}]`).join(', ')}],`).join('\n')}\n  },`).join('\n');
writeFileSync(FILE, `/** Written by scripts/frontline/lay-materials.ts. Country, material, then number, x, z and which way it looks. A number that has gone is never given again. */\nexport const FRONT_SPOTS: Readonly<Record<string, Readonly<Record<string, readonly (readonly [n: number, x: number, z: number, yaw: number])[]>>>> = {\n${text}\n};\n`);
