import { cos, hypot, sin } from '../exact.ts';
import { extentOf, trianglesOf, type Drawn, type Model, type Trouble } from './drawn.ts';
import { INSIDE } from './roads.ts';

/** One part of a model that hangs together: a plank, a wall, a stone. Its corners, and the ways its sides look (three numbers each). */
interface Piece { readonly p: Float32Array; readonly n: Float32Array }
const parts = new WeakMap<Model, Piece[]>();
/** Parts smaller than this in every direction are nails and knots, and nobody sees where they go. */
const SMALL = 0.3;
function piecesOf(m: Model): Piece[] {
  let out = parts.get(m); if (out) return out;
  const { p, f } = m, at = new Map<string, number>(), id = new Int32Array(p.length / 3), up: number[] = [], pts: number[] = [];
  for (let i = 0; i < id.length; i++) { const k = `${Math.round(p[i * 3]! * 500)},${Math.round(p[i * 3 + 1]! * 500)},${Math.round(p[i * 3 + 2]! * 500)}`; let v = at.get(k); if (v === undefined) { v = up.length; at.set(k, v); up.push(v); pts.push(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!); } id[i] = v; }
  const root = (v: number): number => { while (up[v] !== v) v = up[v] = up[up[v]!]!; return v; };
  for (let i = 0; i < f.length; i += 3) { const a = root(id[f[i]!]!); up[root(id[f[i + 1]!]!)] = a; up[root(id[f[i + 2]!]!)] = a; }
  const own = new Map<number, { v: number[]; n: Map<string, [number, number, number]> }>();
  for (let v = 0; v < up.length; v++) { const r = root(v); let o = own.get(r); if (!o) own.set(r, o = { v: [], n: new Map() }); o.v.push(pts[v * 3]!, pts[v * 3 + 1]!, pts[v * 3 + 2]!); }
  for (let i = 0; i < f.length; i += 3) {
    const a = id[f[i]!]! * 3, b = id[f[i + 1]!]! * 3, c = id[f[i + 2]!]! * 3, ux = pts[b]! - pts[a]!, uy = pts[b + 1]! - pts[a + 1]!, uz = pts[b + 2]! - pts[a + 2]!, vx = pts[c]! - pts[a]!, vy = pts[c + 1]! - pts[a + 1]!, vz = pts[c + 2]! - pts[a + 2]!;
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = hypot(x, y, z); if (l < 1e-6) continue; const s = (x || y || z) < 0 ? -1 / l : 1 / l; x *= s; y *= s; z *= s;
    const n = own.get(root(id[f[i]!]!))!.n; if (n.size < 14) n.set(`${Math.round(x * 5)},${Math.round(y * 5)},${Math.round(z * 5)}`, [x, y, z]);
  }
  out = [...own.values()].filter(({ v }) => { for (let k = 0; k < 3; k++) { let lo = Infinity, hi = -Infinity; for (let i = k; i < v.length; i += 3) { lo = Math.min(lo, v[i]!); hi = Math.max(hi, v[i]!); } if (hi - lo > SMALL) return true; } return false; }).map(({ v, n }) => ({ p: Float32Array.from(v), n: Float32Array.from([...n.values()].flat()) }));
  parts.set(m, out); return out;
}
interface Placed { readonly p: Float32Array; readonly n: Float32Array; readonly b: Float32Array }
const placed = new WeakMap<Drawn, Placed[]>();
/** The same where they are in the world. A house counts as filled up to the eaves: whatever stands in its wall from outside stands in its room as well. */
function placedOf(d: Drawn): Placed[] {
  let out = placed.get(d); if (out) return out;
  const c = cos(d.yaw), s = sin(d.yaw), put = (q: Piece): Placed => {
    const p = new Float32Array(q.p.length), n = new Float32Array(q.n.length), b = Float32Array.of(Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity);
    for (let i = 0; i < p.length; i += 3) { const x = q.p[i]! * d.sx, z = q.p[i + 2]! * d.sz; p[i] = d.x + x * c + z * s; p[i + 1] = d.y + q.p[i + 1]! * d.sy + x * (d.right ?? 0) + z * (d.front ?? 0); p[i + 2] = d.z - x * s + z * c; for (let k = 0; k < 3; k++) { b[k * 2] = Math.min(b[k * 2]!, p[i + k]!); b[k * 2 + 1] = Math.max(b[k * 2 + 1]!, p[i + k]!); } }
    for (let i = 0; i < n.length; i += 3) { const x = q.n[i]! / d.sx, y = q.n[i + 1]! / d.sy, z = q.n[i + 2]! / d.sz, l = hypot(x, y, z); n[i] = (x * c + z * s) / l; n[i + 1] = y / l; n[i + 2] = (z * c - x * s) / l; }
    return { p, n, b };
  };
  const all = [...piecesOf(d.model)]; if (d.solid) { const [x, z, h] = d.solid; all.push({ p: Float32Array.from([-x, 0.2, -z, x, 0.2, -z, x, 0.2, z, -x, 0.2, z, -x, h, -z, x, h, -z, x, h, z, -x, h, z].map((v, i) => (i % 3 === 0 ? v / d.sx : v))), n: Float32Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1) }); }
  placed.set(d, out = all.map(put)); return out;
}
/** How far one would have to be pushed so that they no longer touch; 0 when they do not. Every part is taken for as full as its outline. */
function depth(a: Placed, b: Placed, enough: number): number {
  for (let k = 0; k < 6; k += 2) if (Math.min(a.b[k + 1]!, b.b[k + 1]!) - Math.max(a.b[k]!, b.b[k]!) <= enough) return 0;
  let least = Infinity;
  const along = (x: number, y: number, z: number): boolean => {
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let i = 0; i < a.p.length; i += 3) { const v = a.p[i]! * x + a.p[i + 1]! * y + a.p[i + 2]! * z; if (v < a0) a0 = v; if (v > a1) a1 = v; }
    for (let i = 0; i < b.p.length; i += 3) { const v = b.p[i]! * x + b.p[i + 1]! * y + b.p[i + 2]! * z; if (v < b0) b0 = v; if (v > b1) b1 = v; }
    least = Math.min(least, a1 - b0, b1 - a0); return least > enough;
  };
  if (!along(1, 0, 0) || !along(0, 1, 0) || !along(0, 0, 1)) return 0;
  for (const n of [a.n, b.n]) for (let i = 0; i < n.length; i += 3) if (!along(n[i]!, n[i + 1]!, n[i + 2]!)) return 0;
  // Edge against edge: enough ways round in the plane and leaning.
  for (let k = 0; k < 8; k++) { const t = (k * Math.PI) / 8, x = cos(t), z = sin(t); if (!along(x, 0, z) || !along(x * 0.707, 0.707, z * 0.707) || !along(x * 0.707, -0.707, z * 0.707)) return 0; }
  return least;
}
/** Together on purpose: a wall and its gate, a tree and the bench round it, a house and what hangs on it. Both ways round. */
const ROW = 'wall|fence|hedge|palisade|gate|_arch|tower|stakes|barricade|_rail|bee_bole|cord_wood|cut_face|cliff|castle|crib|boulder|^tor$|menhir|mine_entrance|barrow_door|bastion|thorn_hall|bramble';
/** Crowns grow into each other; that is what makes a wood of them. */
const TREE = /^(fir|spruce|larch|pine|snag|birch|oak|beech|chestnut|mossoak|fieldelm|poplar|willow|rowan|webtree|tree|deadtree|burnttree|appletree|stump|log|felled|ringed_trunk|named_tree|gold_tree|moth_tree|great_stump|heart_oak|oak_tower)$/;
const TOGETHER: readonly (readonly [RegExp, RegExp])[] = [
  [TREE, TREE], [TREE, /cliff|boulder|^tor$|cut_face|silk_tree|tree_house/],
  [new RegExp(ROW), new RegExp(ROW)],
  // Hung on, grown up, laid out, spun over.
  [/^(ivy|planter|shop_sign|boarded|hand_mark|bunting|washing|tree_lights|shields|rosette|candle_cluster|f_ribbons|web_\w+|cocoon|silk_shroud|red_thread|rails|duckboard)$/, /./],
  [/tree_ring|oak_stair|f_ribbons/, /oak|chestnut|appletree|lime/], [/^(field|grain|crop_row|stook)$/, /scarecrow|crow_tree|stook/], [/lavender|flower_bed|garden/, /skep|lavender|bee_bole/], [/apple_ladder|apple_heap/, /appletree/],
  // Rock lies in rock, rubble lies where it fell.
  [/rubble|stones|rock|cliff|bones|bone_pile|driftwood|spring_head/, /rubble|stones|ruin|burnt|broken|rock|cliff|bones|bone_pile|chimney_stack|castle|throne|spring_head|cut_face|driftwood|f_ribs/],
  // Over water one thing leans on the next.
  [/dock|boardwalk|jetty|bridge|quay/, /dock|boardwalk|jetty|bridge|quay|ferry_post|stilt/], [/drowned_nave/, /drowned_spire/], [/log_step|broad_step/, /log_step|broad_step|statue|rubble/], [/gallery_/, /./], [/bramble|field(?!_)|garden/, /bone_pile|scarecrow|bramble/], [/^bramble$/, /ruin|burnt|broken/], [/carpet_roof/, /door_wall/], [/^host_post$/, /host_palisade|host_wall/], [/^awning$/, /f_dice|bench|table|crates|barrels|rack/], [/^long_pier$/, /^long_pier$/], [/crane/, /quay|dock|jetty/], [/^triple_tree$/, /rubble/], [/^f_nest$/, /^sow_nest$/], [/^stopped_whirl$/, /pit/], [/^peat_bank$/, /^peat_bank$/], [/f_spill/, /cart|wagon|crates|barrels/], [/mage_base/, /mage/],
];
export const belongTogether = (a: string, b: string): boolean => TOGETHER.some(([p, q]) => (p.test(a) && q.test(b)) || (p.test(b) && q.test(a)));
/** Leaves give way, and what one walks through does too. */
const SOFT = /^(bush|fernclump|berrybush|hazel|gorse|heatherbush|thornbush|blightbush|mushrooms|gloomshrooms|twigs|papyrus|shells|skull|bones|stones|mossstones|blackstones|crop_row|stook|grain|corn|bean_row|herb_patch|veg_bed|flower_border|garden_bush|reed_stand|driftwood|field|lavender|flower_bed|tall_fern|leaf_drift|char_ring)$/;
export const isSoft = (kind: string): boolean => SOFT.test(kind);
const MOST = 0.25;
/** No two things run into each other by more than a hand's length unless they belong together. */
export function clips(list: readonly Drawn[], fine: (a: Drawn, b: Drawn) => boolean = () => false): Trouble[] {
  const out: Trouble[] = [], CELL = 8, cells = new Map<number, Drawn[]>(), hard = list.filter((d) => !SOFT.test(d.kind) && !INSIDE.test(d.kind)), done = new Set<Drawn>();
  for (const d of hard) {
    const e = extentOf(d), tried = new Set<Drawn>();
    for (let i = Math.floor(e.x0 / CELL); i <= e.x1 / CELL; i++) for (let k = Math.floor(e.z0 / CELL); k <= e.z1 / CELL; k++) {
      const key = i * 4096 + k, here = cells.get(key); if (!here) { cells.set(key, [d]); continue; }
      for (const o of here) {
        if (o === d || tried.has(o) || !done.has(o)) continue; tried.add(o); const q = extentOf(o);
        if (Math.min(e.x1, q.x1) - Math.max(e.x0, q.x0) <= MOST || Math.min(e.y1, q.y1) - Math.max(e.y0, q.y0) <= MOST || Math.min(e.z1, q.z1) - Math.max(e.z0, q.z0) <= MOST || belongTogether(d.kind, o.kind) || fine(d, o)) continue;
        let deep = 0; const A = placedOf(d), B = placedOf(o); for (const a of A) for (const b of B) deep = Math.max(deep, depth(a, b, Math.max(MOST, deep)));
        if (deep > MOST) out.push({ rule: 'clip', what: d.kind, x: d.x, z: d.z, much: deep, say: `runs ${deep.toFixed(1)} m into ${o.kind} at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}` });
      }
      here.push(d);
    }
    done.add(d);
  }
  return out;
}

