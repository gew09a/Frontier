import { describe, expect, it } from 'vitest';
import {
  BRIARVALE, CONTINENT, DIVING, INPUT_DT, ON_FOOT, PLAYER_SPEED, SWIMMING, SWIM_DEPTH, SWIM_PACE, collisionForZone, copyMoveState, createCollisionWorld, createMoveState, lakeAt, mulberry32, startDash, stepMovement,
  type Collider, type CollisionWorld, type MoveCommand, type MoveState, type WaterAt,
} from '../src/index.ts';

const BOUNDS = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
/** A lake with its surface at 0: a shore that falls gently from z = 0 to `deep` metres. */
const lake = (deep: number, o: { colliders?: Collider[]; flow?: number; steep?: number; kind?: WaterAt['kind'] } = {}): CollisionWorld => {
  const height = (_x: number, z: number): number => (z < 0.1 ? 0.5 : Math.max(-deep, 0.5 - z * (o.steep ?? 0.5)));
  return { ...createCollisionWorld(BOUNDS, o.colliders ?? [], height, 1.1), water: (x, z) => (height(x, z) >= 0 ? null : { kind: o.kind ?? 'lake', level: 0, depth: -height(x, z), flowX: o.flow ?? 0, flowZ: 0 }) };
};
let seq = 0;
const go = (mx: number, mz: number, my = 0, jump = false): MoveCommand => ({ seq: ++seq, mx, mz, yaw: 0, jump, my });
const run = (s: MoveState, c: MoveCommand, seconds: number, w: CollisionWorld): MoveState => { for (let i = 0; i < Math.round(seconds / INPUT_DT); i++) stepMovement(s, c, PLAYER_SPEED, w); return s; };
const TOP = -SWIM_DEPTH;

