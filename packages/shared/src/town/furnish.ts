import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import { mulberry32, type Rng } from '../rng.ts';
import { LOW } from './kinds.ts';
import { widthAt } from './plots.ts';
import { Grid, alongYaw, clash, cornersOf, far, from, seenFrom, type Pt, type Rect } from './shape.ts';
import type { Boundary, Door, Patch, Path, Placed, Plot, TownInput, TownLand } from './types.ts';
import type { TreeSpot } from './trees.ts';

/**
 * What stands on a plot. In the main street the house takes all of the front; further out it stands back behind a garden with
 * a wall and a gate. Behind the house is a yard, behind the yard the garden: a path, and on both sides of it what these
 * people live on. So nothing of a plot is left over, and nobody has to think of any one of them.
 */

export const halvesOf = (kind: StructureKind, s = 1): { hx: number; hz: number } => { const f = FOOTPRINTS[kind], low = LOW[kind]; if (low) return { hx: low[0] * s, hz: low[1] * s }; return f.k === 'none' ? { hx: 0.8, hz: 0.8 } : f.k === 'circle' ? { hx: f.r * s, hz: f.r * s } : { hx: f.k === 'box' ? f.hx * s : f.hx, hz: f.hz }; };

/** Everything that has been put up so far, and room for the next thing. */
export class Ground {
  readonly structures: Placed[] = []; readonly small: Placed[] = []; readonly trees: TreeSpot[] = []; readonly paths: Path[] = []; readonly patches: Patch[] = [];
  readonly doors = new Map<string, Door>();
  private readonly boxes = new Grid<{ q: readonly Pt[]; flat: boolean }>(10); private readonly kept = new Grid<{ x: number; z: number; r: number }>(10); private readonly counts = new Map<string, number>();
  readonly land: TownLand; /** Metres to the edge of the nearest street, pavement and all. */ readonly edge: (p: Pt) => number;
  constructor(land: TownLand, edge: (p: Pt) => number = () => 9) { this.land = land; this.edge = edge; }
  /** The same point, moved off the street if it is not so far from it. */
  private off(p: Pt, want: number): Pt { let { x, z } = p; for (let i = 0; i < 3; i++) { const e = this.edge({ x, z }); if (e >= want) break; const gx = this.edge({ x: x + 0.3, z }) - this.edge({ x: x - 0.3, z }), gz = this.edge({ x, z: z + 0.3 }) - this.edge({ x, z: z - 0.3 }), l = Math.hypot(gx, gz); if (l < 0.01) break; x += (gx / l) * (want - e); z += (gz / l) * (want - e); } return { x, z }; }
  /** Nobody puts anything here: before a door, round a stone, where the dead wake up. */
  keep(x: number, z: number, r: number): void { this.kept.round({ x, z, r }, { x, z }, r + 1); }
  free(r: Rect, gap = 0.12, flat = false): boolean {
    const q = cornersOf(r, gap); for (const p of [r, ...q, from(r, r.hx, 0), from(r, -r.hx, 0), from(r, 0, r.hz), from(r, 0, -r.hz)]) for (const o of this.boxes.at(p.x, p.z)) if (!(flat && o.flat) && clash(q, o.q, 0)) return false;
    return flat || !this.shut(r);
  }
  private shut(r: Rect): boolean { for (const p of [r, ...cornersOf(r)]) for (const k of this.kept.at(p.x, p.z)) { const [u, v] = seenFrom(r, k); if (Math.hypot(Math.max(0, Math.abs(u) - r.hx), Math.max(0, Math.abs(v) - r.hz)) < k.r) return true; } return false; }
  /** So much room round a point? */
  room(x: number, z: number, r: number): boolean { return this.free({ x, z, hx: r, hz: r, yaw: 0 }, 0); }
  block(r: Rect, flat = false): void { const q = cornersOf(r), xs = q.map((p) => p.x), zs = q.map((p) => p.z); this.boxes.add({ q, flat }, Math.min(...xs) - 2.5, Math.min(...zs) - 2.5, Math.max(...xs) + 2.5, Math.max(...zs) + 2.5); }
  /** Puts it there, if there is room. `any`: whatever stands there. */
  put(kind: StructureKind, x: number, z: number, yaw: number, o: { s?: number; seed?: number; gap?: number; any?: boolean; large?: boolean; more?: Partial<Placed> } = {}): Placed | null {
    const s = o.s ?? 1, box: Rect = { x, z, yaw, ...halvesOf(kind, s) }, flat = FOOTPRINTS[kind].k === 'none' && kind !== 'alley_arch';
    if (!o.any && !this.free(box, o.gap ?? 0.12, flat)) return null;
    const t: Placed = { kind, x, z, yaw, s, seed: o.seed ?? 0, ...o.more }; (o.large ? this.structures : this.small).push(t);
    if (FOOTPRINTS[kind].k !== 'gate') this.block(box, flat);
    return t;
  }
  tree(x: number, z: number, on: TreeSpot['on'], roll: number, r = 0.7): boolean { if (!this.room(x, z, r)) return false; this.trees.push({ x, z, on, roll }); this.block({ x, z, hx: 0.45, hz: 0.45, yaw: 0 }); return true; }
  door(kind: string, d: Door): string { const n = (this.counts.get(kind) ?? 0) + 1, name = n === 1 ? kind : `${kind}#${n}`; this.counts.set(kind, n); this.doors.set(name, d); return name; }
  /** Wall, hedge or rails from here to there, in pieces of about their usual length. */
  run(kind: Boundary, a0: Pt, b0: Pt, seed: number, gap = 0.02): void {
    const thick = halvesOf(kind).hz + 0.06, a = this.off(a0, thick), b = this.off(b0, thick), l = far(a, b), f = FOOTPRINTS[kind], long = f.k === 'box' ? f.hx * 2 : 4, n = Math.max(1, Math.round(l / long)); if (l < 0.7) return;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (this.free({ x, z, yaw: alongYaw(a, b), hx: l / n / 2 - 0.12, hz: 0.12 }, gap)) this.put(kind, x, z, alongYaw(a, b), { s: l / n / long, seed: seed + i * 7, any: true }); }
  }
}

