import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BIOME_GROWTH, GROWTH, GROWTH_KINDS, STUB_LAND, growCell, type BiomeId, type GrowthKind, type GrowthLand } from '@frontier/shared';
import { propGeometry } from '../src/render/env/kit/prop.ts';
import { FRONTIER_KINDS, KIT } from '../src/render/env/kit/structures.ts';
import { BIOME_COVER, BIOME_DRESS, DRESS_KIT, DRESS_WET, GROWTH_KIT, HOME_FAR, coverProp, dressCell, type DressKind, type Level } from '../src/render/env/kit/biomes/index.ts';

const LEVELS: readonly Level[] = [0, 1, 2], made = new Map<string, THREE.BufferGeometry>();
const of = (k: GrowthKind | DressKind, v: number, l: Level): THREE.BufferGeometry => {
  const key = `${k}:${v}:${l}`; let g = made.get(key);
  if (!g) { g = propGeometry((k in GROWTH ? GROWTH_KIT[k as GrowthKind] : DRESS_KIT[k as DressKind]).build(v, l)); made.set(key, g); }
  return g;
};
const tris = (g: THREE.BufferGeometry): number => g.index!.count / 3;
/** Heights and distances of all corners, and whether they belong to leaves (a card). */
function corners(g: THREE.BufferGeometry, each: (x: number, y: number, z: number, leaf: boolean) => void): void {
  const p = g.getAttribute('position'), t = g.getAttribute('aTexN');
  for (let i = 0; i < p.count; i++) each(p.getX(i), p.getY(i), p.getZ(i), t.getW(i) > 23);
}
/** How far wood and stone reach between knee and head, where one bumps into them. */
function girth(g: THREE.BufferGeometry, from = 0.45, to = 1.7): number {
  const p = g.getAttribute('position'), t = g.getAttribute('aTexN'), idx = g.index!.array;
  let r = 0;
  for (let q = 0; q < idx.length; q += 3) {
    const v = [idx[q]!, idx[q + 1]!, idx[q + 2]!];
    if (t.getW(v[0]!) > 23) continue;
    // Where its edges pass through that band, not where they end.
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) {
      const ya = p.getY(v[a]!), yb = p.getY(v[b]!); if (Math.max(ya, yb) < from || Math.min(ya, yb) > to) continue;
      for (const y of [Math.max(from, Math.min(ya, yb)), Math.min(to, Math.max(ya, yb))]) { const k = Math.abs(yb - ya) < 1e-6 ? 0 : (y - ya) / (yb - ya); r = Math.max(r, Math.hypot(p.getX(v[a]!) + (p.getX(v[b]!) - p.getX(v[a]!)) * k, p.getZ(v[a]!) + (p.getZ(v[b]!) - p.getZ(v[a]!)) * k)); }
    }
  }
  return r;
}

const GIANTS: ReadonlySet<GrowthKind> = new Set(['redwood', 'junglegiant', 'figruin', 'gloamtree', 'mossoak', 'chestnut', 'bogcypress']);
describe('what grows on the continent', () => {
  it('builds at every level, each far cheaper than the one before', () => {
    for (const k of GROWTH_KINDS) for (let v = 0; v < GROWTH_KIT[k].variants; v++) {
      const [near, far, out] = LEVELS.map((l) => tris(of(k, v, l))) as [number, number, number], name = `${k}:${v} ${near}/${far}/${out}`;
      for (const l of LEVELS) { const a = of(k, v, l).getAttribute('position').array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) throw new Error(`${name}: a corner is nowhere at level ${l}`); }
      expect(near, name).toBeLessThanOrEqual(GIANTS.has(k) ? 5400 : 3300);
      expect(far, name).toBeLessThanOrEqual(GIANTS.has(k) ? 760 : 560); expect(far, name).toBeLessThan(near * 0.62);
      expect(out, name).toBeLessThanOrEqual(110); expect(out, name).toBeGreaterThan(5); expect(out, name).toBeLessThanOrEqual(far);
    }
  });
  it('has at least three of everything', () => { for (const e of [...Object.values(GROWTH_KIT), ...Object.values(DRESS_KIT)]) expect(e.variants).toBeGreaterThanOrEqual(3); });

  it('is about as thick as what one bumps into', () => {
    // Their feet stand apart on purpose; what blocks is the middle.
    const SPLAYED: ReadonlySet<GrowthKind> = new Set(['mangrove', 'figruin', 'dragonskull', 'log']);
    for (const k of GROWTH_KINDS) for (let v = 0; v < 3; v++) {
      const g = girth(of(k, v, 0)), r = GROWTH[k].r, name = `${k}:${v} reaches ${g.toFixed(2)}, collider ${r}`;
      expect(g, name).toBeLessThan(r * 1.35 + (SPLAYED.has(k) ? 1.4 : 0.45)); expect(g, name).toBeGreaterThan(r * 0.55 - 0.1);
    }
  });
  it('is about as tall as the shared table says', () => {
    for (const k of GROWTH_KINDS) for (let v = 0; v < 3; v++) { let y = 0; corners(of(k, v, 0), (_x, q) => { y = Math.max(y, q); }); expect(y, `${k}:${v} is ${y.toFixed(1)} m tall`).toBeGreaterThan(GROWTH[k].h * 0.42); expect(y, `${k}:${v} is ${y.toFixed(1)} m tall`).toBeLessThan(GROWTH[k].h * 1.4 + 1); }
  });
  it('keeps the same height and place from afar', () => {
    for (const k of GROWTH_KINDS) for (let v = 0; v < 3; v++) {
      const top = LEVELS.map((l) => { let y = 0; corners(of(k, v, l), (_x, q) => { y = Math.max(y, q); }); return y; });
      for (const l of [1, 2] as const) expect(Math.abs(top[l]! - top[0]!), `${k}:${v} is ${top.map((t) => t.toFixed(1)).join(', ')} m tall by level`).toBeLessThan(Math.max(1.2, top[0]! * 0.2));
    }
  });

  it('keeps the boughs of old trees above the camera, and leaves off everybody\'s face', () => {
    // The camera flies five metres high. These stand in woods, where one fights among them.
    const OLD: readonly GrowthKind[] = ['redwood', 'mossoak', 'chestnut', 'spruce', 'larch', 'snowfir', 'bogcypress', 'junglegiant', 'gloamtree', 'stormpine', 'seapine', 'burnttree'];
    const low = (k: GrowthKind): number => Math.min(1, ...Object.values(BIOME_GROWTH).flatMap((b) => b.kinds.filter((q) => q[0] === k).map((q) => q[2] ?? 1)));
    for (const k of OLD) for (let v = 0; v < 3; v++) {
      const s = low(k); let y = Infinity;
      corners(of(k, v, 0), (x, q, z, leaf) => { if (q > 0.9 && (leaf || Math.hypot(x, z) > GROWTH[k].r * 1.35 + 1.1)) y = Math.min(y, q * s); });
      expect(y, `${k}:${v} at ${s}`).toBeGreaterThan(k === 'burnttree' || k === 'seapine' ? 3.2 : 4);
    }
    const SMALL_ONES: readonly GrowthKind[] = ['fieldelm', 'poplar', 'hawthorn', 'appletree', 'rowan', 'olive', 'umbrella', 'bottletree', 'datepalm', 'shorepalm', 'treefern', 'mangrove', 'blighttree', 'tundrabirch', 'bamboo', 'drythorn', 'juniper'];
    for (const k of SMALL_ONES) for (let v = 0; v < 3; v++) { let y = Infinity; corners(of(k, v, 0), (_x, q, _z, leaf) => { if (leaf) y = Math.min(y, q); }); expect(y, `${k}:${v}`).toBeGreaterThan(1.75); }
  });

  it('lets one walk under a dragon', () => {
    for (let v = 0; v < 2; v++) { let over = 0; corners(of('dragonrib', v, 0), (_x, y, z) => { if (z > 1) over = Math.max(over, z); if (z > 0.9) expect(y).toBeGreaterThan(4); }); expect(over).toBeGreaterThan(2.5); }
  });
});

