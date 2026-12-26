import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BIOME_GROWTH, GROWTH, GROWTH_KINDS, STUB_LAND, growCell, type BiomeId, type GrowthKind, type GrowthLand } from '@frontier/shared';
import { propGeometry } from '../src/render/env/kit/prop.ts';
import { FRONTIER_KINDS, KIT } from '../src/render/env/kit/structures.ts';
import { BIOME_COVER, BIOME_DRESS, DRESS_KIT, DRESS_WET, GROWTH_KIT, HOME_FAR, WARM_KIT, coverProp, dressCell, type DressKind, type Level } from '../src/render/env/kit/biomes/index.ts';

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
/** Every look of every kind, and a list of what is wrong with them: one run tells it all. */
function faults(check: (k: GrowthKind, v: number, name: string) => (string | false)[]): string[] { return GROWTH_KINDS.flatMap((k) => Array.from({ length: GROWTH_KIT[k].variants }, (_, v) => check(k, v, `${k}:${v}`).filter((x): x is string => x !== false).map((x) => `${k}:${v} ${x}`)).flat()); }
/** The whole list in one string: a list of its own gets cut short in the report. */
const told = (list: string[]): string[] => (list.length ? [`${list.length}:\n${list.join('\n')}`] : []);
const height = (g: THREE.BufferGeometry): number => { let y = 0; corners(g, (_x, q) => { y = Math.max(y, q); }); return y; };

describe('what grows on the continent', () => {
  it('builds at every level, each far cheaper than the one before', () => {
    expect(told(faults((k, v) => {
      // From afar, too, a trunk goes a metre and a half into the hill: that is one more ring of it.
      const [near, far, out] = LEVELS.map((l) => tris(of(k, v, l))) as [number, number, number], all = `${near}/${far}/${out}`;
      return [LEVELS.some((l) => !of(k, v, l).getAttribute('position').array.every(Number.isFinite)) && 'has a corner that is nowhere', near > (GIANTS.has(k) ? 5400 : 3300) && `near ${all}`, (far > (GIANTS.has(k) ? 760 : 570) || far > near * 0.62) && `far ${all}`, (out > 110 || out < 6 || out > far) && `horizon ${all}`];
    }))).toEqual([]);
  });
  it('has at least three of everything', () => { for (const e of [...Object.values(GROWTH_KIT), ...Object.values(DRESS_KIT)]) expect(e.variants).toBeGreaterThanOrEqual(3); });

  it('is about as thick as what one bumps into', () => {
    // Their feet stand apart on purpose; what blocks is the middle.
    const SPLAYED: ReadonlySet<GrowthKind> = new Set(['redwood', 'mangrove', 'figruin', 'dragonskull', 'log']);
    expect(told(faults((k, v) => { const g = girth(of(k, v, 0)), r = GROWTH[k].r; return [(g > r * 1.35 + (SPLAYED.has(k) ? 1.4 : 0.45) || g < r * 0.55 - 0.1) && `reaches ${g.toFixed(2)}, collider ${r}`]; }))).toEqual([]);
  });
  it('is about as tall as the shared table says, and as tall from afar as from near', () => {
    expect(told(faults((k, v) => { const [a, b, c] = LEVELS.map((l) => height(of(k, v, l))) as [number, number, number], h = GROWTH[k].h, most = Math.max(...[0, 1, 2].map((q) => height(of(k, q, 0)))), slack = Math.max(1.2, a * 0.2);
      return [(a < h * 0.28 || a > h * 1.4 + 1) && `${a.toFixed(1)} m, table ${h}`, v === 0 && most < h * 0.75 && `at most ${most.toFixed(1)} m, table ${h}`, (Math.abs(b - a) > slack || Math.abs(c - a) > slack) && `by level ${a.toFixed(1)}, ${b.toFixed(1)}, ${c.toFixed(1)} m`]; }))).toEqual([]);
  });

  it('keeps the boughs of old trees above the camera, and leaves off everybody\'s face', () => {
    // The camera flies five metres high. These stand in woods, where one fights among them.
    const OLD: ReadonlySet<GrowthKind> = new Set(['redwood', 'mossoak', 'chestnut', 'spruce', 'larch', 'snowfir', 'bogcypress', 'junglegiant', 'gloamtree', 'stormpine', 'seapine', 'burnttree']);
    const SMALL: ReadonlySet<GrowthKind> = new Set(['fieldelm', 'poplar', 'hawthorn', 'appletree', 'rowan', 'olive', 'umbrella', 'bottletree', 'datepalm', 'shorepalm', 'treefern', 'mangrove', 'blighttree', 'tundrabirch', 'bamboo', 'drythorn', 'juniper']);
    const smallest = (k: GrowthKind): number => Math.min(1, ...Object.values(BIOME_GROWTH).flatMap((b) => b.kinds.filter((q) => q[0] === k).map((q) => q[2] ?? 1)));
    expect(told(faults((k, v) => {
      const s = smallest(k); let bough = Infinity, leaf = Infinity;
      if (OLD.has(k)) corners(of(k, v, 0), (x, y, z, card) => { if (y > 0.9 && (card || Math.hypot(x, z) > GROWTH[k].r * 1.35 + 1.1)) bough = Math.min(bough, y * s); });
      if (SMALL.has(k)) corners(of(k, v, 0), (_x, y, _z, card) => { if (card) leaf = Math.min(leaf, y); });
      return [bough < (k === 'burnttree' || k === 'seapine' ? 3.2 : 4) && `has boughs at ${bough.toFixed(1)} m (scale ${s})`, leaf < 1.75 && `has leaves at ${leaf.toFixed(1)} m`];
    }))).toEqual([]);
  });

  it('lets one walk under a dragon', () => {
    for (let v = 0; v < 2; v++) { let over = 0; corners(of('dragonrib', v, 0), (_x, y, z) => { if (y < 0.4) return; over = Math.max(over, z); if (z > 0.9) expect(y).toBeGreaterThan(4); }); expect(over).toBeGreaterThan(2.5); }
  });
});