/** What has boards, slabs or a seat, and nothing growing up through it. */
const FLOOR = /table|tree_ring|market|well$|fountain|step$|dock|boardwalk|bridge|tent|cover|stair|duckboard|statue|shrine|bench|hut|cart|wagon|crates|barrels|boat|campfire|kettle/;
/** Neither fern nor stone nor thistle comes up through a floor, a flight of steps, a table or a cart. (Grass and flowers know it from the land's own tables: client vale/land.ts.) */
export function throughFloors(list: readonly Drawn[]): Trouble[] {
  const out: Trouble[] = [], CELL = 8, cells = new Map<number, Drawn[]>(), floors = list.filter((d) => !INSIDE.test(d.kind) && (d.solid !== undefined || FLOOR.test(d.kind)));
  for (const d of floors) { const e = extentOf(d); for (let i = Math.floor(e.x0 / CELL); i <= e.x1 / CELL; i++) for (let k = Math.floor(e.z0 / CELL); k <= e.z1 / CELL; k++) { const key = i * 4096 + k, l = cells.get(key); if (l) l.push(d); else cells.set(key, [d]); } }
  for (const d of list) {
    if (!SOFT.test(d.kind) || /field|grain|lavender|flower_bed|driftwood/.test(d.kind)) continue;
    const e = extentOf(d); let deep = 0, what: Drawn | null = null;
    for (const f of cells.get(Math.floor(d.x / CELL) * 4096 + Math.floor(d.z / CELL)) ?? []) {
      const q = extentOf(f); if (e.x1 < q.x0 || e.x0 > q.x1 || e.z1 < q.z0 || e.z0 > q.z1 || e.y0 > q.y1 || e.y1 < q.y0) continue;
      const b = f.solid ? [-f.solid[0], f.solid[0], -f.solid[1], f.solid[1]] as const : coverOf(f), c = cos(f.yaw), n = sin(f.yaw), t = trianglesOf(d);
      for (let i = 0; i < t.length; i += 3) { if (t[i + 1]! > q.y1) continue; const x = t[i]! - f.x, z = t[i + 2]! - f.z, u = x * c - z * n, v = x * n + z * c, inside = Math.min(u - b[0], b[1] - u, v - b[2], b[3] - v); if (inside > deep) { deep = inside; what = f; } }
    }
    if (what && deep > MOST) out.push({ rule: 'green', what: d.kind, x: d.x, z: d.z, much: deep, say: `comes up ${deep.toFixed(1)} m inside ${what.kind}` });
  }
  return out;
}
/** Left, right, behind and before of a model where it stands, in metres. */
const coverOf = (d: Drawn): readonly [number, number, number, number] => { const { p } = d.model; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let q = 0; q < p.length; q += 3) { x0 = Math.min(x0, p[q]!); x1 = Math.max(x1, p[q]!); z0 = Math.min(z0, p[q + 2]!); z1 = Math.max(z1, p[q + 2]!); } return [x0 * d.sx, x1 * d.sx, z0 * d.sz, z1 * d.sz]; };
