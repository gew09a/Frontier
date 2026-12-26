import { describe, expect, it } from 'vitest';
import {
  BRIARVALE, PLAYER_SPEED, RIDE, SWIMMING, WALL, collisionForZone, copyMoveState, createCollisionWorld, createMoveState, mulberry32, startDash, stepMovement, valeLand,
  type Collider, type CollisionWorld, type MoveCommand, type MoveState,
} from '../src/index.ts';
import { atan2, cos, sin } from '../src/exact.ts';
import { createHeightfield } from '../src/heightfield.ts';

/** The sum of where six restless people were, 54,000 steps, in the movement of 5d32979b2. */
const FINGERPRINT = 373341.1009324081;
const BOUNDS = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, CLIMB = 1.1;
type Ground = (x: number, z: number) => number;
/** The same land twice: as it was before there were walls, and as it is now. */
const both = (height: Ground, things: readonly Collider[] = []): [before: CollisionWorld, now: CollisionWorld] => [createCollisionWorld(BOUNDS, things, height, CLIMB), createCollisionWorld(BOUNDS, things, height, CLIMB, undefined, { cliff: WALL })];
const go = (mx: number, mz: number, jump = false): MoveCommand => ({ seq: 0, mx, mz, yaw: 0, jump });
const same = (a: MoveState, b: MoveState): boolean => (Object.keys(a) as (keyof MoveState)[]).every((k) => Object.is(a[k], b[k]));
/** Somebody who does everything one can do with a keyboard, always the same for the same number. */
function* restless(n: number, seed: number): Generator<{ cmd: MoveCommand; dash: boolean; speed: number }> {
  const r = mulberry32(seed); let mx = 0, mz = 1, speed = PLAYER_SPEED;
  for (let i = 0; i < n; i++) {
    if (r() < 0.02) { const a = r() * 6.283; mx = r() < 0.08 ? 0 : sin(a); mz = mx === 0 ? 0 : cos(a); }
    if (r() < 0.002) speed = PLAYER_SPEED * (r() < 0.3 ? RIDE.pace : r() < 0.2 ? 0.5 : 1);
    yield { cmd: { seq: i, mx, mz, yaw: atan2(mx, mz), jump: r() < 0.03 }, dash: r() < 0.004, speed };
  }
}
/** Hills up to 0.8, a kerb, a stair, things to jump on, and nothing that is a wall. */
const hills: Ground = (x, z) => sin(x * 0.11) * 3.4 + cos(z * 0.13 + x * 0.02) * 3 + (z > 20 ? 0.3 : 0) + 0.17 * Math.floor(Math.max(0, Math.min(8, x - 30)) / 0.5) * 0.5;
const THINGS: readonly Collider[] = Array.from({ length: 60 }, (_, i): Collider => ({ k: i % 2 ? 'circle' : 'box', x: sin(i * 2.4) * i * 1.3, z: cos(i * 2.4) * i * 1.3, r: 0.9, hx: 0.8, hz: 0.5, yaw: i, h: 0.8 + (i % 3) * 0.4, tag: i % 2 ? 'boulder' : 'crate' } as Collider));

describe('ground one may walk on', () => {
  it('feels as it always has, to the last digit', () => {
    const [before, now] = both(hills, THINGS); let sum = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const a = createMoveState(0, 0, 0, before), b = createMoveState(0, 0, 0, now);
      for (const { cmd, dash, speed } of restless(9000, seed)) {
        if (dash) { startDash(a, cmd.mx, cmd.mz, 12, 0.15, seed % 2 ? 4 : 0); startDash(b, cmd.mx, cmd.mz, 12, 0.15, seed % 2 ? 4 : 0); }
        stepMovement(a, cmd, speed, before); stepMovement(b, cmd, speed, now);
        if (!same(a, b)) expect(b).toStrictEqual(a);
        sum = (sum * 31 + a.x * 7 + a.y * 13 + a.z * 17 + a.vy) % 1000003;
      }
    }
    // Worked out with the movement as it was before there were walls.
    expect(sum).toBe(FINGERPRINT);
  }, 60_000);

  it('on the ground of Briarvale too, wherever nothing near is a wall', () => {
    const now = collisionForZone(BRIARVALE), { cliff: _, ...before } = now; let asked = 0;
    const gentle = (x: number, z: number): boolean => { for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const u = x + i * 1.25, v = z + k * 1.25, e = 0.625; if (Math.hypot(valeLand(u + e, v) - valeLand(u - e, v), valeLand(u, v + e) - valeLand(u, v - e)) > WALL * 0.98 * 2 * e) return false; } return true; };
    const a = createMoveState(0, 0, 0, before);
    for (let seed = 1; seed <= 24; seed++) {
      const r = mulberry32(seed * 77), b = createMoveState(-280 + r() * 560, -280 + r() * 560, 0, now); if (b.mode === SWIMMING) continue;
      for (const { cmd, dash, speed } of restless(3000, seed)) {
        if (dash) startDash(b, cmd.mx, cmd.mz, 12, 0.15);
        const near = gentle(b.x, b.z); copyMoveState(b, a);
        stepMovement(b, cmd, speed, now); if (!near) continue;
        stepMovement(a, cmd, speed, before); asked++;
        if (!same(a, b)) expect(b).toStrictEqual(a);
      }
    }
    expect(asked).toBeGreaterThan(30_000);
  }, 60_000);
});

