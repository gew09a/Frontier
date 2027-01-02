import * as THREE from 'three';
import { nearAt, neighborHere } from '@frontier/shared/frontline';
import type { Marvel } from '../../env/continent/marvels.ts';
import { stamp, type Placement, type Prop } from '../../env/kit/prop.ts';
import { createMeshBuilder } from '../../materials/geo/index.ts';
import { toonStructureMaterial } from '../../materials/index.ts';

/**
 * What a zone is known by: some dozens of things as large as a village, a ship or a tower, each of its own kind. Each is there three times: as one sees it who stands before it, plainer across a bay, and as a shape with the right colours
 * as far as the eye goes. The plainest of all of them are one draw call for the whole zone, and whoever is seen better at the moment is left out of it. Nothing is made before the zone's ground is here, and then a little in every picture.
 */
export type Level = 0 | 1 | 2;
export interface Bit { readonly make: () => Prop; readonly at: Placement }
export interface Piece { readonly id: string; readonly x: number; readonly y: number; readonly z: number; /** From its middle to its edge. */ readonly reach: number; /** So far from its edge it is seen whole, and so far off plainer. */ readonly near: number; readonly mid: number; bits(level: Level): readonly Bit[] }
export const bit = (make: () => Prop, x = 0, y = 0, z = 0, yaw = 0, scale = 1, tilt?: readonly [number, number]): Bit => ({ make, at: { p: [x, y, z], yaw, scale, ...(tilt ? { tilt } : {}) } });

interface One { readonly p: Piece; want: Level; has: [THREE.Mesh | null, THREE.Mesh | null]; shown: Level; from: number; count: number; d: number }
/** So much of every picture goes into making, and of the long pictures of a weak machine an eighth; a piece is given up again so much further out than it is made. */
const WORK_MS = 5, MOST_MS = 200, OUT = 1.25, LOOK_MS = 250;
/** For pictures and measurements: all that is missing for an eye here, at once. */
const settling = new Map<string, (eye: THREE.Vector3) => void>();
export const settleStages = (eye: THREE.Vector3): void => { for (const f of settling.values()) f(eye); };
function* made(p: Piece, level: Level): Generator<void, THREE.BufferGeometry, void> { const mb = createMeshBuilder(false); for (const b of p.bits(level)) { const prop = b.make(); stamp(mb, prop, b.at); yield; } return mb.build(false); }

