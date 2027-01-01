import { describe, expect, it } from 'vitest';
import { INPUT_DT, PLAYER_RADIUS, PLAYER_SPEED } from '../src/constants.ts';
import { createMoveState, stepMovement } from '../src/movement.ts';
import { BOSS_SPOT, DECK, FIELD, HIDES_M, LANE, PIT, PIT_COVER, PIT_GATES, startOf, type Side } from '../src/proving/grounds.ts';
import { lineOfSightBlocked, resolveCollisions, type CollisionWorld } from '../src/world.ts';
import { collisionForZone, type ZoneDef } from '../src/zones.ts';

const GRID = 1, SIDES: readonly Side[] = [0, 1], AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const opened = (): CollisionWorld => { const w = collisionForZone(PIT); w.swap(PIT_GATES, []); return w; };
const fits = (w: CollisionWorld, x: number, z: number): boolean => { const p = resolveCollisions(w, x, z, PLAYER_RADIUS); return Math.hypot(p.x - x, p.z - z) < 1e-6; };

/** On his own feet, as the server moves them: does he get from here to there? */
function walks(w: CollisionWorld, x: number, z: number, tx: number, tz: number, jump = false): boolean {
  const s = createMoveState(x, z, 0, w), most = Math.ceil((Math.hypot(tx - x, tz - z) / PLAYER_SPEED) * 60) + (jump ? 45 : 14);
  for (let i = 0; i < most; i++) {
    const d = Math.hypot(tx - s.x, tz - s.z);
    if (d < 0.2 && s.grounded) return true;
    const k = Math.min(1, d / (PLAYER_SPEED * INPUT_DT)) / Math.max(d, 1e-6);
    stepMovement(s, { seq: i, mx: (tx - s.x) * k, mz: (tz - s.z) * k, yaw: 0, jump: jump && i === 0 }, PLAYER_SPEED, w);
  }
  return false;
}

/** Every spot with room for somebody, and the steps between them that feet can make. */
function paths(w: CollisionWorld, zone: ZoneDef, grid = GRID) {
  const { bounds: b } = zone, wide = Math.floor((b.maxX - b.minX) / grid) + 1, at = (x: number, z: number): number => Math.round((z - b.minZ) / grid) * wide + Math.round((x - b.minX) / grid);
  const spots = new Map<number, { x: number; z: number }>(), there = new Map<number, [number, number][]>(), back = new Map<number, [number, number][]>();
  for (let z = b.minZ; z <= b.maxZ; z += grid) for (let x = b.minX; x <= b.maxX; x += grid) if (fits(w, x, z)) spots.set(at(x, z), { x, z });
  for (const [k, p] of spots) for (const [ax, az] of AROUND) {
    const x = p.x + ax * grid, z = p.z + az * grid, to = at(x, z);
    if (x < b.minX || x > b.maxX || !spots.has(to) || !walks(w, p.x, p.z, x, z)) continue;
    const d = Math.hypot(ax, az) * grid;
    there.set(k, [...(there.get(k) ?? []), [to, d]]); back.set(to, [...(back.get(to) ?? []), [k, d]]);
  }
  const from = (net: typeof there, x: number, z: number): Map<number, number> => {
    const far = new Map([[at(x, z), 0]]), open = new Set(far.keys());
    while (open.size) { let k = -1, least = Infinity; for (const o of open) if (far.get(o)! < least) { least = far.get(o)!; k = o; } open.delete(k); for (const [to, d] of net.get(k) ?? []) if (least + d < (far.get(to) ?? Infinity)) { far.set(to, least + d); open.add(to); } }
    return far;
  };
  return { spots, at, there: (x: number, z: number) => from(there, x, z), back: (x: number, z: number) => from(back, x, z) };
}
/** Inside the rim, seen from the middle: outside of the walls there is room as well, and nobody has any business there. */
const inside = (w: CollisionWorld, x: number, z: number): boolean => { const n = Math.ceil(Math.hypot(x, z) / 0.3); for (let i = 0; i <= n; i++) if (w.query((x * i) / n || 0, (z * i) / n || 0, 0).some((c) => c.tag === 'proving_wall' && c.k === 'box' && Math.abs(((x * i) / n - c.x) * Math.cos(c.yaw) - ((z * i) / n - c.z) * Math.sin(c.yaw)) < c.hx && Math.abs(((x * i) / n - c.x) * Math.sin(c.yaw) + ((z * i) / n - c.z) * Math.cos(c.yaw)) < c.hz)) return false; return true; };

