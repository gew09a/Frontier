import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FOOTPRINTS, PLACE_FOOTPRINTS, PLACE_KINDS, PLACE_LOOKS, PLACE_SPAN, structureColliders } from '@frontier/shared';
import { propGeometry } from '../src/render/env/kit/prop.ts';
import { PLACE_KIT } from '../src/render/env/kit/places/index.ts';
import { FRONTIER_KINDS } from '../src/render/env/kit/structures.ts';

const told = (list: string[]): string[] => (list.length ? [`${list.length}:\n${list.join('\n')}`] : []);
const each = (check: (k: (typeof PLACE_KINDS)[number], v: number) => (string | false)[]): string[] => PLACE_KINDS.flatMap((k) => Array.from({ length: PLACE_KIT[k].variants }, (_, v) => check(k, v).filter((x): x is string => x !== false).map((x) => `${k}:${v} ${x}`)).flat());
const made = new Map<string, THREE.BufferGeometry>();
const of = (k: (typeof PLACE_KINDS)[number], v: number, d: 0 | 1): THREE.BufferGeometry => { const key = `${k}:${v}:${d}`; let g = made.get(key); if (!g) { g = propGeometry(PLACE_KIT[k].build(v, d)); made.set(key, g); } return g; };
const tris = (g: THREE.BufferGeometry): number => g.index!.count / 3;
/** How far it reaches where one walks into it. Leaves and cloth give way, and are left out. */
function reach(g: THREE.BufferGeometry, from = 0.5, to = 1.7): { x: number; z: number; r: number; clear: number } {
  const p = g.getAttribute('position'), t = g.getAttribute('aTexN'), idx = g.index!.array, out = { x: 0, z: 0, r: 0, clear: Infinity };
  for (let q = 0; q < idx.length; q += 3) {
    const v = [idx[q]!, idx[q + 1]!, idx[q + 2]!]; if (t.getW(v[0]!) > 23) continue;
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) {
      const ya = p.getY(v[a]!), yb = p.getY(v[b]!); if (Math.max(ya, yb) < from || Math.min(ya, yb) > to) continue;
      for (const y of [Math.max(from, Math.min(ya, yb)), Math.min(to, Math.max(ya, yb))]) { const k = Math.abs(yb - ya) < 1e-6 ? 0 : (y - ya) / (yb - ya), x = Math.abs(p.getX(v[a]!) + (p.getX(v[b]!) - p.getX(v[a]!)) * k), z = Math.abs(p.getZ(v[a]!) + (p.getZ(v[b]!) - p.getZ(v[a]!)) * k); out.x = Math.max(out.x, x); out.z = Math.max(out.z, z); out.r = Math.max(out.r, Math.hypot(x, z)); out.clear = Math.min(out.clear, x); }
    }
  }
  return out;
}

describe('the places of the continent', () => {
  it('build near and far, and the far ones cost little', () => {
    // A tree house is a house and a tree.
    expect(told(each((k, v) => { const near = tris(of(k, v, 0)), far = tris(of(k, v, 1)); return [!of(k, v, 0).getAttribute('position').array.every(Number.isFinite) && 'has a corner that is nowhere', near > (k === 'tree_house' ? 8500 : 6500) && `near ${near}`, (far > (k === 'tree_house' ? 1500 : 1300) || far > near) && `far ${near}/${far}`]; }))).toEqual([]);
  });
  it('stand where one bumps into them', () => {
    expect(told(each((k, v) => {
      const f = PLACE_FOOTPRINTS[k], m = reach(of(k, v, 0));
      if (f.k === 'none') return [];
      if (f.k === 'gate') return [m.clear < f.open * 0.8 && `leaves ${m.clear.toFixed(2)} m, not ${f.open}`, m.x > f.hx + 1 && `is ${m.x.toFixed(2)} wide, footprint ${f.hx}`];
      if (f.k === 'circle') return [(m.r > f.r * 1.35 + 0.6 || m.r < f.r * 0.5 - 0.1) && `reaches ${m.r.toFixed(2)}, footprint ${f.r}`];
      return [(m.x > f.hx + 0.95 || m.x < f.hx * 0.6 - 0.2) && `is ${m.x.toFixed(2)} wide, footprint ${f.hx}`, (m.z > f.hz + 1.2 || m.z < f.hz * 0.45 - 0.2) && `is ${m.z.toFixed(2)} deep, footprint ${f.hz}`];
    }))).toEqual([]);
  });
  it('reach as far as whoever lays them is told', () => {
    for (const [k, s] of Object.entries(PLACE_SPAN) as [keyof typeof PLACE_SPAN, (typeof PLACE_SPAN)[keyof typeof PLACE_SPAN]][]) { const g = of(k, 0, 0); g.computeBoundingBox(); const b = g.boundingBox!; expect(b.max.z, k).toBeGreaterThan(s.long / 2 - 0.3); expect(b.max.z, k).toBeLessThan(s.long / 2 + 1.1); expect(b.max.x, k).toBeGreaterThan(s.wide / 2 - 0.1); }
  });
  it('are put together so that one can walk between their parts', () => {
    for (const [name, pieces] of Object.entries(PLACE_LOOKS)) {
      expect(pieces.length, name).toBeGreaterThan(3);
      for (const [k] of pieces) expect(FOOTPRINTS[k], `${name}: ${k}`).toBeDefined();
      const solid = structureColliders(pieces.map(([kind, x, z, yaw = 0, s = 1]) => ({ kind, x, z, yaw, s, seed: 0 })));
      // The middle of a place is free: that is where people stand.
      const blocked = solid.some((c) => Math.hypot(c.x, c.z) < (c.k === 'circle' ? c.r : 0) - 0.2 && !['campfire', 'cistern', 'well'].includes(c.tag ?? ''));
      expect(blocked, `${name} has something in its middle`).toBe(false);
    }
  });
  it('burden neither the old frontier nor each other', () => { for (const k of PLACE_KINDS) expect(FRONTIER_KINDS).not.toContain(k); });
});
