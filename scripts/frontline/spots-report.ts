/**
 * What of the second world has been left behind when its land was laid anew: `WORLD=frontline npx tsx scripts/frontline/spots-report.ts [out.json]`.
 * One line for each haunt, wild place, job, hall and landmark that stands wrong, and why; with a file name it writes down where everything stands, for whoever looks
 * for a better spot. The rules are those of server/test/frontSpots.test.ts and frontJobs.test.ts.
 */
import { writeFileSync } from 'node:fs';
import { contHeight, contRoadDistance, contRoads, contSlope, waterAt } from '../../packages/shared/src/index.ts';
import { COUNTERS, FRONT_PLAN, FRONT_WILDS, HALLS, HAUNTS, JOBS, bordersOf, handsAt, inHaunt, lairOf, settleFrontline, theDelves, trailOf, walkAt, walkLength } from '../../packages/shared/src/frontline/index.ts';
import { SPOTS } from '../../packages/shared/src/frontline/tales/shore/nodes.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { onFoot } from '../../packages/server/test/frontFeet.ts';

installRealLand(); settleFrontline();
interface P { readonly x: number; readonly z: number }
const feet = onFoot({ height: contHeight, water: waterAt }), off = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z), dry = (p: P): boolean => waterAt(p.x, p.z) === null, at = (p: P): string => `${p.x.toFixed(0)},${p.z.toFixed(0)}`;
const all: { kind: string; id: string; x: number; z: number; r: number; yaw: number; why: string[] }[] = [], line = bordersOf(FRONT_PLAN).flatMap((b) => b.stretches.flatMap((s) => s.points));
/** Metres to the nearest road; a path may lead to somebody's door. */
const toRoad = (p: P): number => contRoads().reduce((m, w) => (w.path ? m : w.points.reduce((k, q) => Math.min(k, off(q, p)), m)), 200);
const fought = (p: P, r: number): string[] => [...FRONT_PLAN.nodes.filter((n) => off(n, p) < n.r + r || n.camps.some((c) => off(c, p) < c.r + r + 20)).map((n) => `in ${n.name}`), ...FRONT_PLAN.pickets.filter((q) => off(q, p) < q.r + r + 20).map((q) => `at picket ${q.id}`)];
const say = (kind: string, id: string, p: P & { yaw?: number }, r: number, why: string[]): void => { all.push({ kind, id, x: Math.round(p.x), z: Math.round(p.z), r, yaw: p.yaw ?? 0, why }); if (why.length) console.log(`${kind} ${id} ${at(p)} r${r}: ${why.length > 4 ? `${why.slice(0, 4).join('; ')} and ${why.length - 4} more` : why.join('; ')}`); };
const spot = (p: P, name: string, slope: number, road = 0): string[] => [...(dry(p) ? [] : [`${name} wet`]), ...(contSlope(p.x, p.z, 4) > slope ? [`${name} steep ${contSlope(p.x, p.z, 4).toFixed(2)}`] : []), ...(contRoadDistance(p.x, p.z) < road ? [`${name} in a road`] : []), ...(feet.reached(p.x, p.z) ? [] : [`${name} out of reach`])];
for (const h of HAUNTS) say('haunt', h.id, h, h.r, [...h.things.flatMap(([kind, r, a]) => spot(inHaunt(h, [r, a]), kind, 0.3, 5)), ...h.foes.flatMap((f) => f.at.flatMap((q) => spot(inHaunt(h, q), f.enemy, 0.4))), ...fought(h, h.r), ...(line.some((q) => off(q, h) < h.r) ? ['in a line'] : []), ...FRONT_WILDS.filter((w) => off(w, h) < w.r + h.r).map((w) => `in ${w.id}`), ...HAUNTS.filter((o) => o !== h && off(o, h) < o.r + h.r + 60).map((o) => `beside ${o.id}`), ...COUNTERS.filter((c) => off(c, h) < h.r + 30).map(() => 'lookout in it')]);
for (const w of FRONT_WILDS) {
  const r = w.kind === 'cave' ? 2.5 : w.r, near = [...FRONT_PLAN.nodes].sort((a, b) => off(a, w) - off(b, w))[0]!, rim = [0.5, 1].flatMap((k) => Array.from({ length: 12 }, (_, i) => ({ x: w.x + Math.sin((i * Math.PI) / 6) * r * k, z: w.z + Math.cos((i * Math.PI) / 6) * r * k })));
  say('wild', w.id, w, w.r, [...new Set([...spot(w, 'middle', 9), ...rim.flatMap((p) => spot(p, 'rim', w.kind === 'cave' ? 0.6 : 0.35).filter((t) => !t.includes('reach')).map((t) => t.replace(/ [\d.]+$/, ''))), ...(toRoad(w) < w.r + 40 ? [`road ${toRoad(w).toFixed(0)} m off`] : []), ...fought(w, w.r), ...(near.id !== w.near ? [`belongs to ${w.near}, nearer is ${near.id}`] : []), ...(w.kind !== 'cave' && w.kind !== 'cache' && off(near, w) > 1000 ? ['far from its place'] : []), ...(line.some((q) => off(q, w) < w.r + 8) ? ['in a line'] : []), ...FRONT_WILDS.filter((o) => o !== w && off(o, w) < 200).map((o) => `beside ${o.id}`), ...(HALLS.some((h) => off(h.at, w) < 100) ? ['before a hall'] : [])])]);
}
for (const d of theDelves()) if (d.plan.bank < 2.6 || d.plan.cover < 1) console.log(`cave ${d.def.id}: rock ${d.plan.bank.toFixed(1)}, cover ${d.plan.cover.toFixed(1)}`);
for (const h of HALLS) say('hall', h.id, h.at, 10, Array.from({ length: 12 }, (_, i) => ({ x: h.at.x + Math.sin(i * 0.5236) * 9, z: h.at.z + Math.cos(i * 0.5236) * 9 })).flatMap((p) => spot(p, 'yard', 0.35)));
for (const j of JOBS) {
  const pts: P[] = j.kind === 'trail' ? [...trailOf(j), ...(lairOf(j)?.foes ?? [])] : j.kind === 'hold' ? [j.spot] : j.kind === 'walk' ? Array.from({ length: Math.floor(walkLength(j) / 10) + 1 }, (_, i) => walkAt(j, i * 10)) : [...handsAt(j)];
  say('job', j.id, pts[0]!, 5, [...pts.flatMap((p, i) => spot(p, `${i}`, 0.4, j.kind === 'walk' || j.kind === 'hold' ? 0 : 3)), ...(j.kind === 'hold' ? Array.from({ length: 12 }, (_, i) => ({ x: j.spot.x + Math.sin(i * 0.5236) * 12, z: j.spot.z + Math.cos(i * 0.5236) * 12 })).flatMap((p) => spot(p, 'round', 0.45)) : [])]);
  const l = j.kind === 'trail' ? pts.at(-1)! : null; if (l) all.push({ kind: 'end', id: j.id, x: l.x, z: l.z, r: 12, yaw: 0, why: [] });
}
for (const s of SPOTS) say('spot', s.part, s, s.r, s.r < 100 ? spot(s, 'middle', 0.4) : []);
COUNTERS.forEach((c, i) => say('lookout', `${i}`, c, 6, spot(c, 'middle', 0.35)));
for (const n of FRONT_PLAN.nodes) all.push({ kind: 'node', id: n.id, x: n.x, z: n.z, r: n.r, yaw: 0, why: [] }, ...n.camps.map((c, i) => ({ kind: 'camp', id: `${n.id}.${i}`, x: c.x, z: c.z, r: c.r, yaw: 0, why: [] })));
for (const q of FRONT_PLAN.pickets) all.push({ kind: 'picket', id: q.id, x: q.x, z: q.z, r: q.r, yaw: 0, why: [] });
for (const [i, q] of line.entries()) if (i % 2 === 0) all.push({ kind: 'line', id: '', x: Math.round(q.x), z: Math.round(q.z), r: 10, yaw: 0, why: [] });
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(all));
console.log(`${all.filter((a) => a.why.length).length} stand wrong`);
