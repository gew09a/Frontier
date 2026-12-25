import { describe, expect, it } from 'vitest';
import { createHeightfield } from '../src/heightfield.ts';
import {
  AREAS, AREA_IDS, BRIARVALE, PLAYER_SPEED, QUARRY, TOWN, VALE_CLIMB, areaAt, areaEdge, areaReach, beyond, collisionForZone, createCollisionWorld, createMoveState, lineOfSightBlocked, mulberry32, quarryDistance, startDash, stepMovement, townDistance, valeHeight, valeRoadDistance,
  valeRoadLevel, VALE_ROADS, type CollisionWorld, type MoveCommand, type MoveState,
} from '../src/index.ts';

const BOUNDS = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
const land = (height: (x: number, z: number) => number, climb: number | undefined = 1.1): CollisionWorld => createCollisionWorld(BOUNDS, [], height, climb);
/** Flat, then a face of this rise over run from z = 10 on, seven metres high, and flat again on top. */
const cliff = (rise: number) => (_x: number, z: number): number => Math.max(0, Math.min(7, (z - 10) * rise));
const go = (mx: number, mz: number, jump = false): MoveCommand => ({ seq: 0, mx, mz, yaw: 0, jump });
const run = (s: MoveState, c: MoveCommand, seconds: number, world: CollisionWorld): MoveState => { for (let i = 0; i < seconds * 60; i++) stepMovement(s, c, PLAYER_SPEED, world); return s; };

describe('hills', () => {
  it('a slope is walked up, a cliff is not', () => {
    const slope = land(cliff(0.9)), wall = land(cliff(2));
    expect(run(createMoveState(0, 0, 0, slope), go(0, 1), 6, slope).y).toBeCloseTo(7, 3);
    const s = run(createMoveState(0, 0, 0, wall), go(0, 1), 6, wall);
    expect(s.y).toBeLessThan(0.3); expect(s.z).toBeLessThan(10.2);
  });
  it('whoever runs at a cliff at an angle slides along its foot instead of sticking to it', () => {
    const w = land(cliff(3)), s = run(createMoveState(0, 0, 0, w), go(0.7, 0.7), 5, w);
    expect(s.x).toBeGreaterThan(20); expect(s.y).toBeLessThan(0.3);
  });
  it('nobody gets up a cliff hop by hop, or by blinking at it', () => {
    const w = land(cliff(2)), s = run(createMoveState(0, 0, 0, w), go(0, 1, true), 12, w);
    // One hop reaches as high as a hop does, and no further.
    expect(s.y).toBeLessThan(2.2);
    const b = createMoveState(0, 6, 0, w);
    startDash(b, 0, 1, 12, 0.15);
    run(b, go(0, 0), 1, w);
    expect(b.y).toBeLessThan(0.3);
  });
  it('at the foot of a cliff one stands on level ground, and can jump there', () => {
    const w = land(cliff(20)), s = run(createMoveState(0, 0, 0, w), go(0, 1), 3, w), stood = s.z;
    // As far as one's feet go, with the wall before one's nose.
    expect(s.grounded).toBe(true); expect(s.y).toBeLessThan(0.3);
    let high = 0; for (let i = 0; i < 40; i++) { stepMovement(s, go(0, 0, i === 0), PLAYER_SPEED, w); high = Math.max(high, s.y); }
    expect(high, `standing at ${stood}`).toBeGreaterThan(1.9);
  });
  it('running over the edge means falling, and landing at the bottom', () => {
    const w = land((_x, z) => (z < 10 ? 7 : Math.max(0, 7 - (z - 10) * 4))), s = createMoveState(0, 5, 0, w);
    let fell = 0;
    for (let i = 0; i < 180; i++) { stepMovement(s, go(0, 1), PLAYER_SPEED, w); if (!s.grounded) fell++; expect(s.y).toBeGreaterThanOrEqual(w.height(s.x, s.z) - 1e-6); }
    expect(fell).toBeGreaterThan(5); expect(s.grounded).toBe(true); expect(s.y).toBe(0);
  });
  it('walking down an ordinary slope never leaves the ground', () => {
    const w = land((_x, z) => -z * 0.9), s = createMoveState(0, -50, 0, w);
    for (let i = 0; i < 300; i++) { stepMovement(s, go(0, 1), PLAYER_SPEED * 1.4, w); expect(s.grounded).toBe(true); }
  });
  it('a hill between two people hides them from each other; a dip and a gentle rise do not', () => {
    const ridge = (h: number) => land((_x, z) => h * Math.exp(-(z * z) / 20));
    expect(lineOfSightBlocked(ridge(5), 0, -12, 0, 12)).toBe(true);
    expect(lineOfSightBlocked(ridge(1.2), 0, -12, 0, 12)).toBe(false);
    expect(lineOfSightBlocked(ridge(-6), 0, -12, 0, 12)).toBe(false);
    // Zones without cliffs do not ask.
    expect(lineOfSightBlocked(createCollisionWorld(BOUNDS, [], (_x, z) => 5 * Math.exp(-(z * z) / 20)), 0, -12, 0, 12)).toBe(false);
  });
  it('is the same twice on real ground, jumps, dashes, cliffs and all', () => {
    const w = collisionForZone(BRIARVALE), play = (): MoveState => {
      const r = mulberry32(3), s = createMoveState(0, 0, 0, w);
      let mx = 0, mz = 1;
      for (let i = 0; i < 4000; i++) { if (r() < 0.02) { const a = r() * 6.283; mx = Math.sin(a); mz = Math.cos(a); } if (i % 400 === 200) startDash(s, mx, mz, 12, 0.15); stepMovement(s, go(mx, mz, r() < 0.02), PLAYER_SPEED, w); if (s.grounded && !s.on) expect(s.y).toBeCloseTo(valeHeight(s.x, s.z), 6); }
      return s;
    };
    expect(play()).toStrictEqual(play());
  });
});

