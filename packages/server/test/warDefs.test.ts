import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, HOLDS, HOLD_KINDS, KILN, REGIONS, REGION_IDS, contRoadDistance, contSites, contSlope, edgeAt, fedBy, holdDef, holdOn, holdsAt, holdsOf, planOf, regionAt, siteName, takenName, uglyIn, waterAt } from '@frontier/shared';
import { installRealLand } from '../src/world/land.ts';

beforeAll(() => { installRealLand(); });
const gap = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('the holds of the Host', () => {
  it('are many enough, in every country, of every kind', () => {
    expect(HOLDS.length).toBeGreaterThanOrEqual(150); expect(HOLDS.length).toBeLessThanOrEqual(190);
    expect(new Set(HOLDS.map((h) => h.id)).size).toBe(HOLDS.length);
    for (const k of HOLD_KINDS) expect(HOLDS.some((h) => h.kind === k), k).toBe(true);
    for (const r of REGION_IDS) { const l = holdsOf(r); expect(l.length, r).toBeGreaterThanOrEqual(7); expect(l.length, r).toBeLessThanOrEqual(15); const strong = l.filter((h) => h.kind === 'stronghold').length; expect(strong, r).toBeGreaterThanOrEqual(1); expect(strong, r).toBeLessThanOrEqual(2); }
    expect(HOLDS.filter((h) => h.kind === 'kiln').map((h) => h.id)).toEqual([KILN]);
  });
  it('have names of their own, that belong to nobody else and to no other place', () => {
    const names = HOLDS.map((h) => h.name.toLowerCase()); expect(new Set(names).size).toBe(names.length);
    const others = new Set([...BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].map((p) => p.row.name)), ...contSites().filter((s) => s.kind !== 'waystone').map(siteName), ...Object.values(REGIONS).map((r) => r.name)].map((n) => n.toLowerCase()));
    for (const h of HOLDS) { expect(others.has(h.name.toLowerCase()), h.name).toBe(false); expect(takenName(h.name), h.name).toBeNull(); expect(uglyIn(h.name), h.name).toBeNull(); expect(h.trade !== undefined, h.name).toBe(h.kind === 'works'); }
  });
  it('stand in their own country, dry, on ground that carries them, and apart from each other', () => {
    for (const h of HOLDS) {
      expect(regionAt(h.x, h.z), h.id).toBe(h.region);
      const [lo, hi] = REGIONS[h.region].levels; if (h.kind !== 'kiln') { expect(h.level, h.id).toBeGreaterThanOrEqual(lo); expect(h.level, h.id).toBeLessThanOrEqual(hi); }
      expect(waterAt(h.x, h.z)?.depth ?? 0, h.id).toBeLessThan(0.25); expect(contSlope(h.x, h.z, 3), h.id).toBeLessThan(0.75);
      if (h.kind === 'toll') expect(contRoadDistance(h.x, h.z), h.id).toBeLessThan(1);
      for (const o of HOLDS) if (o.id > h.id) expect(gap(h, o), `${h.id} ${o.id}`).toBeGreaterThan(h.r + o.r + 90);
    }
  });
  it('sit on the founding sites and leave towns, stones and doors alone', () => {
    // One lies on a slab of the Riven that nobody reaches on foot.
    expect(contSites().filter((s) => s.kind === 'founding' && !HOLDS.some((h) => h.site === s.id)).map((s) => s.id)).toEqual(['riven_founding_1']);
    for (const h of HOLDS) for (const s of contSites()) if (s.kind === 'town' || s.kind === 'village' || s.kind === 'capital') expect(gap(h, s), `${h.id} ${s.id}`).toBeGreaterThan(h.r + 130);
    for (const b of BOOKS) for (const p of planOf(b.id)!.places.values()) if (p.hub) for (const h of HOLDS) expect(gap(h, p.outline) - edgeAt(p.outline, Math.atan2(h.x - p.outline.x, h.z - p.outline.z)) - h.r, `${h.id} ${p.row.id}`).toBeGreaterThan(h.site ? 20 : 65); // Nobody of theirs notices anybody beyond 40 m.
  });
  it('are supplied from the Kiln, every one, without a circle', () => {
    for (const h of HOLDS) { let at: typeof h | null = h, n = 0; while (at && at.id !== KILN && n++ < 6) at = fedBy(at.id); expect(at?.id, h.id).toBe(KILN); for (const f of h.feeds) expect(fedBy(f)?.id).toBe(h.id); if (h.kind === 'stronghold') expect(fedBy(h.id)?.id).toBe(KILN); }
    for (const h of HOLDS) if (h.kind === 'stronghold') expect(h.feeds.length, h.id).toBeGreaterThan(0);
  });
  it('are found by cell and by spot', () => {
    for (const h of HOLDS) { expect(holdsAt(Math.floor(h.x / 64), Math.floor(h.z / 64))).toContain(h); expect(holdOn(h.x + 3, h.z)?.id).toBe(h.id); expect(holdDef(h.id)).toBe(h); }
    expect(holdOn(0, 0)).toBeNull();
  });
});