export function createStage(zone: string, pieces: () => readonly Piece[], more?: () => THREE.Object3D, mirror?: THREE.Material): Marvel {
  const object = new THREE.Group(); object.name = `capes ${zone}`; const material = toonStructureMaterial(), none = new THREE.BufferGeometry(); none.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); none.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); none.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  // One that is always asked to be drawn, and says so: it is the clock of all this, and carries the shapes of all that is far away.
  const far = new THREE.Mesh(none, material); far.frustumCulled = false; far.name = `${zone} afar`; object.add(far);
  let all: One[] = [], extra: THREE.Object3D | null = null, inWater: THREE.Mesh | null = null, next = 0, whole: Uint16Array | Uint32Array | null = null, job: { o: One | null; level: Level; run: Generator<void, THREE.BufferGeometry, void> } | null = null, shapes: THREE.BufferGeometry[] = [], stands = false;
  const drop = (): void => { for (const o of all) for (const m of o.has) if (m) { m.geometry.dispose(); m.removeFromParent(); } for (const g of shapes) g.dispose(); if (inWater) { inWater.geometry.dispose(); inWater.removeFromParent(); inWater = null; } if (far.geometry !== none) far.geometry.dispose(); far.geometry = none; extra?.removeFromParent(); all = []; extra = null; whole = null; job = null; shapes = []; stands = false; };
  const choose = (): void => {
    let changed = false;
    for (const o of all) { const best: Level = o.want === 0 && o.has[0] ? 0 : o.want < 2 && o.has[1] ? 1 : o.want === 1 && o.has[0] ? 0 : 2; if (best !== o.shown) { o.shown = best; changed = true; } o.has.forEach((m, k) => { if (m) m.visible = o.shown === k; }); }
    if (!changed || !whole) return; const index = far.geometry.index!; let n = 0; for (const o of all) if (o.shown === 2) { index.array.set(whole.subarray(o.from, o.from + o.count), n); n += o.count; } index.needsUpdate = true; far.geometry.setDrawRange(0, Math.max(3, n)); if (n === 0) far.geometry.setDrawRange(0, 0);
  };
  const look = (eye: THREE.Vector3): void => {
    for (const o of all) { o.d = Math.hypot(eye.x - o.p.x, eye.z - o.p.z) - o.p.reach; const k = (l: Level): number => (o.want <= l ? OUT * 0.92 : 1); o.want = o.d < o.p.near * k(0) ? 0 : o.d < o.p.mid * k(1) ? 1 : 2; for (const l of [0, 1] as const) { const m = o.has[l]; if (m && o.d > (l ? o.p.mid : o.p.near) * OUT + 40) { m.geometry.dispose(); m.removeFromParent(); o.has[l] = null; } } }
    choose();
  };
  const begin = (): void => {
    if (job) return; if (!stands) { const o = all[shapes.length]; if (o) job = { o, level: 2, run: made(o.p, 2) }; return; }
    let best: One | null = null, level: Level = 1; for (const o of all) for (const l of [1, 0] as const) if (o.want <= l && !o.has[l] && (!best || o.d + (l ? 0 : 60) < best.d + (level ? 0 : 60))) { best = o; level = l; if (l === 1) break; }
    if (best) job = { o: best, level, run: made(best.p, level) };
  };
  const done = (o: One, level: Level, g: THREE.BufferGeometry): void => {
    if (level === 2) { shapes.push(g); if (shapes.length === all.length) { const [geometry, from] = together(shapes, all.map((q) => q.p)); all.forEach((q, i) => { q.from = from[i]![0]; q.count = from[i]![1]; }); for (const s of shapes) s.dispose(); far.geometry = geometry; whole = geometry.index!.array.slice() as Uint32Array; stands = true; for (const q of all) q.shown = 2; if (mirror) { const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(geometry.attributes)) g.setAttribute(name, a); g.setIndex(new THREE.BufferAttribute(whole, 1)); const m = new THREE.Mesh(g, mirror); m.name = `${zone} in the water`; m.frustumCulled = false; m.renderOrder = 2; object.add(m); inWater = m; } if (more) object.add(extra = more()); } return; }
    const m = new THREE.Mesh(g, material); m.name = `${o.p.id} ${level}`; m.position.set(o.p.x, o.p.y, o.p.z); m.castShadow = level === 0; m.receiveShadow = true; m.updateMatrixWorld(true); m.matrixAutoUpdate = false; m.visible = false; object.add(m); o.has[level] = m; choose();
  };
  const tick = (eye: THREE.Vector3, work: number): boolean => {
    const now = performance.now(), here = neighborHere(zone); if (!here) { if (all.length) drop(); return false; }
    if (all.length === 0) { all = pieces().map((p) => ({ p, want: 2, has: [null, null], shown: 2, from: 0, count: 0, d: Infinity })); if (all.length === 0) return false; }
    if (now > next) { next = now + LOOK_MS; look(eye); }
    const until = now + work; do { begin(); if (!job) break; const r = job.run.next(); if (r.done) { const { o, level } = job; job = null; done(o!, level, r.value); } } while (performance.now() < until);
    return job !== null;
  };
  let last = performance.now(); far.onBeforeRender = (_r, _s, camera) => { const now = performance.now(), long = now - last; last = now; tick(camera.position, Math.max(WORK_MS, Math.min(MOST_MS, long / 8))); };
  settling.set(zone, (eye) => { next = 0; while (tick(eye, 200)) { /* until nothing is left */ } next = 0; tick(eye, 200); });
  // In the forest the mountains stand between.
  return { id: `capes ${zone}`, object, update(_dt, x, z) { object.visible = zone === 'forest' || nearAt(x, z)?.id !== 'forest'; }, dispose() { settling.delete(zone); drop(); none.dispose(); } };
}
/** Many shapes as one, each at its place, and where the triangles of each begin. */
function together(list: readonly THREE.BufferGeometry[], at: readonly { x: number; y: number; z: number }[]): [THREE.BufferGeometry, [number, number][]] {
  const out = new THREE.BufferGeometry(), verts = list.reduce((n, g) => n + g.attributes.position!.count, 0), tris = list.reduce((n, g) => n + g.index!.count, 0), index = new Uint32Array(tris), from: [number, number][] = [];
  for (const [name, a] of Object.entries(list[0]!.attributes) as [string, THREE.BufferAttribute][]) {
    const Kind = (name === 'position' ? Float32Array : a.array.constructor) as new (n: number) => Float32Array, all = new Kind(verts * a.itemSize); let v = 0;
    list.forEach((g, i) => { const b = g.attributes[name] as THREE.BufferAttribute, src = b.array; all.set(src.subarray(0, b.count * b.itemSize) as Float32Array, v); if (name === 'position') for (let k = 0; k < b.count; k++) { all[v + k * 3] = b.getX(k) + at[i]!.x; all[v + k * 3 + 1] = b.getY(k) + at[i]!.y; all[v + k * 3 + 2] = b.getZ(k) + at[i]!.z; } v += b.count * b.itemSize; });
    out.setAttribute(name, Object.assign(new THREE.BufferAttribute(all, a.itemSize, a.normalized), { gpuType: a.gpuType }));
  }
  let n = 0, v = 0; for (const g of list) { const s = g.index!; for (let k = 0; k < s.count; k++) index[n + k] = s.getX(k) + v; from.push([n, s.count]); n += s.count; v += g.attributes.position!.count; } out.setIndex(new THREE.BufferAttribute(index, 1));
  return [out, from];
}