describe('what is still hot beside lava', () => {
  it('is the same tree and the same rock as further off, but for the coals on its twigs', () => {
    for (const [hot, cold] of [['hotrock', 'lavarock'], ['hottree', 'burnttree'], ['hotspire', 'lavaspire']] as const) for (let v = 0; v < 3; v++) for (const l of LEVELS) {
      const a = propGeometry(WARM_KIT[hot].build(v, l)), b = of(cold, v, l);
      expect(height(a), `${hot}:${v}`).toBeCloseTo(height(b), 1); expect(Math.abs(tris(a) - tris(b)), `${hot}:${v}:${l}`).toBeLessThan(200);
    }
  });
});

describe('what lies about', () => {
  it('builds, and is small', () => {
    const bad: string[] = [];
    for (const [k, e] of Object.entries(DRESS_KIT) as [DressKind, (typeof DRESS_KIT)[DressKind]][]) for (let v = 0; v < e.variants; v++) {
      const [near, far, out] = LEVELS.map((l) => tris(of(k, v, l))) as [number, number, number], y = height(of(k, v, 0));
      if (near > 900 || far > 280 || out > 100) bad.push(`${k}:${v} ${near}/${far}/${out}`);
      // No higher than a chest, apart from what grows in water and one flower of the desert.
      if (!['papyrus', 'kelp', 'agave'].includes(k) && y > 2.3) bad.push(`${k}:${v} is ${y.toFixed(2)} m high`);
    }
    expect(told(bad)).toEqual([]);
  });
  it('covers every country, with models for all of it', () => {
    for (const b of Object.keys(BIOME_GROWTH) as BiomeId[]) {
      expect(BIOME_COVER[b].length, b).toBeGreaterThan(0); expect(BIOME_DRESS[b].length, b).toBeGreaterThan(1);
      for (const c of BIOME_COVER[b]) { expect(tris(propGeometry(coverProp(c.id, c.bloom?.[0]))), c.id).toBeLessThan(190); expect(c.scale[0]).toBeLessThanOrEqual(c.scale[1]); }
      for (const [k] of BIOME_DRESS[b]) expect(DRESS_KIT[k], k).toBeDefined();
      // The lawn is counted on a tile of its own, a quarter as large.
      expect(BIOME_COVER[b].reduce((a, c) => a + (c.id === 'lawn' ? 0 : c.n), 0), `${b} grows too much at once`).toBeLessThanOrEqual(6500);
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
