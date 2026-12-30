import type * as THREE from 'three';
import type { Concept, Stage } from '../index.ts';
import { bank, beams, clouds, falls, halos, type Fall, type Lamp, type Puff } from '../air.ts';
import { between, isle, rim, type Isle } from '../isles.ts';
import { at, dice, placed, smooth, type P3 } from '../kit.ts';
import { airship, birds, glider, lots, many, rootRoad, strewn, treeShape, type Spot, type Way } from '../stuff.ts';

/** Floating Mountains: islands in the air, tied together by living roots as wide as a road. What falls from them is the rain of the land below. */
const LEAF = treeShape({ card: 'broadleaf', leaf: '#6f9a3c', leaf2: '#8fb04a', high: 17, wide: 13, cards: 42 }, 1), LEAF2 = treeShape({ card: 'canopy', leaf: '#5c8a40', leaf2: '#7ba24a', high: 21, wide: 14, cards: 40 }, 2), GOLD = treeShape({ card: 'broadleaf', leaf: '#c99a3a', leaf2: '#d9b452', high: 15, wide: 12, cards: 36 }, 3), FIR = treeShape({ card: 'conifer', leaf: '#3f6b45', leaf2: '#55803f', high: 25, wide: 9, from: 0.12, cards: 60, heaps: 4 }, 4), BLOOM = treeShape({ card: 'blossom', leaf: '#8fae62', leaf2: '#a9bb70', bloom: '#f3dfe6', high: 13, wide: 12, cards: 38 }, 5);
/** Woods on an island: firs up the slopes, broad trees on the shelves, meadows left open. */
function woods(i: Isle, n: number, seed: number, s: readonly [number, number] = [0.8, 1.35], free: (x: number, z: number) => number = () => 1): THREE.Object3D[] {
  const R = i.o.r, box = [-R * 1.2, R * 1.2, -R * 1.2, R * 1.2] as const, [ax, ay, az] = i.o.at, put = (l: Spot[]): Spot[] => l.map((p) => ({ ...p, at: [p.at[0] + ax, p.at[1] + ay, p.at[2] + az] })), patch = (x: number, z: number, k: number): number => smooth(0.42, 0.62, 0.5 + 0.5 * Math.sin(x / (R * 0.16) + k) * Math.cos(z / (R * 0.19) - k * 2)) * free(x, z);
  const sets = [[LEAF, 0.4, 1], [LEAF2, 0.35, 2.2], [FIR, 0.9, 4], [GOLD, 0.08, 0.6], [BLOOM, 0.1, 5]] as const;
  return sets.map(([g, k, q], j) => many(g, put(strewn(i, Math.round(n * (j === 2 ? 1.5 : k * 1.6)), box, seed * 10 + j, (x, z, y) => patch(x, z, q) * (j === 2 ? 0.35 + 0.65 * smooth(R * 0.05, R * 0.35, y) : 1 - smooth(R * 0.12, R * 0.4, y)), { s, flat: j === 2 ? 1.25 : 0.7, tints: ['#ffffff', '#e9efd2', '#d4e2c4', '#fff3d6'] }))));
}
const town = (i: Isle, n: number, c: readonly [number, number], wide: number, seed: number, s = 1): Spot[] => strewn(i, n, [c[0] - wide, c[0] + wide, c[1] - wide, c[1] + wide], seed, (x, z) => 1 - smooth(wide * 0.6, wide, Math.hypot(x - c[0], z - c[1])), { flat: 0.45, s: [s, s * 1.15], sink: 0.4 }).filter((p, k, all) => all.findIndex((q) => Math.hypot(q.at[0] - p.at[0], q.at[2] - p.at[2]) < 11 * s) === k).map((p) => ({ ...p, at: [p.at[0] + i.o.at[0], p.at[1] + i.o.at[1], p.at[2] + i.o.at[2]] }));
/** Who is on the road: a trader's wagons, riders, walkers. */
function travellers(stage: Stage, w: Way, from: number, to: number, n: number, seed: number): Spot[] {
  const r = dice(seed), wagons: Spot[] = [], folk = ['folk_carter', 'folk_peddler', 'folk_farmer', 'warrior', 'ranger', 'mage', 'folk_farmwife', 'folk_child', 'folk_huntress', 'folk_monk']; for (let i = 0; i < n; i++) { const t = from + ((to - from) * (i + 0.6 * r())) / n, back = r() < 0.3, y = w.yaw(t) + (back ? Math.PI : 0), side = (back ? 0.16 : -0.14) + 0.08 * (r() - 0.5), p = w.on(t, side); if (i % 5 === 1) { wagons.push({ at: [p.x, p.y, p.z], yaw: y, s: 1.1, look: i }); const q = w.on(t + 5.2 / w.long, side); stage.put('mount_horse#walk', q.x, q.y, q.z, w.yaw(t)); } else if (i % 5 === 3) stage.put(`${folk[3 + (i % 3)]}@mount_horse#walk`, p.x, p.y, p.z, y); else stage.put(`${folk[i % folk.length]}#walk`, p.x, p.y, p.z, y); } return wagons;
}
/** Water over the edge wherever it is said. */
const spill = (i: Isle, yaws: readonly number[], wide: number, down: number, whole = 0.75): Fall[] => yaws.map((y, k) => { const p = rim(i, y); return { from: [p[0], p[1] + 0.6, p[2]], to: [p[0] + Math.sin(y) * 8, down, p[2] + Math.cos(y) * 8], wide: wide * (k % 2 ? 0.6 : 1), out: 7, yaw: y, whole, spread: 1.1 }; });