describe('what lies about', () => {
  it('builds, and is small', () => {
    for (const [k, e] of Object.entries(DRESS_KIT) as [DressKind, (typeof DRESS_KIT)[DressKind]][]) for (let v = 0; v < e.variants; v++) {
      const [near, far, out] = LEVELS.map((l) => tris(of(k, v, l))) as [number, number, number], name = `${k}:${v} ${near}/${far}/${out}`;
      expect(near, name).toBeLessThanOrEqual(900); expect(far, name).toBeLessThanOrEqual(260); expect(out, name).toBeLessThanOrEqual(90);
      let y = 0; corners(of(k, v, 0), (_x, q) => { y = Math.max(y, q); });
      // No higher than a chest, apart from what grows in water and one flower of the desert.
      if (!['papyrus', 'kelp', 'agave'].includes(k)) expect(y, `${name} is ${y.toFixed(2)} m high`).toBeLessThan(2.3);
    }
  });
  it('covers every country, with models for all of it', () => {
    for (const b of Object.keys(BIOME_GROWTH) as BiomeId[]) {
      expect(BIOME_COVER[b].length, b).toBeGreaterThan(0); expect(BIOME_DRESS[b].length, b).toBeGreaterThan(1);
      for (const c of BIOME_COVER[b]) { expect(tris(propGeometry(coverProp(c.id, c.bloom?.[0]))), c.id).toBeLessThan(180); expect(c.scale[0]).toBeLessThanOrEqual(c.scale[1]); }
      for (const [k] of BIOME_DRESS[b]) expect(DRESS_KIT[k], k).toBeDefined();
      expect(BIOME_COVER[b].reduce((a, c) => a + c.n, 0), `${b} grows too much at once`).toBeLessThanOrEqual(6500);
    }
  });
  it('is dealt out the same every time, and never inside a tree', () => {
    const land: GrowthLand = { height: () => 1, road: () => 40, water: () => null, biomes: (_x, _z, o) => { o.a = o.b = o.c = 'oldgrowth'; o.wa = 1; o.wb = o.wc = 0; return o; } };
    const trees = growCell(land, 2, 3), list = dressCell(land, 2, 3, trees);
    expect(list.length).toBeGreaterThan(40); expect(dressCell(land, 2, 3, trees)).toEqual(list);
    for (const d of list) { expect(trees.some((t) => Math.hypot(t.x - d.x, t.z - d.z) < t.r)).toBe(false); expect(DRESS_WET[d.kind]?.[0] ?? 0).toBeLessThanOrEqual(0); }
    expect(dressCell(STUB_LAND, 0, 0, STUB_LAND.scatter(0, 0)).length).toBeGreaterThan(0);
  });
});

describe('the kit as a whole', () => {
  it('offers the new kinds to every batch, and does not burden the old zones with them', () => {
    for (const k of GROWTH_KINDS) { expect(KIT[k]).toBeDefined(); expect(FRONTIER_KINDS).not.toContain(k); }
    for (const k of Object.keys(DRESS_KIT) as DressKind[]) expect(FRONTIER_KINDS).not.toContain(k);
    for (const [k, f] of Object.entries(HOME_FAR)) expect(tris(propGeometry(f(1))), k).toBeLessThanOrEqual(110);
  });
});