/** Where the door of each kind of house is, by the look its seed gives it: metres to the right of the middle, seen from outside looking in is the other way round. */
const DOOR: Readonly<Partial<Record<StructureKind, readonly number[]>>> = { cottage: [-1.3, 1.4, -1.3], townhouse: [-0.95, 1.1, -0.95], fine_house: [-0.95, 1.05, -0.95], longhouse: [0, 0], inn: [1.5], store: [2.5], armory: [1.1], watch_house: [1.1], lodge: [-0.9], stables: [-1.25], harbour_house: [-1.6], mage_tower: [-1.77] };
export const doorAt = (kind: StructureKind, seed: number, s = 1): number => { const d = DOOR[kind]; return d ? d[seed % d.length]! * s : 0; };

/** Puts a house on its plot, front parallel to the street, and says where its door is. */
function house(g: Ground, p: Plot, kind: StructureKind, u: number, back: number, o: { s?: number; seed: number; name?: string; more?: Partial<Placed> }): { u: number; hx: number; hz: number; door: Pt; front: number } | null {
  const s = o.s ?? 1, { hx, hz } = halvesOf(kind, s), at = from(p, u, -back - hz), t = g.put(kind, at.x, at.z, p.yaw, { s, seed: o.seed, gap: -0.12, large: true, more: { plot: p.id, ...o.more } }); if (!t) return null;
  const d = doorAt(kind, o.seed, s), door = from(p, u + d, -back + 1.1); g.door(o.name ?? kind, { ...door, yaw: p.yaw }); g.keep(door.x, door.z, 1.15);
  return { u, hx, hz, door: from(p, u + d, -back), front: back };
}

export interface Setting { input: TownInput; /** How much of the front garden wall is there: a hamlet has hedges and gaps. */ stage: number }