describe('diving', () => {
  it('goes under when asked to and not by accident, and comes up by itself only near the surface', () => {
    const w = lake(12), s = createMoveState(0, 40, 0, w);
    expect(s).toMatchObject({ mode: SWIMMING, y: TOP });
    // Swimming on with a glance downwards is swimming.
    run(s, go(0.7, 0, -0.4), 2, w); expect(s).toMatchObject({ mode: SWIMMING, y: TOP });
    run(s, go(0, 0, -1), 1.5, w); expect(s.mode).toBe(DIVING); expect(s.y).toBeLessThan(TOP - 4); expect(s.y).toBeGreaterThan(TOP - 1.5 * PLAYER_SPEED * SWIM_PACE);
    // Letting go of everything one stays there.
    run(s, go(0, 0), 1, w); const { y } = s; run(s, go(0, 0), 20, w); expect(s.y).toBe(y); expect(s).toMatchObject({ mode: DIVING, grounded: true, vx: 0, vy: 0, vz: 0 });
    run(s, go(0, 0, 1), 4, w); expect(s).toMatchObject({ mode: SWIMMING, y: TOP, grounded: true, vy: 0 });
    run(s, go(0, 0, -1), 0.15, w); expect(s.mode).toBe(DIVING); run(s, go(0, 0), 3, w); expect(s).toMatchObject({ mode: SWIMMING, y: TOP });
  });
  it('is as fast in every direction as swimming, and knows no way through the bed', () => {
    const w = lake(12), pace = PLAYER_SPEED * SWIM_PACE, s = createMoveState(0, 60, 0, w);
    run(s, go(0, 0, -1), 1.6, w);
    for (const c of [go(1, 0), go(0, 0.6, 0.4), go(-0.5, 0, 0.5), go(1, 1, -1)]) { run(s, c, 0.9, w); const { x, y, z } = s; run(s, c, 0.4, w); expect(Math.hypot(s.x - x, s.y - y, s.z - z) / 0.4).toBeCloseTo(pace * Math.min(1, Math.hypot(c.mx, c.my!, c.mz)), 1); }
    run(s, go(0, 0, -1), 6, w); expect(s.y).toBe(-12);
    run(s, go(0, 0.7, -0.7), 2, w); expect(s.y).toBe(-12); expect(s.mode).toBe(DIVING);
  });
  it('comes ashore along the bed, and stops at a wall of rock instead of climbing it', () => {
    const w = lake(9), s = createMoveState(0, 40, 0, w), modes: number[] = [];
    run(s, go(0, 0, -1), 5, w); expect(s.y).toBe(-9);
    let jolt = 0;
    for (let i = 0; i < 60 * 14; i++) { const { y } = s; stepMovement(s, go(0, -1, -0.1), PLAYER_SPEED, w); jolt = Math.max(jolt, Math.abs(s.y - y)); if (modes.at(-1) !== s.mode) modes.push(s.mode); expect(s.y).toBeGreaterThanOrEqual(w.height(s.x, s.z) - 1e-9); }
    expect(modes).toEqual([DIVING, ON_FOOT]); expect(s.z).toBeLessThan(0); expect(jolt).toBeLessThan(0.12);
    const wall = lake(9, { steep: 6 }), t = createMoveState(0, 20, 0, wall); run(t, go(0, 0, -1), 5, wall); run(t, go(0, -1, -0.1), 8, wall);
    expect(t.y).toBeLessThan(-5); expect(t.z).toBeGreaterThan(0.8);
    // Up along it and out: the bank is low.
    run(t, go(0, 0, 1), 4, wall); run(t, go(0, -1), 3, wall); expect(t.mode).toBe(ON_FOOT); expect(t.z).toBeLessThan(0);
  });
  it('passes over what lies on the bed, and round what stands higher', () => {
    const w = lake(12, { colliders: [{ k: 'circle', x: 0, z: 50, r: 2, h: 3, tag: 'boulder' }] }), low = createMoveState(0, 40, 0, w), high = createMoveState(0, 40, 0, w);
    run(low, go(0, 0, -1), 5, w); run(low, go(0, 1), 4, w); expect(low.z).toBeLessThan(47.7);
    run(high, go(0, 0, -1), 1.5, w); run(high, go(0, 1), 4, w); expect(high.z).toBeGreaterThan(52);
  });
  it('goes on under boards, and comes up only beside them', () => {
    const open = lake(6), boards = (z: number): boolean => z > 30 && z < 34, w: CollisionWorld = { ...open, height: (x, z) => (boards(z) ? 0.75 : open.height(x, z)), water: (x, z) => (boards(z) ? null : open.water!(x, z)), under: { height: (x, z) => open.height(x, z), water: (x, z) => open.water!(x, z) } };
    const s = createMoveState(0, 26, 0, w); run(s, go(0, 0, -1), 0.8, w); run(s, go(0, 1), 1.6, w); expect(boards(s.z)).toBe(true); expect(s.mode).toBe(DIVING);
    run(s, go(0, 0, 1), 3, w); expect(s.mode).toBe(DIVING); expect(s.y).toBeLessThan(TOP - 0.5);
    run(s, go(0, 1, 0.3), 2, w); expect(s).toMatchObject({ mode: SWIMMING, y: TOP });
    // From the surface one gets up onto them.
    let up = -9; for (let i = 0; i < 150; i++) { stepMovement(s, go(0, -1), PLAYER_SPEED, w); up = Math.max(up, s.y); } expect(up).toBe(0.75);
  });
  it('is carried by a current, thrown by a dash, held by nothing when the water ends, and knows no lava', () => {
    const w = lake(12, { flow: 1.5 }), s = createMoveState(0, 60, 0, w); run(s, go(0, 0, -1), 1.5, w); const { x } = s; run(s, go(0, 0), 4, w); expect(s.x - x).toBeGreaterThan(3); expect(s.x - x).toBeLessThan(5);
    const still = lake(12), d = createMoveState(0, 60, 0, still); run(d, go(0, 0, -1), 2, still); const { z, y } = d; startDash(d, 0, 1, 8, 0.4, 4.6); run(d, go(0, 0), 0.6, still); expect(d.z - z).toBeGreaterThan(7.5); expect(d.z - z).toBeLessThan(9.2); expect(d.y).toBeCloseTo(y, 1);
    const hot = lake(12, { kind: 'lava' }), l = createMoveState(0, 60, 0, hot); run(l, go(0, 0, -1), 2, hot); expect(l.mode).toBe(SWIMMING);
    const gone: CollisionWorld = { ...still, water: () => null }; copyMoveState(d, d); stepMovement(d, go(0, 0), PLAYER_SPEED, gone); expect(d).toMatchObject({ mode: ON_FOOT, grounded: false });
  });
  it('holds whoever is held: no way down, up or on without speed', () => {
    const w = lake(12), s = createMoveState(0, 60, 0, w); run(s, go(0, 0, -1), 1, w);
    for (let i = 0; i < 120; i++) stepMovement(s, go(1, 0, -1), 0, w); const { x, y } = s; for (let i = 0; i < 120; i++) stepMovement(s, go(1, 0, -1), 0, w); expect(s.x).toBeCloseTo(x, 3); expect(s.y).toBeCloseTo(y, 3);
  });
});

