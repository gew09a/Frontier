import { describe, expect, it } from 'vitest';
import { BRIARVALE, GALLERY, MAGE, MAGE_STAIR, OAK_STAIR, RED_STAIR, STAIR, VALE_STRUCTURES, collisionForZone, galleryDistance, onFloor, roomOf, valeLand, type Structure } from '@frontier/shared';
import { Prediction } from '../src/net/Prediction.ts';

/**
 * Every stair and every dock of Briarvale, walked the way the client walks: held key, its own prediction, and a look round
 * only once per picture. At four pictures a second that is seven quarters of a metre at a time.
 */
type P = readonly [number, number];
const world = collisionForZone(BRIARVALE), one = (kind: string, s = 0): Structure => VALE_STRUCTURES.find((q) => q.kind === kind && (!s || q.s === s))!;
/** A point of a structure's own floor plan on the map. */
const of = (s: Structure, u: number, v: number): P => [s.x + u * Math.cos(s.yaw) + v * Math.sin(s.yaw), s.z - u * Math.sin(s.yaw) + v * Math.cos(s.yaw)];
const round = (s: Structure, a: number, r: number): P => of(s, Math.sin(a) * r, Math.cos(a) * r);
const arc = (s: Structure, from: number, to: number, r: number, step = 0.24): P[] => Array.from({ length: Math.ceil((to - from) / step) + 1 }, (_, i) => round(s, Math.min(to, from + i * step), r));
function walk(from: P, way: readonly P[], perPicture: number): Prediction {
  const p = new Prediction(world, from[0], from[1], 0); let left = 60 * 60;
  // Whoever steers looks ahead: the next point counts as reached from a step away.
  const near = 0.5 + perPicture * 0.045;
  for (const [i, [x, z]] of way.entries()) while (left > 0) {
    const dx = x - p.state.x, dz = z - p.state.z, l = Math.hypot(dx, dz); if (l < (i === way.length - 1 ? 0.45 : near)) break;
    // The key is let go when there is less than a picture's walk to go.
    const steps = Math.max(1, Math.min(perPicture, Math.floor(l / (p.speed / 60)))); for (let k = 0; k < steps; k++, left--) p.step(dx / l, dz / l, 0, false);
  }
  return p;
}
const WAYS: Record<string, { from: P; way: P[]; up: (p: Prediction) => void }> = {};
{
  const t = one('stair_tower'), m = (STAIR.core + STAIR.out) / 2; WAYS['the watch stair at Northwatch'] = { from: of(t, -7, m), way: [of(t, m, m), of(t, m, -m), of(t, -m, -m), of(t, -m, 1.7), of(t, 0, 0)], up: (p) => expect(p.state.y - valeLand(t.x, t.z)).toBeCloseTo(STAIR.top, 1) };
  const o = one('oak_stair'); WAYS['the stair round the Old Oak'] = { from: round(o, 0.05, 4.2), way: arc(o, 0.35, 5.6, 4.15), up: (p) => expect(p.state.y - valeLand(o.x, o.z)).toBeGreaterThan(OAK_STAIR.top - 0.6) };
  const q = one('mage_tower'); WAYS['the stair to Quillon\'s room'] = { from: round(q, 0.3, 4.4), way: [...arc(q, MAGE_STAIR.from + 0.05, 5.6, 4.4), round(q, 5.63, 3.6), round(q, 5.63, 1.9)], up: (p) => { expect(p.state.y - valeLand(q.x, q.z)).toBeCloseTo(MAGE.up, 1); expect(onFloor(q, roomOf(q)!, p.state.x, p.state.z)).toBe(true); } };
  const k = one('keep'); WAYS['the gallery in the hall of Thornkeep'] = { from: of(k, 3, 9), way: [of(k, 3, 3), of(k, -1, 2.2), of(k, -6, 1.5), of(k, -8.6, -4.8), of(k, -10.4, -4.8), of(k, -10.4, 2.8), of(k, -6.8, 4)], up: (p) => expect(p.state.y - valeLand(k.x, k.z)).toBeCloseTo(4, 1) };
  const r = one('broken_tower', 1.4); WAYS['the Redsash\'s tower'] = { from: round(r, 0, 7.3), way: [round(r, 0, 4.5), round(r, 0.2, 3.1), round(r, 0.55, 3.5), ...arc(r, 0.8, 4.85, 3.57, 0.27)], up: (p) => expect(p.state.y - valeLand(r.x, r.z)).toBeGreaterThan(RED_STAIR.top * 1.4 - 0.6) };
  const [mouth, ...rest] = GALLERY.way; WAYS['the first gallery of the Candlepit'] = { from: [mouth![0] + 4, mouth![1] + 3], way: [mouth!, ...rest], up: (p) => expect(galleryDistance(p.state.x, p.state.z)).toBeLessThan(-2) };
  for (const d of VALE_STRUCTURES.filter((s) => s.kind === 'dock')) WAYS[`the dock at ${d.x.toFixed(0)}, ${d.z.toFixed(0)}`] = { from: of(d, 0, -7), way: [of(d, 0, -3), of(d, 0, 1), of(d, 0, 6.4)], up: (p) => { const [x, z] = of(d, 0, 6.4); expect(Math.hypot(p.state.x - x, p.state.z - z)).toBeLessThan(0.7); expect(p.state.y - valeLand(p.state.x, p.state.z)).toBeGreaterThan(0.3); } };
}
describe('climbing with the client\'s own prediction', () => {
  for (const [name, { from, way, up }] of Object.entries(WAYS)) for (const pictures of [60, 4]) it(`${name}, at ${pictures} pictures a second`, () => { const p = walk(from, way, 60 / pictures); expect(p.state.grounded).toBe(true); up(p); });
});
