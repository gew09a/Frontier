import * as THREE from 'three';
import { contHeight } from '@frontier/shared';
import { farForm, FOREST_TREES, forestForm, NOTCH, type Tree, type TreeForm } from '@frontier/shared/frontline';
import { runSteps, type Steps } from '../../../../steps.ts';
import { PLAIN } from '../../../graphics.ts';
import { boughSkin, FOLIAGE, leafSteps, type Foliage } from '../../../env/giants/crown.ts';
import { barkMaterial, floraMaterial, leafMaterial } from '../../../env/giants/material.ts';
import { createSkin, dice } from '../../../env/giants/skin.ts';
import { GRADES, trunkSteps, type Grade } from '../../../env/giants/trunk.ts';
import { crownOf } from './crown.ts';
import { dress, joined, mossed } from './dress.ts';
import { ROOF } from './roofLaid.ts';
import { notched } from './felled.ts';
import { sawn } from './stump.ts';

/**
 * The trees of the Giant Forest, drawn. Each of them four times: as one sees her who stands between her roots, from the next trunk, from across the river, and as a shape behind all that (HULL). The shapes of all of them lie in four pieces that are
 * there as long as anybody is near enough to the zone, its neighbors too: those are the crowns one sees over the mountains. The finer ones are made when somebody comes, the nearest first, a little in every picture, and given up again when he has gone on.
 */
type Fine = 'near' | 'lean' | 'far';
/** Metres from her middle up to which she is that fine; so much earlier it is made, and so much later given up. */
const UP_TO: Readonly<Record<Fine, number>> = PLAIN ? { near: 0, lean: 110, far: 260 } : { near: 120, lean: 350, far: 700 }, EARLY_M = 70, LATE_M = 260, ORDER: readonly Fine[] = ['near', 'lean', 'far'];
const HULL: Grade = { round: [5, 5, 3], step: [18, 60, 64], ribs: 0.3, braids: false }, HULL_LEAVES: Foliage = { roof: 0.5, least: 1, puffs: 1.5, cards: 3, size: 1.12, tuft: 1.6, hanging: false };
const WOOD: Readonly<Record<Fine, Grade>> = { near: { ...GRADES.near, round: [32, 30, 10] }, lean: { ...GRADES.lean, round: [24, 24, 7] }, far: { ...GRADES.far, round: [12, 12, 5], step: [7, 18, 24] } };
const LEAVES: Readonly<Record<Fine, Foliage>> = { near: { ...FOLIAGE.near, cards: 7, size: 0.66 }, lean: FOLIAGE.lean, far: { ...FOLIAGE.far, puffs: 8, cards: 4, size: 0.86 } };

// ── Colours ──
const C = (h: string): THREE.Color => new THREE.Color(h);
/** In the shade, in the light, in the sun. */
const DYES: Partial<Record<Tree['season'], readonly [THREE.Color, THREE.Color, THREE.Color]>> = { red: [C('#7c2416'), C('#cf4a2c'), C('#f79a5c')], violet: [C('#5a3da0'), C('#a47ae0'), C('#ecc6fa')], gold: [C('#8a5a18'), C('#dba032'), C('#fbd878')], silver: [C('#6f8474'), C('#b9cbb4'), C('#f0f4e0')] };
const GREENS = ['#ffffff', '#f2f4c4', '#dcf0b4', '#f4e8b0', '#cfe8c0', '#e6eab4'].map(C), BARKS = ['#e6d2b8', '#d8c6b0', '#cdbfa6', '#e0c8a8'].map(C);
const k = new THREE.Color();
/** Two greens never stand side by side, and the few that are red or violet are so down to the last leaf: what was dark in them stays dark. */
function dyed(g: THREE.BufferGeometry, t: Tree): void {
  const q = g.getAttribute('color') as THREE.BufferAttribute, a = q.array as Float32Array, d = DYES[t.season], n = q.count;
  if (!d) { const c = GREENS[Math.floor(dice(t.x * 0.37 + t.z) * GREENS.length)]!; const young = t.season === 'new'; for (let i = 0; i < n; i++) { a[i * 3] = a[i * 3]! * c.r * (young ? 0.60 : 1.05); a[i * 3 + 1] = a[i * 3 + 1]! * c.g * (young ? 0.74 : 1.05); a[i * 3 + 2] = a[i * 3 + 2]! * c.b * (young ? 0.90 : 1.05); } return; }
  const lum = new Float32Array(n); for (let i = 0; i < n; i++) lum[i] = a[i * 3]! * 0.3 + a[i * 3 + 1]! * 0.56 + a[i * 3 + 2]! * 0.14; const s = lum.slice().sort(), lo = s[Math.floor(n * 0.05)]!, hi = s[Math.floor(n * 0.97)]!;
  for (let i = 0; i < n; i++) { const v = Math.min(1.1, Math.max(0, (lum[i]! - lo) / (hi - lo))); if (v < 0.45) k.copy(d[0]).lerp(d[1], v / 0.45); else k.copy(d[1]).lerp(d[2], (v - 0.45) / 0.55); k.multiplyScalar(0.8 + 0.3 * v); k.toArray(a, i * 3); }
}
function barked(g: THREE.BufferGeometry, t: Tree): void { const a = (g.getAttribute('color') as THREE.BufferAttribute).array as Float32Array, c = BARKS[Math.floor(dice(t.x + t.z * 0.61) * BARKS.length)]!; for (let i = 0; i < a.length; i += 3) { a[i] = a[i]! * c.r; a[i + 1] = a[i + 1]! * c.g; a[i + 2] = a[i + 2]! * c.b; } }