export function furnish(g: Ground, p: Plot, { input: o }: Setting): void {
  const r = mulberry32(p.seed), { stage } = o, at = (u: number, v: number): Pt => from(p, u, -v), town = stage >= 5, row = town && (p.address === 'market' || p.address === 'main') && p.d >= 9 && p.w < 13;
  if (p.kind) { trade(g, p, o, r); return; }
  if (row) { terrace(g, p, o, r); return; }
  // Set back: enough for a bed under the window and a bench by the door.
  const long = p.w > 13.4 && r() < 0.7, kind: StructureKind = long ? 'longhouse' : p.w >= 7.6 ? 'cottage' : 'townhouse', { hx, hz } = halvesOf(kind), deep = p.d > 15 ? 2.4 + r() * 1.9 : 1.3 + r() * 0.6, spare = Math.max(0, p.w / 2 - hx - 0.75), side = r() < 0.5 ? -1 : 1, u = side * spare * (0.45 + r() * 0.5);
  const seed = Math.floor(r() * 1e8), h = house(g, p, kind, u, deep, { seed });
  if (!h) { green(g, p, o, r); return; }
  const gate = seenFrom(p, h.door)[0];
  // The way in: from the pavement to the step, and beside it whatever flowers.
  g.paths.push({ points: [at(gate, -0.2), at(gate, deep)], half: 0.6, laid: town || r() < 0.4 });
  g.block({ ...at(gate, deep / 2), yaw: p.yaw, hx: 0.62, hz: deep / 2 }, true);
  front(g, p, o, gate, r);
  for (const w of [-1, 1]) for (let q = h.u + w * (h.hx - 1.1), n = 0; n < 3 && Math.abs(q) < p.w / 2 - 0.9; q += w * -2.5, n++) if (Math.abs(q - gate) > 2 && Math.abs(q - h.u) < h.hx) { const b = at(q, deep - 0.45); g.put('flower_border', b.x, b.z, p.yaw, { seed: Math.floor(r() * 99) }); }
  if (deep > 2.6) for (const w of [-1, 1]) { const b = at(w * (p.w / 2 - 1.5), 1.45); if (Math.abs(w * (p.w / 2 - 1.5) - gate) > 1.6) { if (p.w > 11.5 && w === -side && r() < 0.55) g.tree(b.x, b.z, 'about', r(), 0.8); else g.put('flower_border', b.x, b.z, p.yaw, { seed: Math.floor(r() * 99) }); } }
  if (r() < 0.6) { const b = at(h.u + (gate > h.u ? -1 : 1) * 1.6, deep - 0.42); g.put('bench', b.x, b.z, p.yaw); }
  behind(g, p, o, deep + hz * 2, u, hx, r);
}

/** Wall to wall with the neighbours, one house or two, and over the alley between them an arch. */
function terrace(g: Ground, p: Plot, o: TownInput, r: Rng): void {
  const w = p.w, two = w > 12, rich = o.stage >= 6 || p.address === 'market', at = (u: number, v: number): Pt => from(p, u, -v), n = two ? 2 : 1, wide = Math.max(0.93, Math.min(1.07, (w - 0.9) / n / 5.2)), side = p.seed % 2 ? 1 : -1, back = 0.35 + r() * 0.25;
  for (let i = 0; i < n; i++) {
    const kind: StructureKind = rich && r() < 0.55 ? 'fine_house' : 'townhouse', hx = 2.6 * wide, u = n === 1 ? side * (w / 2 - hx - 0.08) : (i ? 1 : -1) * (w / 2 - hx - 0.08); house(g, p, kind, u, back, { s: wide, seed: Math.floor(r() * 1e8) });
  }
  // What is left of the front is the way to the yard.
  const left = w - n * 5.2 * wide - 0.16, mid = n === 1 ? -side * (w / 2 - left / 2) : 0, a = at(mid, back + 0.7);
  if (left > 1.2 && left < 3.6) g.put('alley_arch', a.x, a.z, p.yaw, { s: Math.max(0.74, left / 2.4), seed: 3 * Math.floor(r() * 1e8) + (left > 1.9 && r() < 0.5 ? 2 : r() < 0.5 ? 0 : 1), any: true });
  else if (left >= 3.6) { g.put('yard_gate', a.x, a.z, p.yaw, { seed: p.seed, any: true }); for (const s of [-1, 1]) g.run(o.style.front, at(mid + s * 1.45, back + 0.7), at(mid + s * (left / 2), back + 0.7), p.seed); }
  if (left > 1.2) g.paths.push({ points: [at(mid, -0.1), at(mid, back + 6)], half: Math.min(0.9, left / 2 - 0.2), laid: true });
  behind(g, p, o, back + 5.2, 0, w / 2, r, left > 1.2 ? mid : undefined);
}