describe('the pit', () => {
  const w = opened(), net = paths(w, PIT), gates = SIDES.map((s) => { const p = startOf('pit', s, 0); return { x: Math.round(p.x), z: Math.round(p.z) }; });
  const ways = gates.map((g) => net.there(g.x, g.z));

  it('lets everybody walk from his gate to every spot, and back', () => {
    const all = [...net.spots].filter(([, p]) => inside(w, p.x, p.z));
    expect(all.length).toBeGreaterThan(1500);
    for (const [i, g] of gates.entries()) {
      const home = net.back(g.x, g.z);
      expect(all.filter(([k]) => !ways[i]!.has(k)).map(([, p]) => p), 'nobody gets there').toEqual([]);
      expect(all.filter(([k]) => !home.has(k)).map(([, p]) => p), 'nobody gets out').toEqual([]);
    }
  });
  it('lets nobody out', () => {
    for (const way of ways) expect([...way.keys()].map((k) => net.spots.get(k)!).filter((p) => !inside(w, p.x, p.z) && Math.abs(p.x) < 30)).toEqual([]);
  });
  it('is as far for one side as for the other', () => {
    const places = { middle: [0, 2], deck: [0, -14], lane: [-1, 12] } as const;
    for (const [name, [x, z]] of Object.entries(places)) { const [a, b] = ways.map((way) => way.get(net.at(x, z))!) as [number, number]; expect(Math.abs(a - b) / Math.max(a, b), `${name}: ${a.toFixed(1)} and ${b.toFixed(1)} m`).toBeLessThan(0.07); }
  });
  it('shows nobody the others before he has gone out, with the gates open or shut', () => {
    for (const world of [collisionForZone(PIT), w]) for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { const a = startOf('pit', 0, i), b = startOf('pit', 1, k); expect(lineOfSightBlocked(world, a.x, a.z, b.x, b.z), `${i} and ${k}`).toBe(true); }
  });
  it('keeps everybody in his room until the gates open', () => {
    const shut = collisionForZone(PIT);
    for (const side of SIDES) { const a = startOf('pit', side, 0); expect(walks(shut, a.x, a.z, a.x * 0.8, a.z)).toBe(false); expect(walks(w, a.x, a.z, a.x * 0.8, a.z)).toBe(true); }
  });
  it('has six to eight things to step behind, and reach round each of them', () => {
    expect(PIT_COVER.length).toBeGreaterThanOrEqual(6); expect(PIT_COVER.length).toBeLessThanOrEqual(8);
    for (const c of PIT_COVER) {
      expect(c.h).toBeGreaterThan(HIDES_M);
      const narrow = (c.k === 'circle' ? 2 * c.r : 2 * Math.min(c.hx, c.hz)) + 2 * PLAYER_RADIUS, long = c.k === 'circle' ? 2 * c.r : 2 * Math.max(c.hx, c.hz);
      // A blade reaches 3.2 m, from middle to middle.
      expect(narrow).toBeLessThanOrEqual(3.2); expect(long).toBeLessThan(5);
    }
  });
  it('has a deck nobody jumps onto and anybody jumps off, and a lane one jumps out of', () => {
    expect(walks(w, 0, DECK.south + 1.5, 0, DECK.south - 1.5, true)).toBe(false);
    expect(walks(w, 0, DECK.south - 1.5, 0, DECK.south + 1.5)).toBe(true);
    expect(w.height(-1, 12)).toBeCloseTo(-LANE.deep, 2);
    expect(walks(w, -1, 12, -1, 8)).toBe(false);
    expect(walks(w, -1, 11, -1, 7.5, true)).toBe(true);
  });
  it('hides whoever stands on the deck from those right under it and whoever keeps to the side of the lane', () => {
    expect(lineOfSightBlocked(w, 2, -10.5, 2, -19)).toBe(true);
    expect(lineOfSightBlocked(w, 2, 0, 2, -12.6)).toBe(false);
    expect(lineOfSightBlocked(w, -3, -1, -3, 9.9)).toBe(true);
  });
});

describe('the field', () => {
  const w = collisionForZone(FIELD), net = paths(w, FIELD, 2), start = startOf('field', 0, 0);
  it('has room for twenty-five, nobody inside anybody, and the boss out of reach', () => {
    const all = Array.from({ length: 25 }, (_, i) => startOf('field', 0, i));
    for (const [i, a] of all.entries()) { expect(fits(w, a.x, a.z)).toBe(true); expect(Math.hypot(a.x - BOSS_SPOT.x, a.z - BOSS_SPOT.z)).toBeGreaterThan(32); for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.5); }
  });
  it('lets everybody go everywhere, and hides nobody from anything', () => {
    const way = net.there(Math.round(start.x / 2) * 2 + 1, Math.round(start.z / 2) * 2), all = [...net.spots].filter(([, p]) => inside(w, p.x, p.z));
    expect(all.length).toBeGreaterThan(1500);
    expect(all.filter(([k]) => !way.has(k)).map(([, p]) => p)).toEqual([]);
    for (const [, p] of all) expect(lineOfSightBlocked(w, BOSS_SPOT.x, BOSS_SPOT.z, p.x, p.z)).toBe(false);
  });
});
