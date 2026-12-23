import { AREAS, AREA_IDS, FOOTPRINTS, PEOPLE, VALE_BOUNDS, VALE_PERSON_IDS, VALE_ROADS, VALE_STRUCTURES, areaEdge, lakeAt, valeGround, valeHeight, valeScatter, valeSpawns } from '../../packages/shared/src/index.ts';
import { createPicture, type Rgb } from '../realm/picture.ts';

/**
 * Briarvale from above: relief, roads, places, everything that stands there, trees, people, enemies.
 *   npx tsx scripts/vale/plan.ts out.png [x,z,metres] [bare]     the whole vale, or a square round a point; `bare` leaves trees and enemies out
 */
const [out = '/tmp/vale.png', where = '0,0,640', bare] = process.argv.slice(2), [cx = 0, cz = 0, span = 640] = where.split(',').map(Number), W = 1280, k = W / span, x0 = cx - span / 2, z0 = cz - span / 2, p = createPicture(W, W), at = (x: number, z: number): [number, number] => [(x - x0) * k, (z - z0) * k];
for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
  const x = x0 + i / k, z = z0 + j / k; if (Math.abs(x) > VALE_BOUNDS.maxX || Math.abs(z) > VALE_BOUNDS.maxZ) continue;
  const h = valeHeight(x, z), s = Math.max(-1, Math.min(1, (valeHeight(x + 1.5, z + 1.5) - h) * 0.45)), g = valeGround(x, z), c: number[] = [126, 140, 92], to = (r: number, q: number, b: number, t: number): void => { c[0]! += (r - c[0]!) * t; c[1]! += (q - c[1]!) * t; c[2]! += (b - c[2]!) * t; };
  to(74, 104, 58, g.forest * 0.8); to(58, 88, 78, g.pine * 0.8); to(150, 128, 112, g.heath * 0.7); to(214, 184, 96, g.farm * 0.8); to(150, 146, 156, g.web * 0.7); to(150, 146, 138, g.stone * 0.8); to(128, 132, 116, g.grave * 0.7); to(104, 86, 96, g.blight * 0.7); to(196, 180, 146, g.shore * 0.7); to(178, 158, 124, g.town * 0.8);
  if (lakeAt(x, z) < 1) to(70, 118, 146, 0.9); const l = 1 - s * 0.8 + (h - 20) * 0.004; p.dot(i, j, [c[0]! * l, c[1]! * l, c[2]! * l]);
}
for (const r of VALE_ROADS) for (let i = 1; i < r.points.length; i++) p.line(...at(r.points[i - 1]!.x, r.points[i - 1]!.z), ...at(r.points[i]!.x, r.points[i]!.z), [206, 178, 130], Math.max(1, Math.round(r.half * k)));
for (const id of AREA_IDS) { const a = AREAS[id]; for (let i = 0; i < 90; i++) { const t = (i / 90) * Math.PI * 2, u = ((i + 0.6) / 90) * Math.PI * 2; p.line(...at(a.x + Math.sin(t) * areaEdge(id, t), a.z + Math.cos(t) * areaEdge(id, t)), ...at(a.x + Math.sin(u) * areaEdge(id, u), a.z + Math.cos(u) * areaEdge(id, u)), [250, 236, 190]); } }
if (!bare) for (const t of valeScatter()) p.disc(...at(t.x, t.z), Math.max(1, Math.round((t.h > 12 ? 1.6 : 0.8) * k)), t.h > 12 ? [38, 60, 34] : [96, 92, 84]);
for (const s of VALE_STRUCTURES) {
  const f = FOOTPRINTS[s.kind], c = Math.cos(s.yaw), n = Math.sin(s.yaw), col: Rgb = /^host|war_tent|burnt/.test(s.kind) ? [70, 44, 40] : /wall|palis|fence|cliff|hedge/.test(s.kind) ? [96, 84, 72] : f.k === 'none' ? [226, 210, 150] : [150, 66, 44];
  if (f.k === 'box' || f.k === 'gate') { const q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => at(s.x + c * a * f.hx * s.s + n * b * f.hz * s.s, s.z - n * a * f.hx * s.s + c * b * f.hz * s.s)); for (let i = 0; i < 4; i++) p.line(...q[i]!, ...q[(i + 1) % 4]!, col, span < 300 ? 1 : 0); } else p.disc(...at(s.x, s.z), Math.max(1, Math.round((f.k === 'circle' ? f.r * s.s : 1.2) * k)), col);
}
if (!bare) for (const e of valeSpawns()) p.disc(...at(e.x, e.z), 2, [214, 40, 34]);
for (const id of VALE_PERSON_IDS) p.disc(...at(PEOPLE[id].x, PEOPLE[id].z), 3, [60, 120, 230]);
for (const id of AREA_IDS) p.words(AREAS[id].name, ...at(AREAS[id].x, AREAS[id].z), [255, 246, 214], 2);
p.save(out);