/** Along the pavement, with a gate where the path is. */
function front(g: Ground, p: Plot, o: TownInput, gate: number, r: Rng): void {
  const kind = p.seed % 5 === 0 ? o.style.side : o.style.front, at = (u: number, v = 0.32): Pt => from(p, u, -v), m = at(gate), arch = r() < 0.16;
  g.put(arch ? 'rose_arch' : 'garden_gate', m.x, m.z, p.yaw, { any: true, seed: p.seed });
  const open = arch ? 0.95 : 0.82; g.run(kind, at(-p.w / 2 + 0.1), at(gate - open), p.seed); g.run(kind, at(gate + open), at(p.w / 2 - 0.1), p.seed + 3);
}

/** The fence round what lies behind the house: the side to the left and the back; the one to the right is the neighbour's, if there is one. */
export function fence(g: Ground, p: Plot, o: TownInput, since: number, right: boolean): void {
  const kind = o.style.side, q = p.quad, l = Math.min(1, since / p.d), side = (a: Pt, b: Pt): [Pt, Pt] => [{ x: a.x + (b.x - a.x) * l, z: a.z + (b.z - a.z) * l }, b];
  const inset = 0.1; g.run(kind, ...side(q[0], q[3]), p.seed + 11, -inset); if (right) g.run(kind, ...side(q[1], q[2]), p.seed + 13, -inset); g.run(p.seed % 3 ? kind : 'fence', q[3], q[2], p.seed + 17, -inset);
}