interface Made { wood: THREE.BufferGeometry; leaves: THREE.BufferGeometry | null; green?: THREE.BufferGeometry }
function* make(f: TreeForm, what: Fine | 'hull', ground: (x: number, z: number) => number): Steps<Made> {
  const skin = createSkin(), stump = f.tree.shape === 'stump', c = stump ? { heaps: [], boughs: [] } : crownOf(f, what === 'far' || what === 'hull', ROOF[f.tree.id]); yield 0.05;
  yield* trunkSteps(f, skin, what === 'hull' ? HULL : WOOD[what], ground, () => 0); const green = what === 'near' && !stump ? createSkin() : null, small = what === 'hull' || stump ? null : dress(f, skin, green, what, c.boughs, LEAVES[what]); yield 0.4; if (what !== 'hull') { boughSkin(c.boughs, skin, what === 'near' ? 6 : 3, 'green'); yield 0.5; }
  const wood = yield* skin.build(); barked(wood, f.tree); if (what !== 'hull') mossed(wood, f); if (f.tree.id === NOTCH.id) notched(wood, { x: f.tree.x, y: f.y, z: f.tree.z, deg: NOTCH.deg, low: NOTCH.low, high: NOTCH.high, deep: NOTCH.deep, r: 0.53 * f.tree.thick }); if (stump) return { wood: sawn(wood, f, what === 'near' ? 48 : what === 'hull' ? 6 : 18), leaves: null };
  const leaves = yield* leafSteps(f, c.heaps, [], what === 'hull' ? HULL_LEAVES : LEAVES[what]); dyed(leaves, f.tree); return { wood, leaves: small ? joined(leaves, yield* small.leaves()) : leaves, ...(green ? { green: yield* green.build() } : {}) };
}

/** Many geometries of one kind in one, of which single ones can be taken out and put back: their corners stay, their faces shrink to nothing. */
function gathered(list: readonly THREE.BufferGeometry[], material: THREE.Material, name: string): { mesh: THREE.Mesh; show(i: number, on: boolean): void } {
  const out = new THREE.BufferGeometry(), corners = list.reduce((s, g) => s + g.getAttribute('position').count, 0), faces = list.reduce((s, g) => s + g.index!.count, 0), index = new Uint32Array(faces), at: { from: number; n: number }[] = [];
  for (const key of Object.keys(list[0]!.attributes)) { const a = list[0]!.getAttribute(key) as THREE.BufferAttribute, all = new (a.array.constructor as new (n: number) => THREE.TypedArray)(corners * a.itemSize); let o = 0; for (const g of list) { const b = g.getAttribute(key) as THREE.BufferAttribute; all.set(b.array as never, o); o += b.array.length; } out.setAttribute(key, new THREE.BufferAttribute(all, a.itemSize, a.normalized)); }
  let o = 0, base = 0; for (const g of list) { const i = g.index!; at.push({ from: o, n: i.count }); for (let q = 0; q < i.count; q++) index[o + q] = i.getX(q) + base; o += i.count; base += g.getAttribute('position').count; }
  const shown = index.slice(), attribute = new THREE.BufferAttribute(shown, 1); out.setIndex(attribute); out.computeBoundingSphere(); for (const g of list) g.dispose();
  const mesh = new THREE.Mesh(out, material), on = list.map(() => true); mesh.name = name; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  return { mesh, show(i, want) { if (on[i] === want) return; on[i] = want; const { from, n } = at[i]!; if (want) shown.set(index.subarray(from, from + n), from); else shown.fill(0, from, from + n); attribute.addUpdateRange(from, n); attribute.needsUpdate = true; } };
}