describe('outlines', () => {
  it('tell inside from outside, in metres', () => {
    const square = [[-5, -5], [5, -5], [5, 5], [-5, 5]] as const;
    expect(beyond(square, 0, 0)).toBe(-5); expect(beyond(square, 8, 0)).toBe(3); expect(beyond(square, 8, 9)).toBe(5);
    expect(townDistance(TOWN.x, TOWN.z)).toBeLessThan(-40); expect(townDistance(TOWN.x, TOWN.z - 60)).toBeCloseTo(12, 5);
    expect(quarryDistance(QUARRY.x, QUARRY.z)).toBeLessThan(-15);
  });
  it('no place is a circle, and each is about as large as it says', () => {
    for (const id of AREA_IDS) {
      if (id === 'larkwell') continue;
      const d = Array.from({ length: 72 }, (_, i) => areaEdge(id, (i / 72) * Math.PI * 2)), lo = Math.min(...d), hi = Math.max(...d), size = Math.sqrt(d.reduce((a, b) => a + b * b, 0) / 72);
      expect(hi / lo, id).toBeGreaterThan(1.12); expect(size / AREAS[id].r, id).toBeGreaterThan(0.85); expect(size / AREAS[id].r, id).toBeLessThan(1.2);
      expect(areaAt(AREAS[id].x, AREAS[id].z), id).toBe(id); expect(areaReach(id, AREAS[id].x, AREAS[id].z)).toBe(0);
    }
  });
  it('roads lie where they say they do, in height as well', () => {
    for (const r of VALE_ROADS) for (const p of r.points) {
      if (Math.abs(p.x) > 316 || p.y < 3 || quarryDistance(p.x, p.z) < 26) continue;
      expect(valeRoadDistance(p.x, p.z)).toBeLessThan(0); expect(Math.abs(valeRoadLevel(p.x, p.z)! - p.y)).toBeLessThan(1);
      expect(Math.abs(valeHeight(p.x, p.z) - p.y), `${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBeLessThan(2.6); // At the gates of thorns the yard is levelled a little above the road.
    }
    expect(VALE_CLIMB).toBeGreaterThan(0.8);
  });
});

describe('ground that is baked bit by bit', () => {
  const field = () => { let asked = 0; const f = createHeightfield({ minX: -40, maxX: 40, minZ: -60, maxZ: 60 }, 2.5, (x, z) => { asked++; return x * 0.3 + (z % 7) * 0.2; }); return { f, asked: () => asked }; };
  it('is the same as baked at once, and nobody has to wait for all of it', () => {
    const one = field(), two = field(), job = two.f.bake(); let slices = 0, most = 0, was = 0;
    for (; !job.next().done; slices++) { most = Math.max(most, two.asked() - was); was = two.asked(); }
    expect(slices).toBeGreaterThan(4); expect(most).toBeLessThan(two.asked() / 4);
    expect(two.f.grid()).toEqual(one.f.grid()); expect(two.asked()).toBe(one.asked());
  });
  it('is whole for whoever asks for a height in the middle of it', () => {
    const one = field(), two = field(), job = two.f.bake(); job.next();
    expect(two.f.height(31, 57)).toBe(one.f.height(31, 57)); expect(two.asked()).toBe(one.asked());
    expect(job.next().done).toBe(true); expect(two.asked()).toBe(one.asked());
  });
});