type Bed = (at: (u: number, v: number) => Pt, w: number, l: number) => void;
/** Yard and garden, from the back wall of the house to the end of the plot. */
function behind(g: Ground, p: Plot, o: TownInput, since: number, u0: number, hx: number, r: Rng, way?: number): void {
  const at = (u: number, v: number): Pt => from(p, u, -v), yaw = p.yaw, end = p.d - 0.45, yard = Math.min(end, since + (end - since > 6 ? 3.4 : 2.4)), w = widthAt(p, (since + end) / 2), half = w / 2 - 0.35, seed = (): number => Math.floor(r() * 1e6);
  if (end - since < 1.2) return;
  { const m = at(0, (since + yard) / 2); g.patches.push({ ...m, yaw, hx: widthAt(p, since) / 2 - 0.2, hz: (yard - since) / 2, of: 'yard' }); }
  const put = (k: StructureKind, u: number, v: number, turn = 0, s = 1, gap = 0.1): boolean => { const b = at(u, v); return g.put(k, b.x, b.z, yaw + turn, { s, seed: seed(), gap }) !== null; };
  // By the back wall: water, wood, somewhere to sit.
  const s0 = r() < 0.5 ? -1 : 1; put('rain_barrel', u0 + s0 * (hx - 0.6), since + 0.55); if (r() < 0.8) put('log_pile', u0 - s0 * Math.max(0, hx - 1.7), since + 0.95); if (r() < 0.5) put('chop_block', s0 * (half - 1.2), since + 1.8); if (r() < 0.55) put('bench', u0, since + 0.5, Math.PI);
  if (yard >= end - 1) return;
  // A path down the middle, or along one side where there is no room for two.
  const two = w > 7.6, line = two ? (way !== undefined && Math.abs(way) < 1 ? way : (r() - 0.5) * 0.8) : s0 * (half - 0.4); g.paths.push({ points: [at(line, yard - 0.3), at(line, end - 0.6)], half: 0.42, laid: false }); g.block({ ...at(line, (yard + end) / 2), yaw, hx: 0.4, hz: (end - yard) / 2 }, true);
  const strips: [number, number][] = two ? [[-half, line - 0.55], [line + 0.55, half]] : line > 0 ? [[-half, line - 0.55]] : [[line + 0.55, half]];
  const beds: Bed = (q, cw, l) => { for (let v = 0.75; v < l - 0.4; v += 1.75) { const b = q(0, v), f = Math.min(1.25, cw / 3.75); if (r() < 0.2) g.put('bean_row', b.x, b.z, yaw, { s: Math.min(1.1, cw / 3.4), seed: seed(), gap: 0.05 }); else g.put('veg_bed', b.x, b.z, yaw, { s: f, seed: seed(), gap: 0 }); } };
  const uses: Record<string, readonly [length: number, draw: Bed]> = {
    beds: [5.4, beds], few: [3.6, beds],
    orchard: [5.2, (q, cw, l) => { for (const [u, v] of cw > 4.4 ? [[-0.25, 0.28], [0.25, 0.75]] as const : [[0, 0.5]] as const) { const b = q(u * cw, v * l); g.tree(b.x, b.z, 'rows', r(), 0.6); } const b = q(-0.2 * cw, 0.8 * l); if (r() < 0.4) g.put('skep', b.x, b.z, yaw + Math.PI, { seed: seed() }); }],
    hens: [3.8, (q, cw, l) => { const b = q(0.12 * cw, l * 0.55), c = q(-0.32 * cw, l * 0.3); g.put('hen_house', b.x, b.z, yaw + Math.PI, { seed: seed() }); g.put('trough', c.x, c.z, yaw + 1.4, { s: 0.6, seed: seed() }); g.patches.push({ ...q(0, l / 2), yaw, hx: cw / 2 - 0.2, hz: l / 2 - 0.1, of: 'soil' }); }],
    wash: [3, (q, _cw, l) => { const b = q(0, l / 2); g.put('wash_line', b.x, b.z, yaw + 0.06, { seed: seed(), gap: -0.2 }); }],
    shed: [2.9, (q, cw, l) => { const b = q(cw > 4 ? -0.18 * cw : 0, l * 0.45), c = q(0.3 * cw, l * 0.5); g.put('shed', b.x, b.z, yaw + Math.PI, { seed: seed() }); if (cw > 4) g.put(r() < 0.5 ? 'compost' : 'hand_cart', c.x, c.z, yaw + Math.PI / 2, { seed: seed() }); }],
    sty: [3.6, (q, _cw, l) => { const b = q(0, l / 2); g.put('pig_sty', b.x, b.z, yaw + Math.PI, { seed: seed() }); }],
    shade: [4.4, (q, cw, l) => { const b = q(0, l * 0.52), c = q(-0.2 * cw, l * 0.2); g.tree(b.x, b.z, 'about', r(), 1); g.put('bench', c.x, c.z, yaw + 0.2, { gap: 0.05 }); }],
    herbs: [2.8, (q, cw, l) => { for (const u of cw > 4 ? [-0.24, 0.24] : [0]) { const b = q(u * cw, l * 0.35), c = q(u * cw, l * 0.8); g.put('flower_border', b.x, b.z, yaw, { seed: seed() }); g.put('flower_border', c.x, c.z, yaw, { seed: seed() }); } }],
    frames: [2.6, (q, cw, l) => { const b = q(-0.2 * cw, l * 0.5), c = q(0.28 * cw, l * 0.5); g.put('cold_frame', b.x, b.z, yaw + Math.PI, { seed: seed() }); g.put('compost', c.x, c.z, yaw + Math.PI, { seed: seed() }); }],
    doves: [3.2, (q, cw, l) => { const b = q(0, l * 0.5), c = q(-0.26 * cw, l * 0.75); g.put('dovecote', b.x, b.z, yaw, { seed: seed() }); g.put('flower_border', c.x, c.z, yaw, { seed: seed() }); }],
  };
  const town = o.stage >= 5, pool: string[] = town ? ['beds', 'orchard', 'wash', 'shed', 'herbs', 'beds', 'hens', 'few', 'shade', 'frames', 'orchard', 'doves'] : ['beds', 'orchard', 'hens', 'beds', 'sty', 'shed', 'wash', 'few', 'shade', 'orchard'];
  let k = Math.floor(r() * pool.length);
  for (const [a, b] of strips) {
    const cw = b - a; if (cw < 1.7) continue; let v = yard + 0.15;
    // First what keeps a family; then whatever still fits.
    for (let first = true, tries = 0; v < end - 1.6 && tries < 14; tries++) {
      const name = first ? (r() < 0.75 ? 'beds' : 'orchard') : pool[k++ % pool.length]!, [want, draw] = uses[name]!, left = end - v, l = Math.min(left, want); first = false;
      if (left < want * 0.8 || (cw < 2.6 && ['hens', 'shed', 'sty', 'wash'].includes(name))) continue;
      const base = v; draw((u, d) => at((a + b) / 2 + u, base + d), cw, l); v += l + 0.25;
    }
    // Along the back fence, where nobody goes: something that climbs.
    if (end - v > 0.7) { const c = at((a + b) / 2, end - 0.5); g.put(end - v > 1.6 && r() < 0.5 ? 'compost' : 'fruit_wall', c.x, c.z, yaw, { s: Math.min(1, cw / 3.4), seed: seed(), gap: 0 }); }
  }
}