describe('Stillmere\'s lake', () => {
  it('can be waded into, swum across, dived to its bed and left again, from every side', () => {
    const w = collisionForZone(BRIARVALE); let deepest = 0, swam = 0;
    for (const [x, z] of [[246, 40], [214, 60], [232, 74], [236, 30], [222, 44]] as const) {
      const s = createMoveState(x, z, 0, w); expect(s.mode, `${x}, ${z}`).toBe(SWIMMING);
      run(s, go(0, 0, -1), 6, w); expect(s.mode).toBe(DIVING); expect(s.y).toBeCloseTo(w.height(s.x, s.z), 5); deepest = Math.min(deepest, s.y);
      run(s, go(0, 0, 1), 6, w); expect(s.mode).toBe(SWIMMING);
    }
    expect(deepest).toBeLessThan(-9);
    // To the village and out.
    for (let i = 0, s = createMoveState(214, 60, 0, w); i < 60 * 20; i++) { stepMovement(s, go(-1, 0), PLAYER_SPEED, w); if (s.mode === SWIMMING) swam++; if (i === 60 * 20 - 1) { expect(s.y).toBeGreaterThan(0); expect(s.x).toBeLessThan(190); } }
    expect(swam).toBeGreaterThan(120);
  });
  it('lets nobody out through its bed, whatever he does, and leaves nobody stuck', () => {
    const w = collisionForZone(BRIARVALE), rng = mulberry32(5); let dived = 0, dry = 0;
    for (let n = 0; n < 24; n++) {
      const s = createMoveState(200 + rng() * 60, 10 + rng() * 80, 0, w); let c = go(0, 0);
      for (let i = 0; i < 60 * 25; i++) {
        if (i % 50 === 0) { const a = rng() * 6.28, p = rng() * 2 - 1.2; c = go(Math.sin(a), Math.cos(a), Math.max(-1, p), rng() < 0.1); }
        stepMovement(s, c, PLAYER_SPEED, w);
        if (s.mode === DIVING) { dived++; expect(s.y).toBeGreaterThanOrEqual(w.under!.height(s.x, s.z) - 1e-9); expect(s.y).toBeLessThanOrEqual(TOP + 1e-9); expect(lakeAt(s.x, s.z)).toBeLessThan(1); } else if (s.mode === ON_FOOT) dry++;
        expect(Number.isFinite(s.x + s.y + s.z)).toBe(true);
      }
      const { x, y, z } = s; let moved = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const t = { ...s }; run(t, go(a, b, 0.4), 1, w); moved = Math.max(moved, Math.hypot(t.x - x, t.y - y, t.z - z)); } expect(moved).toBeGreaterThan(1);
    }
    expect(dived).toBeGreaterThan(5000); expect(dry).toBeGreaterThan(500);
  });
  it('has boards one gets back up onto', () => {
    const w = collisionForZone(BRIARVALE); let up = 0;
    for (const [x, z, mx, mz] of [[192, 62.5, 0, 1], [192, 62.5, -1, 0], [189.6, 66, 0, 1], [189.6, 66, 0, -1]] as const) { const s = createMoveState(x, z, 0, w); for (let i = 0; i < 300; i++) { stepMovement(s, go(mx, mz), PLAYER_SPEED, w); if (s.y > 0.3) { up++; break; } } }
    expect(up).toBeGreaterThan(1);
  });
});

describe('the continent\'s waters', () => {
  it('can be dived in, where they are deep enough', () => {
    const w = collisionForZone(CONTINENT); let n = 0;
    for (let x = -4800; x < 4800 && n < 12; x += 190) for (let z = -4800; z < 4800 && n < 12; z += 170) {
      const at = w.water!(x, z); if (!at || at.kind === 'lava' || at.depth < 5) continue; n++; const { level, depth } = at;
      const s = createMoveState(x, z, 0, w); expect(s.mode).toBe(SWIMMING); run(s, go(0, 0, -1), 2, w); expect(s.mode, `${x}, ${z}: ${depth.toFixed(1)} m`).toBe(DIVING); expect(s.y).toBeLessThan(level - SWIM_DEPTH - 2);
    }
    expect(n).toBeGreaterThan(5);
  }, 60_000);
});