/** A wall of this rise over run between two levels, 14 m high, that runs along x with bays and spurs in it, laid on triangles like all our land. */
const face = (rise: number, rough: number): Ground => {
  const r = mulberry32(5), lumps = Array.from({ length: 103 * 103 }, () => (r() - 0.5) * 2 * rough);
  const f = createHeightfield(BOUNDS, 2, (x, z) => { const d = z - 10 - 3 * sin(x * 0.12) - 1.5 * sin(x * 0.31), h = Math.max(0, Math.min(14, d * rise)); return h + (h > 0 && h < 14 ? lumps[(Math.round((x + 100) / 2) + 1) * 103 + Math.round((z + 100) / 2) + 1]! : 0); });
  return f.height;
};
/** Everything somebody tries who wants to get up there. */
const TRICKS: Record<string, (i: number, s: MoveState) => MoveCommand> = {
  straight: () => go(0, 1), 'straight, hopping': () => go(0, 1, true), slanting: () => go(0.95, 0.31), 'slanting, hopping': (i) => go(0.95, 0.31, i % 3 === 0), 'nearly along it': () => go(0.995, 0.1),
  zigzag: (i) => go(Math.floor(i / 50) % 2 ? 0.9 : -0.9, 0.43), 'zigzag, hopping': (i) => go(Math.floor(i / 35) % 2 ? 0.8 : -0.8, 0.6, i % 7 === 0),
  'a run, a leap': (i) => (i % 120 < 30 ? go(0.3, -0.95) : go(0.3, 0.95, i % 120 > 55)),
};
describe('a wall', () => {
  for (const [rise, rough] of [[0.95, 0], [1.2, 0.15], [1.6, 0.4], [2.5, 0.5], [6, 0.8]] as const) it(`of ${rise} is climbed by nobody, walking, running, riding, hopping or dashing`, () => {
    const h = face(rise, rough), [, w] = both(h); let high = 0, by = '';
    for (const [name, trick] of Object.entries(TRICKS)) for (const speed of [2.5, PLAYER_SPEED, PLAYER_SPEED * RIDE.pace]) for (const dash of [0, 90]) for (const x of [-60, -31, 3]) {
      const s = createMoveState(x, 0, 0, w);
      for (let i = 0; i < 60 * 14; i++) {
        const c = trick(i, s); if (s.x > 90 || s.x < -90) break;
        if (dash && i % dash === dash - 1) startDash(s, c.mx, c.mz, 14, 0.18, i % 180 === 89 ? 5 : 0);
        stepMovement(s, c, speed, w); if (s.grounded && s.y > high) { high = s.y; by = `${name}, ${speed}, ${dash}, from ${x}`; }
      }
    }
    // As high as one jumps from its foot, with a bump of the ground at the foot to jump from: a jump is 2.1 m, and whoever leaps at its height gets most of a metre more. The wall has 14.
    expect(high, by).toBeLessThan(4.6);
  }, 60_000);

  it('leaves whoever goes along it the whole share of his pace that points along it', () => {
    for (const rise of [0.95, 1.4, 3, 10]) for (const deg of [10, 35, 60, 75]) for (const turned of [0, 0.4, 1.1]) {
      // A straight wall that runs any way over the map.
      const c = cos(turned), n = sin(turned), [, w] = both((x, z) => Math.max(0, Math.min(14, (x * n + z * c) * rise))), a = (deg / 180) * Math.PI, s = createMoveState(-3 * n, -3 * c, 0, w);
      const way = go(cos(a) * c + sin(a) * n, sin(a) * c - cos(a) * n);
      while (s.x * n + s.z * c < -0.6) stepMovement(s, way, PLAYER_SPEED, w);
      for (let i = 0; i < 30; i++) stepMovement(s, way, PLAYER_SPEED, w);
      const x = s.x, z = s.z; for (let i = 0; i < 60; i++) stepMovement(s, way, PLAYER_SPEED, w);
      const gone = Math.hypot(s.x - x, s.z - z) / PLAYER_SPEED, share = cos(a);
      // To a degree and a half: that is how well he knows which way it runs.
      expect(gone / share, `${rise}, ${deg} degrees into it, turned by ${turned}`).toBeGreaterThan(cos(a + 0.026) / share - 0.012); expect(gone / share).toBeLessThan(cos(a - 0.026) / share + 0.012);
    }
  });
  it('lets everybody go along its foot, without sticking and without trembling', () => {
    for (const rise of [1.2, 1.6, 2.5, 4]) {
      const [, w] = both(face(rise, 0.1)), s = createMoveState(-80, 6, 0, w); let still = 0, jolts = 0, steps = 0, lx = 0, lz = 0, jx = 0, jz = 0;
      for (; steps < 60 * 60 && s.x < 80; steps++) {
        const x = s.x, z = s.z; stepMovement(s, go(0.9, 0.435), PLAYER_SPEED, w); const dx = s.x - x, dz = s.z - z, ax = dx - lx, az = dz - lz;
        if (Math.hypot(dx, dz) < 0.01) still++; if (ax * jx + az * jz < -1e-4) jolts++; lx = dx; lz = dz; jx = ax; jz = az;
      }
      expect(s.x, `along ${rise}`).toBeGreaterThan(79); expect(still / steps, `standing at ${rise}`).toBeLessThan(0.1); expect(jolts / steps, `jolting at ${rise}`).toBeLessThan(0.05);
      // Pressing one's nose against it: into the next bay, and there one stands.
      const p = createMoveState(0, 0, 0, w); for (let i = 0; i < 480; i++) stepMovement(p, go(0, 1), PLAYER_SPEED, w);
      const { x, y, z } = p; for (let i = 0; i < 120; i++) stepMovement(p, go(0, 1), PLAYER_SPEED, w);
      expect(Math.hypot(p.x - x, p.y - y, p.z - z), `standing at ${rise}`).toBeLessThan(0.05); expect(p.grounded).toBe(true);
    }
  });

  it('is no place to stand: one slides down it, steers a little, and does not jump', () => {
    const slope: Ground = (_x, z) => Math.max(0, Math.min(40, (z + 20) * 1.3)), [, w] = both(slope);
    const down = createMoveState(0, 0, 0, w); let air = 0; for (let i = 0; i < 60; i++) { stepMovement(down, go(0, 0), PLAYER_SPEED, w); if (!down.grounded) air++; }
    expect(down.z).toBeLessThan(-2); expect(down.z).toBeGreaterThan(-6); expect(air).toBe(0); expect(Math.abs(down.x)).toBeLessThan(1e-9);
    const aside = createMoveState(0, 0, 0, w), up = createMoveState(0, 0, 0, w), hop = createMoveState(0, 0, 0, w), rooted = createMoveState(0, 0, 0, w); let high = 0;
    for (let i = 0; i < 60; i++) { stepMovement(aside, go(1, 0), PLAYER_SPEED, w); stepMovement(up, go(0, 1), PLAYER_SPEED, w); stepMovement(hop, go(0, 1, i % 9 === 0), PLAYER_SPEED, w); stepMovement(rooted, go(0, 1), 0, w); high = Math.max(high, hop.y); }
    expect(aside.x).toBeGreaterThan(1.5); expect(up.z).toBeCloseTo(down.z, 6); expect(high).toBeLessThanOrEqual(slope(0, 0)); expect(rooted.z).toBeCloseTo(down.z, 6);
    for (let i = 0; i < 60 * 12; i++) stepMovement(down, go(0, 0), PLAYER_SPEED, w);
    // At the bottom it is over.
    expect(down.y).toBeLessThan(0.7); expect(Math.hypot(down.vx, down.vz)).toBe(0);
  });

  it('has a rim one can walk up to and away from, and stand on', () => {
    // Up a gentle slope to an edge of eight metres.
    const [, w] = both((_x, z) => (z < 10 ? 8 + z * 0.3 : Math.max(0, 11 - (z - 10) * 5))), s = createMoveState(0, 0, 0, w);
    while (s.z < 9.85) { const z = s.z; stepMovement(s, go(0, 0.5), PLAYER_SPEED, w); expect(s.z).toBeGreaterThan(z); }
    for (let i = 0; i < 30; i++) stepMovement(s, go(0, 0), PLAYER_SPEED, w); const z = s.z; for (let i = 0; i < 60; i++) stepMovement(s, go(0, 0), PLAYER_SPEED, w); expect(s.z).toBe(z);
    for (let i = 0; i < 60; i++) stepMovement(s, go(0.2, -0.9), PLAYER_SPEED, w); expect(s.z).toBeLessThan(5);
  });

  it('counts for the land and not for what has been laid over it', () => {
    // A stair of boards as steep as a ladder, up a face nobody climbs.
    const land: Ground = (_x, z) => Math.max(0, Math.min(8, (z - 10) * 2)), boards: Ground = (x, z) => (Math.abs(x) < 1.5 && z > 2 && z < 14.5 ? Math.min(8, (z - 2) * 0.95) : -Infinity);
    const w = createCollisionWorld(BOUNDS, [], (x, z) => Math.max(land(x, z), boards(x, z)), CLIMB, undefined, { cliff: WALL, under: { height: land, water: () => null } }), s = createMoveState(0, 0, 0, w);
    for (let i = 0; i < 60 * 4; i++) stepMovement(s, go(0, 1), PLAYER_SPEED, w); expect(s.y).toBe(8);
  });
});