/** Ground without a house: an orchard with a fence round it, beds in rows, or hay. */
export function green(g: Ground, p: Plot, o: TownInput, r: Rng = mulberry32(p.seed)): void {
  const at = (u: number, v: number): Pt => from(p, u, -v), roll = p.seed % 10, seed = (): number => Math.floor(r() * 1e6); front(g, p, o, (r() - 0.5) * p.w * 0.4, r);
  if (roll < 5) { for (let v = 3; v < p.d - 1.5; v += 4.6) { const w = widthAt(p, v) - 2.4, n = Math.max(1, Math.round(w / 4.4)); for (let i = 0; i < n; i++) { const b = at(n > 1 ? -w / 2 + (w * i) / (n - 1) : 0, v + (r() - 0.5) * 0.6); g.tree(b.x, b.z, 'rows', r(), 0.6); } } const b = at(p.w / 2 - 1.6, p.d - 1.3); g.put('skep', b.x, b.z, p.yaw, { seed: seed() }); const c = at(0, 1.6); g.put('apple_ladder', c.x, c.z, p.yaw + r() * 6, { seed: seed() }); } else if (roll < 8) {
    for (let v = 2.2; v < p.d - 1.2; v += 1.9) { const w = widthAt(p, v) - 1.4, n = Math.max(1, Math.round(w / 4.1)); for (let i = 0; i < n; i++) { const b = at(-w / 2 + (w * (i + 0.5)) / n, v); g.put(r() < 0.14 ? 'bean_row' : 'veg_bed', b.x, b.z, p.yaw, { s: Math.min(1.1, w / n / 3.9), seed: seed(), gap: 0 }); } }
  } else { for (const [u, v] of [[-0.24, 0.4], [0.2, 0.68], [0.24, 0.28]] as const) { const b = at(u * p.w, v * p.d); g.put('haystack', b.x, b.z, r() * 6, { s: 0.8 + r() * 0.3, seed: seed() }); } const b = at(-p.w * 0.3, p.d * 0.75); g.tree(b.x, b.z, 'about', r()); }
}

