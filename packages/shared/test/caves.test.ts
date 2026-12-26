import { describe, expect, it } from 'vitest';
import {
  PLAYER_RADIUS, PLAYER_SPEED, UNDER_M, apart, createCollisionWorld, createMoveState, createUnderland, digCave, isUnder, joinUnderland, lineOfSightBlocked, mouthBetween, mulberry32, sheetOf, stepMovement, trueDx, trueX,
  type CaveDef, type CollisionWorld, type MoveState,
} from '../src/index.ts';

/** Meadow, and a bank nine metres high with a hole in it. The way in looks north. */
const land = (x: number, z: number): number => 2 + Math.sin(x * 0.2) * 0.3 + Math.sin(z * 0.17) * 0.25 + Math.max(0, Math.min(9, (-1 - z) * 1.6));
const TRIAL: CaveDef = {
  id: 'trial', name: 'A hole in a bank', zone: 'briarvale', sheet: 1,
  plan(high) {
    const y = high(0, 0);
    return {
      mouths: [{ id: 'trial', x: 0, z: 0, yaw: Math.PI, half: 1.7, from: 0, to: 1 }],
      shape: { rough: 1, seed: 5, arms: [[[0, 8, y, 2.6, 5], [0, 0, y, 2.3, 3.4], [0, -8, y - 0.6, 2, 3], [5, -18, y - 2, 2.2, 3.4], [2, -34, y - 3, 9, 8], [-12, -40, y - 2, 2, 3], [-14, -54, y, 3.5, 4]]] },
    };
  },
};
const make = (): CollisionWorld => {
  const world = createCollisionWorld({ minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, [{ k: 'circle', x: 6, z: 6, r: 0.6, h: 5, tag: 'oak' }], land, 1.1);
  return joinUnderland(world, createUnderland([digCave(TRIAL, land)], land));
};
const go = (s: MoveState, world: CollisionWorld, tx: number, tz: number, jump = false): void => {
  const dx = tx - trueX(s.x), dz = tz - s.z, d = Math.hypot(dx, dz) || 1;
  stepMovement(s, { seq: 0, mx: dx / d, mz: dz / d, yaw: 0, jump }, PLAYER_SPEED, world, PLAYER_RADIUS);
};

describe('the way into a cave', () => {
  it('is one step like every other: same height, same speed, only on another sheet', () => {
    const world = make();
    for (const [from, jumps] of [[0, false], [0.8, false], [-0.9, false], [0.3, true]] as const) {
      const s = createMoveState(from, 9, Math.PI, world), way = [[from * 0.8, 0], [0, -8], [5, -18], [2, -30], [5, -18], [0, -8], [0, 0], [from, 9]] as const;
      let next = 0, crossed = 0;
      for (let i = 0; i < 2400 && next < way.length; i++) {
        const [tx, tz] = way[next]!, was = { ...s };
        go(s, world, tx, tz, jumps && i % 40 === 0);
        if (Math.hypot(trueX(s.x) - tx, s.z - tz) < 0.5) next++;
        const moved = Math.hypot(trueX(s.x) - trueX(was.x), s.z - was.z);
        // Never further than one runs in a sixtieth of a second, and up and down no more than the ground asks for.
        expect(moved).toBeLessThan((PLAYER_SPEED / 60) * 1.001 + 1e-9);
        if (!jumps) expect(Math.abs(s.y - was.y), `at ${trueX(s.x).toFixed(2)}, ${s.z.toFixed(2)}`).toBeLessThan(0.16);
        if (sheetOf(s.x) !== sheetOf(was.x)) {
          crossed++;
          expect(Math.abs(s.x - was.x - (sheetOf(s.x) ? UNDER_M : -UNDER_M))).toBeLessThan(0.12);
          expect(Math.abs(s.z)).toBeLessThan(0.12);
        }
      }
      expect(next, `got as far as ${trueX(s.x).toFixed(1)}, ${s.z.toFixed(1)}`).toBe(way.length);
      expect(crossed).toBe(2);
      expect(isUnder(s.x)).toBe(false);
    }
  });

  it('has the same ground on both sheets round the line, to the last digit but one', () => {
    const world = make();
    for (let b = -8; b < 3.5; b += 0.25) for (let a = -1.6; a <= 1.6; a += 0.4) expect(Math.abs(world.height(a, -b) - world.height(a + UNDER_M, -b)), `${b} behind, ${a} beside`).toBeLessThan(1e-9);
  });

  it('lets nobody into the rock, whichever way he runs and jumps, and nobody from the hill into the hole', () => {
    const world = make(), under = createUnderland([digCave(TRIAL, land)], land), rnd = mulberry32(3);
    let below = 0, above = 0;
    for (let n = 0; n < 60; n++) {
      const s = n % 3 === 0 ? createMoveState(-6 + rnd() * 12, -4 - rnd() * 12, 0, world) : n % 3 === 1 ? createMoveState(rnd() * 4 - 2, 5, 0, world) : createMoveState(UNDER_M + 2 + rnd() * 6, -34 + rnd() * 6, 0, world);
      let a = rnd() * 7;
      for (let i = 0; i < 900; i++) {
        if (i % 45 === 0) a = n % 3 === 1 && i < 200 ? Math.PI + rnd() - 0.5 : rnd() * 7;
        stepMovement(s, { seq: 0, mx: Math.sin(a), mz: Math.cos(a), yaw: a, jump: rnd() < 0.03 }, PLAYER_SPEED, world, PLAYER_RADIUS);
        if (isUnder(s.x)) { below++; if (s.z < -0.5) { const at = `${trueX(s.x).toFixed(2)}, ${s.z.toFixed(2)} after ${i}`; expect(under.open(s.x, s.z), at).toBe(true); if (s.grounded) expect(under.roof(s.x, s.z) - s.y, at).toBeGreaterThan(1.45); } } else { above++; if (s.z < -0.05 && s.z > -4 && Math.abs(s.x) < 1.9) throw new Error(`fell into the porch from above at ${s.x.toFixed(2)}, ${s.z.toFixed(2)}`); }
      }
    }
    expect(below).toBeGreaterThan(15_000); expect(above).toBeGreaterThan(10_000);
  });

  it('knows how far two are from each other through a mouth, and that they have nothing to do with each other through the rock', () => {
    const { mouths } = createUnderland([digCave(TRIAL, land)], land);
    expect(trueDx(3, 1 + UNDER_M)).toBeCloseTo(-2, 9); expect(trueDx(1 + UNDER_M, 3)).toBeCloseTo(2, 9); expect(trueDx(4, 9)).toBe(5);
    expect(mouthBetween(mouths, 1, 6, UNDER_M + 1, -9)?.id).toBe('trial');
    expect(mouthBetween(mouths, 1, 6, UNDER_M + 1, -60)).toBeNull();
    expect(mouthBetween(mouths, UNDER_M + 1, 6, UNDER_M + 1, -9)).toBeNull();
  });
});

describe('two people on both sides of the line', () => {
  const world = make();
  it('see each other, and are as far apart, as if there were no line, whichever of them asks', () => {
    const rnd = mulberry32(11), y = (x: number, z: number): number => world.height(x, z);
    let seen = 0, hidden = 0;
    for (let n = 0; n < 4000; n++) {
      // Before the mouth, to 25 m out; and behind it, as far in as one can stand there.
      const ax = (rnd() - 0.5) * 24, az = 0.05 + rnd() * 25;
      let bx = 0, bz = 0; do { bx = -4 + rnd() * 14; bz = -0.05 - rnd() * 25; } while (world.rock!(UNDER_M + bx, bz));
      const now = lineOfSightBlocked(world, ax, az, UNDER_M + bx, bz), back = lineOfSightBlocked(world, UNDER_M + bx, bz, ax, az), without = lineOfSightBlocked(world, UNDER_M + ax, az, UNDER_M + bx, bz);
      expect([now, back], `${ax.toFixed(1)}, ${az.toFixed(1)} and ${bx.toFixed(1)}, ${bz.toFixed(1)}`).toEqual([without, lineOfSightBlocked(world, UNDER_M + bx, bz, UNDER_M + ax, az)]);
      const a = { x: ax, y: y(ax, az), z: az }, b = { x: UNDER_M + bx, y: y(UNDER_M + bx, bz), z: bz }, far = Math.hypot(ax - bx, az - bz);
      expect(apart(a, b)).toBeCloseTo(far, 9); expect(apart(b, a)).toBeCloseTo(far, 9);
      if (now) hidden++; else seen++;
    }
    // Neither always nor never, or this would prove nothing.
    expect(seen).toBeGreaterThan(200); expect(hidden).toBeGreaterThan(200);
  });
  it('see the tree before the mouth from inside', () => {
    expect(world.query(UNDER_M + 6, 6, 1).some((c) => c.tag === 'oak' && Math.abs(c.x - UNDER_M - 6) < 1e-9)).toBe(true);
    // The oak stands at 6, 6: a line from the porch right through it.
    expect(lineOfSightBlocked(world, UNDER_M + 0.4, -0.2, 11.6, 12.4)).toBe(true);
    expect(lineOfSightBlocked(world, UNDER_M + 0.4, -0.2, 0.4, 14)).toBe(false);
  });
  it('have nothing to do with each other through twenty metres of rock', () => {
    const a = { x: 2, y: 11, z: -50 }, b = { x: UNDER_M + 2, y: 0, z: -50 };
    expect(apart(a, b)).toBe(Infinity); expect(lineOfSightBlocked(world, a.x, a.z, b.x, b.z)).toBe(true);
  });
});

describe('two caves in one empty land', () => {
  // The land hands out one and the same empty list for every place where nothing stands: each mouth must still have its own walls.
  it('have each their own walls, on both sheets', () => {
    const second: CaveDef = { ...TRIAL, id: 'other', plan: (high) => { const p = TRIAL.plan(high); return { mouths: p.mouths.map((m) => ({ ...m, id: 'other', x: m.x + 64 })), shape: { ...p.shape, arms: p.shape.arms.map((arm) => arm.map(([x, z, y, w, h]) => [x + 64, z, y, w, h] as const)) } }; } };
    const flat = createCollisionWorld({ minX: -100, maxX: 200, minZ: -100, maxZ: 100 }, [], land, 1.1), world = joinUnderland(flat, createUnderland([digCave(TRIAL, land), digCave(second, land)], land));
    for (const off of [0, UNDER_M]) for (const x of [0, 64, 0, 64]) {
      const cheeks = world.query(off + x + 2, -1, 1).filter((c) => c.tag === 'cave_mouth');
      expect(cheeks.length, `${off + x}`).toBeGreaterThan(0);
      for (const c of cheeks) expect(Math.abs(c.x - off - x), `${off + x}`).toBeLessThan(4);
      // And where neither of them is: nothing.
      expect(world.query(off + 32, 40, 1).length).toBe(0);
    }
  });
});