function hero(stage: Stage): THREE.Object3D[] {
  const A = isle({ seed: 3, r: 110, at: [-100, 290, 170], shelves: 6, deep: 1.0, step: 1.7, peaks: [1, 34], path: (x, z) => 1 - smooth(2.2, 4.4, Math.abs(x + 10 + 9 * Math.sin(z / 24))) }), B = isle({ seed: 8, r: 230, at: [190, 322, 820], shelves: 9, peaks: [6, 300], deep: 0.95, step: 4, earth: { snow: 205 } }), C = isle({ seed: 5, r: 165, at: [-470, 405, 900], shelves: 7, peaks: [4, 215], deep: 1.15, step: 4, earth: { snow: 165 } }), D = isle({ seed: 12, r: 175, at: [760, 285, 1050], shelves: 7, peaks: [3, 235], deep: 1.05, step: 4.5, earth: { snow: 190 } });
  const E = isle({ seed: 21, r: 330, at: [-190, 470, 2050], shelves: 9, peaks: [7, 470], deep: 1.0, step: 8, earth: { snow: 230 } }), F = isle({ seed: 27, r: 270, at: [1250, 420, 2350], shelves: 8, peaks: [5, 380], deep: 1.1, step: 8, earth: { snow: 230 } }), G = isle({ seed: 33, r: 260, at: [-1350, 560, 2300], shelves: 8, peaks: [5, 360], deep: 1.1, step: 8, earth: { snow: 220 } });
  const small = [[60, 250, 420, 26], [-190, 330, 560, 20], [430, 400, 700, 30], [-20, 200, 640, 34], [-330, 300, 620, 24], [560, 210, 700, 32], [330, 300, 520, 14], [-660, 480, 1150, 46], [60, 560, 1500, 60], [560, 540, 1700, 70]].map(([x, y, z, r], k) => isle({ seed: 50 + k, r: r!, at: [x!, y!, z!], shelves: 5, peaks: k % 3 ? [0, 0] : [2, r! * 0.8], deep: 1.7, step: Math.max(1.6, r! / 14) }));
  const all = [A, B, C, D, E, F, G], link = (a: Isle, b: Isle, wide: number, seed: number, sag: number, more: Partial<Parameters<typeof rootRoad>[1]> = {}): Way => { const [ax, , az] = a.o.at, [bx, , bz] = b.o.at, y = Math.atan2(bx - ax, bz - az), p = rim(a, y), q = rim(b, y + Math.PI), n = 6, pts: P3[] = [[p[0] - Math.sin(y) * 14, p[1] - 1.5, p[2] - Math.cos(y) * 14]]; for (let i = 0; i <= n; i++) { const t = i / n, m = between(p, q, t, sag * 4 * t * (1 - t) + 2), w = wide * 1.5 * Math.sin(t * 5 + seed); pts.push([m[0] + Math.cos(y) * w, m[1], m[2] - Math.sin(y) * w]); } pts.push([q[0] + Math.sin(y) * 14, q[1] - 1.5, q[2] + Math.cos(y) * 14]); return rootRoad(pts, { wide, seed, hold: [a, b], holdAt: [a.o.at, b.o.at], ...more }); };
  const ab = link(A, B, 8, 1, 34, { step: 1.6, lamps: 22, grass: 6, hang: 1.6, cords: 7 }), bc = link(B, C, 9, 2, 30, { step: 3, hang: 1.4 }), bd = link(B, D, 9, 3, 26, { step: 3, hang: 1.3 }), ce = link(C, E, 12, 4, 60, { step: 6 }), be = link(B, E, 13, 5, 40, { step: 6 }), df = link(D, F, 12, 6, 60, { step: 7 }), cg = link(C, G, 12, 7, 60, { step: 7 });
  const lamps: Lamp[] = [...ab.lamps], out: THREE.Object3D[] = [...all.map((i) => i.mesh), ...small.map((i) => i.mesh), ...[ab, bc, bd, ce, be, df, cg].flatMap((w) => w.objects)];
  const near = (x: number, z: number): number => smooth(26, 44, Math.hypot(x - 8, z + 20));
  out.push(...woods(A, 170, 1, [0.6, 1.05], near), ...woods(B, 900, 2, [0.9, 1.5]), ...woods(C, 520, 3), ...woods(D, 520, 4), ...woods(E, 900, 5, [1.6, 2.6]), ...woods(F, 520, 6, [1.6, 2.6]), ...woods(G, 520, 7, [1.6, 2.6]), ...small.flatMap((i, k) => woods(i, 34, 60 + k, [0.5, 0.9])));
  // The village of the travellers, and a town on the big one.
  const home = town(A, 90, [8, -18], 40, 5); out.push(...lots('highland.cottage', home.filter((_, i) => i % 2 === 0)), ...lots('wood.gable_house', home.filter((_, i) => i % 2 === 1)));
  const big = town(B, 260, [-40, -120], 90, 6, 1.35); out.push(...lots('highland.gable_house', big.filter((_, i) => i % 3 !== 0)), ...lots('highland.fine_house', big.filter((_, i) => i % 3 === 0))); for (const h of [...home, ...big]) lamps.push({ at: [h.at[0], h.at[1] + 3.4, h.at[2]], r: 3, k: 0.5 });
  out.push(...lots('cart', travellers(stage, ab, 0.06, 0.8, 26, 4)));
  const ship = airship(['#e4d3a4', '#2c7d86'], 1); out.push(at(ship.group, 34, 322, 205, 0.5, 1.15)); const far = airship(['#e8ddc0', '#b8503a'], 2); out.push(at(far.group, -150, 392, 520, -1.1, 1.2)); const third = airship(['#d8cfae', '#6a5a9a'], 3); out.push(at(third.group, 460, 372, 640, 2.1, 1.2));
  ([[95, 316, 170, 0.9], [130, 345, 260, 0.6]] as const).forEach(([x, y, z, a], k) => { const g = glider(k ? ['#3d7fa0', '#efe6cc'] : ['#c9503a', '#efe2c2']); g.rotation.z = k ? 0.3 : -0.25; out.push(at(g, x, y, z, a)); stage.put('ranger#glide', x, y - 1.7, z, a); });
  out.push(birds([60, 372, 420], 26, 220, 50, 2.6, 1), birds([-260, 430, 700], 30, 260, 70, 3.2, 2), birds([330, 470, 900], 30, 320, 80, 4, 3), birds([20, 305, 160], 9, 60, 16, 1.1, 4, '#f2f0ea'));
  out.push(falls([...spill(B, [2.75, 3.3, 3.75, 4.3], 13, 10), ...spill(C, [2.6, 3.4], 10, 10, 0.7), ...spill(D, [3.4, 4.1], 11, 0, 0.7), ...spill(E, [2.9, 3.5, 4.2], 24, 20, 0.6), ...spill(A, [0.9], 4, 60, 0.4), ...spill(F, [3.6], 22, 0, 0.6), ...spill(G, [2.6], 22, 0, 0.6)]));
  const puffs: Puff[] = [...bank(420, 330, 1300, 260, 60, 1, 12), ...bank(-300, 395, 1450, 300, 70, 2, 12), ...bank(760, 250, 760, 130, 34, 3, 9, 0.6), ...bank(-620, 330, 1250, 220, 60, 4, 10), ...bank(80, 190, 980, 220, 40, 5, 10, 0.55), ...bank(1500, 520, 2900, 500, 130, 6, 12), ...bank(-900, 560, 3000, 600, 160, 7, 14), ...bank(230, 640, 2700, 500, 120, 8, 12), ...bank(-260, 235, 520, 70, 18, 9, 7, 0.4)];
  out.push(clouds(puffs), halos(lamps)); return out;
}

const concept: Concept = {
  land: { x: -420, z: 900, yaw: 120 }, sight: 14000,
  mood: { haze: '#cfdde0', mid: '#93bdd6', high: '#3c78b6', sun: '#ffe2ae', sunI: 4.2, hemiI: 2.7, sight: 7600, mist: 2600, mistTop: 60, cover: 0.34, motes: 0, rain: 0, snow: 0 },
  build: (stage) => hero(stage),
  shots: { hero: { x: 0, y: 332, z: 0, pitch: -1, fov: 44, t: 0.245, shade: { half: 620, ahead: 520 } } },
};
export default concept;
void placed; void beams;