/** A trade needs its house, and beside or behind it a yard with what the trade is done with. */
function trade(g: Ground, p: Plot, o: TownInput, r: Rng): void {
  const kind = p.kind!, { hx, hz } = halvesOf(kind), at = (u: number, v: number): Pt => from(p, u, -v), yaw = p.yaw, seed = (): number => Math.floor(r() * 1e6), side = p.seed % 2 ? 1 : -1, spare = Math.max(0, p.w / 2 - hx - 0.25);
  const home = p.use === 'house', free = kind === 'chapel' ? 0 : home || kind === 'stables' || kind === 'smithy' || kind === 'inn' ? side * spare : 0, deep = kind === 'chapel' ? 3 : kind === 'guildhall' ? 1.2 : home ? 2 : kind === 'stables' ? 1.6 : 0.7, h = house(g, p, kind, free, deep, { seed: seed(), more: home ? {} : { open: true, sign: true } });
  if (!h) { green(g, p, o, r); return; }
  const gate = seenFrom(p, h.door)[0], put = (k: StructureKind, u: number, v: number, turn = 0, s = 1): boolean => { const b = at(u, v); return g.put(k, b.x, b.z, yaw + turn, { s, seed: seed(), gap: 0.08 }) !== null; };
  g.paths.push({ points: [at(gate, -0.2), at(gate, deep)], half: kind === 'guildhall' || kind === 'chapel' ? 1.3 : 0.9, laid: true });
  const gap = p.w / 2 - hx - 0.25 + spare, mu = free - side * (hx + gap / 2), b0 = deep + hz * 2;
  /** The yard beside the house: from its wall to the neighbour, trodden, with a gate to the street if it is wide enough. */
  const yard = (of: Patch['of'] = 'yard'): void => { if (gap < 2) return; const m = at(mu, p.d / 2); g.patches.push({ ...m, yaw, hx: gap / 2 - 0.1, hz: p.d / 2 - 0.3, of }); if (gap > 3.2) { const q = at(mu, 0.5); g.put('yard_gate', q.x, q.z, yaw, { any: true, seed: seed() }); for (const s of [-1, 1]) g.run(o.style.front, at(mu + s * 1.45, 0.5), at(mu + s * (gap / 2), 0.5), p.seed); g.keep(q.x, q.z, 0.9); g.paths.push({ points: [at(mu, -0.1), at(mu, 3)], half: 1.1, laid: true }); } };
  const last = (): void => { const m = at(0, (b0 + p.d) / 2); if (p.d - b0 > 1) g.patches.push({ ...m, yaw, hx: widthAt(p, b0) / 2 - 0.3, hz: (p.d - b0) / 2 - 0.2, of: 'yard' }); };
  switch (kind) {
    case 'smithy': yard('gravel'); last(); put('anvil_block', mu, 2.6); put('grind_stone', mu + side * 0.6, 4.6, 0.5); put('rain_barrel', free - side * (hx + 0.5), 3.4); put('coal_sacks', mu, b0 + 1.3); put('cart', free, b0 + 2.4, 1.4); put('log_pile', -mu * 0.7, b0 + 1); put('tool_rack', free + side * 1.4, b0 + 0.45, Math.PI); break;
    case 'stables': { yard('gravel'); const v1 = p.d - 0.6; g.patches.push({ ...at(0, (b0 + v1) / 2), yaw, hx: p.w / 2 - 0.4, hz: (v1 - b0) / 2, of: 'soil' }); g.run('fence', at(-p.w / 2 + 0.3, b0 + 0.6), at(p.w / 2 - 0.3, b0 + 0.6), p.seed + 5); put('trough', mu, 3.2, Math.PI / 2); put('haystack', mu, 6.2, 0, 0.8); put('horse_line', 0, (b0 + v1) / 2 + 0.6); put('trough', -mu * 0.8, b0 + 2); put('cart', mu, 9.4, 0.2); break; }
    case 'inn': { yard(); last(); put('barrels', free - side * (hx + 0.9), 2.4); put('cart', mu, b0 + 1.2, 0.3); put('barrels', free, b0 + 1); put('crates', free + side * 2.4, b0 + 1); put('log_pile', free - side * 2.6, b0 + 0.95); put('wash_line', 0, p.d - 1.5); break; }
    case 'chapel': churchyard(g, p, o, h, r); return;
    case 'guildhall': last(); for (const s of [-1, 1]) { put('planter_box', s * 2.4, 0.75); const b = at(s * (hx + 0.7), b0 - 1); g.put('rain_barrel', b.x, b.z, yaw); } g.tree(at(0, p.d - 2).x, at(0, p.d - 2).z, 'about', r(), 0.9); break;
    case 'store': case 'storehouse': case 'warehouse': case 'harbour_house': last(); put('crates', -hx + 0.7, b0 + 1.1); put('barrels', hx - 0.8, b0 + 1); put('hand_cart', 0, b0 + 1.4, 0.3); put('sack_heap', 1.6, b0 + 1.2); put('crates', hx - 1.4, p.d - 1.6); break;
    case 'armory': { last(); const v = p.d - 1.4; put('training_dummy', -1.8, v); put('training_dummy', 0, v + 0.2); put('archery_butt', 2.2, v); put('weapon_rack', -hx + 1.2, b0 + 0.6, Math.PI); break; }
    case 'mage_tower': last(); put('stone_bench', -2.6, 0.7); put('planter_box', 2.4, 0.7); g.tree(at(-p.w / 2 + 1.6, p.d - 1.8).x, at(-p.w / 2 + 1.6, p.d - 1.8).z, 'about', r(), 0.7); break;
    case 'watch_house': last(); put('weapon_rack', 0, b0 + 0.7, Math.PI); put('barrels', hx - 0.8, b0 + 0.9); break;
    case 'barn': last(); put('haystack', hx + 1.4, p.d * 0.5); put('hand_cart', -hx - 0.9, p.d * 0.5); break;
    default: if (home) { front(g, p, o, gate, r); behind(g, p, o, b0, free, hx, r); } else last();
  }
}
/** The dead lie round the chapel, with a wall about them and yews, and a path between the rows. */
function churchyard(g: Ground, p: Plot, o: TownInput, h: { hx: number; hz: number; front: number; u: number }, r: Rng): void {
  const at = (u: number, v: number): Pt => from(p, u, -v), yaw = p.yaw; g.patches.push({ ...at(0, p.d / 2), yaw, hx: p.w / 2 - 0.3, hz: p.d / 2 - 0.3, of: 'lawn' }); front(g, p, { ...o, style: { front: 'low_wall', side: 'low_wall' } }, 0, r);
  const q = p.quad; g.run('low_wall', q[0], q[3], p.seed + 21, -0.1); g.run('low_wall', q[1], q[2], p.seed + 22, -0.1); g.run('low_wall', q[3], q[2], p.seed + 23, -0.1);
  for (const s of [-1, 1]) { g.paths.push({ points: [at(0, 1.6), at(s * (h.hx + 1), 2.2), at(s * (h.hx + 1), p.d - 1.6)], half: 0.5, laid: false }); g.block({ ...at(s * (h.hx + 1), p.d / 2), yaw, hx: 0.45, hz: p.d / 2 - 2 }, true); for (let v = 4.4; v < p.d - 1.4; v += 2.5) for (let u = h.hx + 2.4; u < p.w / 2 - 0.6; u += 1.7) { const b = at(s * u + (r() - 0.5) * 0.3, v + (r() - 0.5) * 0.3); if (r() < 0.86) g.put('gravestone', b.x, b.z, yaw + (r() - 0.5) * 0.24, { seed: Math.floor(r() * 1e6), gap: 0.05 }); } }
  for (const [u, v] of [[-p.w / 2 + 1.6, 1.8], [p.w / 2 - 1.6, 1.8], [-p.w / 2 + 1.7, p.d - 1.7]] as const) { const b = at(u, v); g.tree(b.x, b.z, 'about', r(), 0.7); }
  const b = at(h.hx + 1.2, p.d - 1.4), c = at(-h.hx - 1, 3.6); g.put('stone_bench', b.x, b.z, yaw + Math.PI, { any: false }); g.put('grave_light', c.x, c.z, yaw);
}