export interface Grove { readonly object: THREE.Group; /** `near`: the zone's own ground is here, and finer trees may be made on it. */ update(x: number, z: number, near: boolean): void; /** For pictures and tests: resolves when all that is wanted from here stands. */ settle(): Promise<void>; dispose(): void }
export function createGrove(): Grove {
  const object = new THREE.Group(); object.name = 'great trees'; let gone = false;
  interface One { t: Tree; d: number; has: Partial<Record<Fine, { meshes: THREE.Mesh[]; free(): void }>>; hull: ((on: boolean) => void) | null; shown: Fine | null }
  const all: One[] = FOREST_TREES.map((t) => ({ t, d: Infinity, has: {}, hull: null, shown: null })); let busy = false, eyeX = Infinity, eyeZ = Infinity;
  const hullsMade = (async () => {
    // By squares of a thousand metres, so that what is behind one is not drawn.
    const X0 = Math.min(...FOREST_TREES.map((t) => t.x)), Z0 = Math.min(...FOREST_TREES.map((t) => t.z)), SQUARE = 1000, of = (t: Tree): number => Math.floor((t.x - X0) / SQUARE) + 8 * Math.floor((t.z - Z0) / SQUARE);
    for (const q of new Set(FOREST_TREES.map(of))) {
      const list = all.filter(({ t }) => of(t) === q), made: Made[] = []; for (const o of list) { made.push(await runSteps(make(farForm(o.t), 'hull', () => o.t.y), () => 3, () => {})); if (gone) return; }
      const wood = gathered(made.map((m) => m.wood), barkMaterial(false, true), `great trees far ${q}`), leafy = list.filter((_, i) => made[i]!.leaves), leaves = leafy.length ? gathered(made.flatMap((m) => m.leaves ?? []), leafMaterial(), `great crowns far ${q}`) : null; object.add(wood.mesh); if (leaves) object.add(leaves.mesh);
      list.forEach((o, i) => { const j = leafy.indexOf(o); o.hull = (on) => { wood.show(i, on); if (j >= 0) leaves?.show(j, on); }; if (o.shown) o.hull(false); });
    }
  })().catch((e: unknown) => { console.warn('the great trees could not be made:', e); });
  const want = (o: One): Fine | null => ORDER.find((g) => o.d < UP_TO[g] + EARLY_M && !o.has[g] && UP_TO[g] > 0) ?? null;
  const work = async (): Promise<void> => {
    if (busy || gone) return; busy = true;
    try {
      for (;;) {
        // The nearest first; and of her, first what is missing altogether.
        let o: One | null = null, g: Fine | null = null; for (const q of all) { const w = want(q); if (w && (!o || q.d < o.d)) { o = q; g = w; } } if (!o || !g || gone) break;
        if (g === 'near' && !o.has.lean) g = 'lean'; const f = forestForm(o.t), m = await runSteps(make(f, g, contHeight), () => 3, () => {}), meshes: THREE.Mesh[] = []; if (gone) return;
        for (const [geo, mat, name] of [[m.wood, barkMaterial(false, true), 'wood'], [m.leaves, leafMaterial(), 'leaves'], [m.green, floraMaterial(), 'ferns']] as const) if (geo) { const q = new THREE.Mesh(geo, mat); q.name = `great tree ${o.t.id} ${name} ${g}`; q.receiveShadow = true; q.matrixAutoUpdate = false; q.visible = false; object.add(q); meshes.push(q); }
        o.has[g] = { meshes, free() { for (const q of meshes) { q.removeFromParent(); q.geometry.dispose(); } } }; show(o);
      }
    } finally { busy = false; }
  };
  const show = (o: One): void => {
    const best = ORDER.find((g) => o.d < UP_TO[g]), now = best ? ORDER.slice(ORDER.indexOf(best)).find((g) => o.has[g]) ?? ORDER.find((g) => o.has[g]) ?? null : null; if (now === o.shown) return;
    if (o.shown) for (const m of o.has[o.shown]?.meshes ?? []) m.visible = false; if (now) for (const m of o.has[now]!.meshes) m.visible = true; o.hull?.(now === null); o.shown = now;
  };
  return {
    object, async settle() { await hullsMade; while (!gone && (busy || all.some((o) => want(o)))) { void work(); await new Promise((r) => setTimeout(r, 30)); } },
    update(x, z, near) {
      if (Math.hypot(x - eyeX, z - eyeZ) < 3) return; eyeX = x; eyeZ = z;
      for (const o of all) { o.d = near ? Math.hypot(x - o.t.x, z - o.t.z) : Infinity; show(o); for (const g of ORDER) if (o.has[g] && o.d > UP_TO[g] + LATE_M && o.shown !== g) { o.has[g]!.free(); delete o.has[g]; } }
      if (near) void work();
    },
    dispose() { gone = true; object.traverse((m) => { if (m instanceof THREE.Mesh) (m.geometry as THREE.BufferGeometry).dispose(); }); object.removeFromParent(); },
  };
}
