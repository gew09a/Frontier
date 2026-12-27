import { describe, expect, it } from 'vitest';
import { DUNGEON_IDS, FRONTS, ZONES, dungeonDoors, frontOf, siteById, type FrontWall } from '@frontier/shared';
import { FIXTURE_BODIES } from '../src/render/characters/bodies/fixtures.ts';
import { FRONTS_DRAWN, frontDrawn } from '../src/render/env/kit/fronts/index.ts';

/** What stands before a dungeon in the country is written twice: once to be bumped into, once to be looked at. */
const over = (w: FrontWall, x: number, z: number, slack: number): boolean => {
  const dx = x - w.x, dz = z - w.z;
  if ('r' in w) return Math.hypot(dx, dz) <= w.r + slack;
  const s = Math.sin(w.yaw ?? 0), c = Math.cos(w.yaw ?? 0);
  return Math.abs(dx * c - dz * s) <= w.hx + slack && Math.abs(dx * s + dz * c) <= w.hz + slack;
};
/** Corners between the knee and the head of whoever stands before it, of everything large enough to stop him. */
function standing(id: string, from = 0.7, to = 1.9): [number, number][] {
  const out: [number, number][] = [];
  for (const { poly, paint } of frontDrawn(id)) {
    if (poly.uv || (typeof paint.c === 'string' && (typeof paint.glow === 'number' ? paint.glow : 0) > 0.05)) continue;
    // Shape by shape: a rope or a stalk of silk is nothing.
    for (let i = 0; i < poly.p.length; i += 3) if (poly.p[i + 1]! > from && poly.p[i + 1]! < to) out.push([poly.p[i]!, poly.p[i + 2]!]);
  }
  return out;
}

describe('the fronts of dungeons', () => {
  it.each(Object.keys(FRONTS_DRAWN))('%s: walls where one sees them, and none where one does not', (id) => {
    expect(Object.hasOwn(FRONTS, id), 'it has walls of its own').toBe(true);
    const { walls, clear } = frontOf(id), seen = standing(id), any = standing(id, -2, 14);
    for (const w of walls) if (!('r' in w)) expect(any.some(([x, z]) => over(w, x, z, 0.3)), `${id}: something is to be seen at ${w.x}, ${w.z}`).toBe(true);
    const bare = seen.filter(([x, z]) => !walls.some((w) => over(w, x, z, 0.75)));
    expect(bare.length / seen.length, `${id}: ${bare.slice(0, 5).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(', ')}`).toBeLessThan(0.16);
    // One gets in: a lane as wide as a man and a half, up to the sill.
    for (const x of [-0.7, 0, 0.7]) for (let z = 0.4; z < 8; z += 0.4) expect(walls.some((w) => over(w, x, z, 0)), `${id}: the way to the door at ${x}, ${z}`).toBe(false);
    // And everything stands on the ground that is kept clear for it.
    for (const w of walls) expect(Math.hypot(w.x, w.z)).toBeLessThan(clear);
  });
  it('the far version is a good deal simpler, and as high', () => {
    const count = (id: string, d: 0 | 1): { tris: number; high: number } => { const all = frontDrawn(id, d); return { tris: all.reduce((n, q) => n + q.poly.f.length / 3, 0), high: Math.max(...all.flatMap((q) => q.poly.p.filter((_, i) => i % 3 === 1))) }; };
    for (const id of Object.keys(FRONTS_DRAWN)) { const near = count(id, 0), far = count(id, 1); expect(near.tris, id).toBeLessThan(12_000); expect(far.tris, id).toBeLessThan(near.tris * 0.75); expect(far.high / near.high, id).toBeGreaterThan(0.85); }
  });
  it('only what is built has a door, and all of it has one', () => {
    const doors = dungeonDoors();
    for (const id of DUNGEON_IDS) { expect(Object.hasOwn(ZONES, id)).toBe(true); expect(Object.hasOwn(FIXTURE_BODIES, `door_${id}`)).toBe(true); if (siteById(id)) expect(doors.some((d) => d.id === id)).toBe(true); }
    for (const d of doors) expect(DUNGEON_IDS).toContain(d.id);
  });
});
