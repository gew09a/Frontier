import { describe, expect, it } from 'vitest';
import { FOOTPRINTS, VALE_BOUNDS, VALE_STRUCTURES, createCollisionWorld, keptSpots, lakeAt, resolveCollisions, structureColliders, valeColliders, valeHeight, valeRoadDistance, valeSmall, valeStanding, valeVillages } from '../src/index.ts';
import { halvesOf, seenFrom, toRim } from '../src/town/index.ts';

/** The houses of Larkwell, Goldmeadow and Stillmere stand where they always stood; what has grown round them (vale/dress.ts) is in nobody's way. */
const small = valeSmall(), grown = createCollisionWorld(VALE_BOUNDS, valeColliders(), valeHeight), alone = createCollisionWorld(VALE_BOUNDS, structureColliders(small), valeHeight);
const solid = small.filter((s) => FOOTPRINTS[s.kind].k !== 'none');

describe('the villages of Briarvale', () => {
  it('have grown: yards, crofts, hurdles', () => {
    expect(valeVillages()).toHaveLength(3); for (const v of valeVillages()) { expect(v.town.plots.length).toBeGreaterThan(5); expect(v.town.small.length).toBeGreaterThan(70); }
    // None of the houses has gone for it, only fences and flower beds that were in the way.
    for (const v of valeVillages()) for (const s of v.gone) expect(['fence', 'garden']).toContain(s.kind);
    expect(VALE_STRUCTURES.filter((s) => s.kind === 'cottage').every((s) => valeStanding().includes(s))).toBe(true);
  });
  it('leave everybody the room he had: where he stands, where he goes, where he wakes up, where something is hidden', () => {
    for (const k of keptSpots()) { const p = resolveCollisions(alone, k.x, k.z, 0.6); expect(Math.hypot(p.x - k.x, p.z - k.z), `${k.x}, ${k.z}`).toBeLessThan(0.01); }
  });
  it('put nothing on a road, in the water or into a house', () => {
    const houses = VALE_STRUCTURES.filter((s) => ['cottage', 'longhouse', 'barn', 'stables', 'storehouse', 'warehouse', 'harbour_house', 'chapel', 'windmill'].includes(s.kind));
    for (const s of solid) {
      expect(valeRoadDistance(s.x, s.z), `${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`).toBeGreaterThan(0.1); expect(lakeAt(s.x, s.z), s.kind).toBeGreaterThan(1);
      for (const h of houses) if (Math.hypot(h.x - s.x, h.z - s.z) < 12) { const [u, v] = seenFrom(h, s), b = halvesOf(h.kind, h.s); expect(Math.abs(u) < b.hx - 0.1 && Math.abs(v) < b.hz - 0.1, `${s.kind} in the ${h.kind} at ${h.x}, ${h.z}`).toBe(false); }
    }
  });
  it('give everybody his own ground', () => {
    for (const v of valeVillages()) for (const p of v.town.plots) for (const q of v.town.plots) if (p !== q) for (const c of p.quad) expect(toRim(q.quad, c), `${p.id} and ${q.id}`).toBeGreaterThan(-0.05);
  });
  it('have a way from every door to the lane', () => {
    for (const v of valeVillages()) for (const [name, d] of v.town.doors) {
      const C = 0.5, seen = new Set<string>(), queue: [number, number][] = [[0, 0]]; let out = false;
      const free = (x: number, z: number): boolean => { const p = resolveCollisions(grown, x, z, 0.4); return Math.hypot(p.x - x, p.z - z) < 0.12; };
      for (let i = 0; i < queue.length && !out; i++) {
        const [a, b] = queue[i]!, x = d.x + a * C, z = d.z + b * C; if (valeRoadDistance(x, z) < 0) { out = true; break; }
        for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const k = `${a + da},${b + db}`; if (seen.has(k) || Math.abs(a + da) > 80 || Math.abs(b + db) > 80) continue; seen.add(k); if (free(d.x + (a + da) * C, d.z + (b + db) * C)) queue.push([a + da, b + db]); }
      }
      expect(out, `${v.town.input.id} ${name} at ${d.x.toFixed(1)}, ${d.z.toFixed(1)}`).toBe(true);
    }
  });
  it('keep trees out of their houses and off their ways', () => {
    for (const v of valeVillages()) for (const t of v.town.trees) {
      expect(valeRoadDistance(t.x, t.z), t.kind).toBeGreaterThan(0.6);
      for (const s of valeStanding()) if (['cottage', 'longhouse', 'townhouse', 'fine_house', 'barn', 'inn', 'chapel', 'store'].includes(s.kind) && Math.hypot(s.x - t.x, s.z - t.z) < 12) { const [u, w] = seenFrom(s, t), b = halvesOf(s.kind, s.s); expect(Math.abs(u) < b.hx + 0.3 && Math.abs(w) < b.hz + 0.3, `${t.kind} in the ${s.kind} at ${s.x}, ${s.z}`).toBe(false); }
    }
  });
});
