import { describe, expect, it } from 'vitest';
import {
  INPUT_DT, PLAYER_RADIUS, STEP_UP, PLAYER_SPEED, SANDBOX, collisionForZone, copyMoveState, createCollisionWorld, createMoveState, mulberry32, resolveCollisions, startDash, stepMovement,
  type Collider, type CollisionWorld, type MoveCommand, type MoveState,
} from '../src/index.ts';

const flat = (colliders: Collider[] = [], half = 100): CollisionWorld =>
  createCollisionWorld({ minX: -half, maxX: half, minZ: -half, maxZ: half }, colliders, () => 0);

const cmd = (mx: number, mz: number, over: Partial<MoveCommand> = {}): MoveCommand => ({ seq: 0, mx, mz, yaw: 0, jump: false, ...over });

function run(s: MoveState, c: MoveCommand, steps: number, world: CollisionWorld, speed = PLAYER_SPEED): void {
  for (let i = 0; i < steps; i++) stepMovement(s, c, speed, world);
}

/** A messy but reproducible input recording: direction changes, idling, jumps. */
function recording(seed: number, length: number): MoveCommand[] {
  const rng = mulberry32(seed);
  const out: MoveCommand[] = [];
  let mx = 0, mz = 0, yaw = 0;
  for (let seq = 1; seq <= length; seq++) {
    if (rng() < 0.08) { const a = rng() * Math.PI * 2, on = rng() < 0.85 ? 1 : 0; mx = Math.sin(a) * on; mz = Math.cos(a) * on; yaw = a; }
    out.push({ seq, mx, mz, yaw, jump: rng() < 0.03 });
  }
  return out;
}

describe('stepMovement', () => {
  it('is deterministic: the same commands give bit-identical state', () => {
    const cmds = recording(7, 3000);
    const play = (): MoveState => {
      const world = collisionForZone(SANDBOX);
      const s = createMoveState(0, 13, 0, world);
      cmds.forEach((c, i) => {
        if (i % 500 === 250) startDash(s, 1, -1, 9, 0.42, 4.6);
        stepMovement(s, c, PLAYER_SPEED, world);
      });
      return s;
    };
    expect(play()).toStrictEqual(play());
  });

  it('replaying from any acked state matches the original run (what reconciliation relies on)', () => {
    const world = collisionForZone(SANDBOX);
    const cmds = recording(21, 900);
    const live = createMoveState(0, 13, 0, world);
    const history = cmds.map((c) => { stepMovement(live, c, PLAYER_SPEED, world); return { ...live }; });
    for (const ack of [0, 123, 455, 880]) {
      const s = copyMoveState(history[ack]!, createMoveState(0, 0, 0, world));
      for (const c of cmds.slice(ack + 1)) stepMovement(s, c, PLAYER_SPEED, world);
      expect(s).toStrictEqual(live);
    }
  });

  it('reaches full speed within 100 ms and stops as quickly', () => {
    const world = flat();
    const s = createMoveState(0, 0, 0, world);
    run(s, cmd(0, 1), 6, world);
    expect(s.vz).toBeCloseTo(PLAYER_SPEED, 5);
    run(s, cmd(0, 0), 6, world);
    expect(Math.hypot(s.vx, s.vz)).toBe(0);
  });

  it('never exceeds the given speed, even for over-long input vectors', () => {
    const world = flat();
    const s = createMoveState(0, 0, 0, world);
    run(s, cmd(1, 1), 60, world);
    expect(Math.hypot(s.vx, s.vz)).toBeCloseTo(PLAYER_SPEED, 5);
    expect(Math.hypot(s.x, s.z)).toBeLessThanOrEqual(PLAYER_SPEED * 60 * INPUT_DT + 1e-9);
  });

  it('jumps only from the ground, lands again, and ignores jump while rooted', () => {
    const world = flat();
    const s = createMoveState(0, 0, 0, world);
    stepMovement(s, cmd(0, 0, { jump: true }), PLAYER_SPEED, world);
    expect(s.grounded).toBe(false);
    let peak = 0, air = 0;
    while (!s.grounded && air < 200) { stepMovement(s, cmd(0, 0, { jump: true }), PLAYER_SPEED, world); peak = Math.max(peak, s.y); air++; }
    expect(peak).toBeGreaterThan(0.8);
    expect(air * INPUT_DT).toBeLessThan(1);
    expect(s.y).toBe(0);
    const rooted = createMoveState(0, 0, 0, world);
    stepMovement(rooted, cmd(1, 0, { jump: true }), 0, world);
    expect(rooted).toMatchObject({ x: 0, y: 0, grounded: true });
  });
});

describe('dash', () => {
  it('covers its distance in its duration, ignores steering, and hands control back', () => {
    const world = flat();
    const s = createMoveState(0, 0, 0, world);
    startDash(s, 0, -2, 9, 0.42, 4.6);
    let steps = 0;
    while (s.dashT > 0) { stepMovement(s, cmd(1, 0), PLAYER_SPEED, world); steps++; }
    expect(steps).toBe(Math.round(0.42 / INPUT_DT) + 1);
    expect(s.x).toBe(0);
    // As far as it says, and one more step to let go of the speed.
    expect(-s.z).toBeGreaterThan(9 - 1e-6);
    expect(-s.z).toBeLessThan(9.2);
    run(s, cmd(0, 0), 60, world);
    expect(Math.hypot(s.vx, s.vz)).toBe(0);
    expect(s.grounded).toBe(true);
  });

  it('is never too fast for a thin wall, and arrives instead of skidding on', () => {
    const wall = flat([{ k: 'box', x: 0, z: -7.3, hx: 6, hz: 0.1, yaw: 0, h: 3 }]);
    for (let from = 0; from < 1.5; from += 0.07) {
      const s = createMoveState(0, from, 0, wall);
      startDash(s, 0, -1, 12, 0.15);
      run(s, cmd(0, 0), 60, wall);
      expect(s.z, `from ${from.toFixed(2)}`).toBeGreaterThan(-7.3);
    }
    const s = createMoveState(0, 0, 0, flat());
    startDash(s, 0, -1, 12, 0.15);
    run(s, cmd(0, 0), 60, flat());
    expect(-s.z).toBeGreaterThan(11);
    expect(-s.z).toBeLessThan(13.2);
  });

  it('takes the same number of steps when somebody goes on from a rounded copy of it, as a client does with every snapshot', () => {
    const world = flat(), wire = (v: number) => Math.round(v * 1e5) / 1e5;
    for (const [metres, seconds] of [[12, 0.15], [9, 0.42], [6, 0.3], [14, 0.5], [8, 0.25]] as const) {
      const whole = createMoveState(0, 0, 0, world);
      startDash(whole, 0.6, 0.8, metres, seconds);
      const all: MoveState[] = [];
      for (let i = 0; i < 40; i++) { stepMovement(whole, cmd(0, 1), PLAYER_SPEED, world); all.push({ ...whole }); }
      for (let from = 0; from < 34; from++) {
        const s = { ...all[from]! };
        for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'dashT', 'dashVx', 'dashVz'] as const) s[k] = wire(s[k]);
        for (let i = from + 1; i < 40; i++) stepMovement(s, cmd(0, 1), PLAYER_SPEED, world);
        expect(Math.hypot(s.x - whole.x, s.z - whole.z), `${metres} m from step ${from}`).toBeLessThan(0.001);
      }
    }
  });

  it('cannot pass through a collider', () => {
    const world = flat([{ k: 'box', x: 0, z: -4, hx: 6, hz: 0.4, yaw: 0, h: 3 }]);
    const s = createMoveState(0, 0, 0, world);
    startDash(s, 0, -1, 9, 0.42);
    run(s, cmd(0, 0), 60, world);
    expect(s.z).toBeGreaterThanOrEqual(-3.6 + PLAYER_RADIUS - 1e-6);
  });
});

describe('collision', () => {
  it('slides around a boulder instead of sticking to it', () => {
    const world = flat([{ k: 'circle', x: 0.3, z: 5, r: 1, h: 2 }]);
    const s = createMoveState(0, 0, 0, world);
    let closest = Infinity;
    for (let i = 0; i < 180; i++) {
      stepMovement(s, cmd(0, 1), PLAYER_SPEED, world);
      closest = Math.min(closest, Math.hypot(s.x - 0.3, s.z - 5));
    }
    expect(closest).toBeGreaterThanOrEqual(1 + PLAYER_RADIUS - 1e-6);
    expect(s.z).toBeGreaterThan(8);
  });

  it('pushes out of rotated boxes, from outside and from the centre', () => {
    const box: Collider = { k: 'box', x: 2, z: -1, hx: 1.6, hz: 0.35, yaw: 0.5, h: 1 };
    const world = flat([box]);
    const clear = (x: number, z: number): boolean => {
      const s = Math.sin(box.yaw), c = Math.cos(box.yaw), dx = x - box.x, dz = z - box.z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      return Math.hypot(Math.max(0, Math.abs(lx) - box.hx), Math.max(0, Math.abs(lz) - box.hz)) >= PLAYER_RADIUS - 1e-6;
    };
    const rng = mulberry32(3);
    for (let i = 0; i < 500; i++) {
      const p = resolveCollisions(world, box.x + (rng() - 0.5) * 5, box.z + (rng() - 0.5) * 5, PLAYER_RADIUS);
      expect(clear(p.x, p.z)).toBe(true);
    }
    const centre = resolveCollisions(world, box.x, box.z, PLAYER_RADIUS);
    expect(clear(centre.x, centre.z)).toBe(true);
  });

  it('keeps everyone inside the bounds and out of every sandbox prop', () => {
    const world = collisionForZone(SANDBOX);
    const s = createMoveState(0, 13, 0, world);
    for (const c of recording(99, 6000)) {
      stepMovement(s, c, PLAYER_SPEED, world);
      expect(Math.max(Math.abs(s.x), Math.abs(s.z))).toBeLessThanOrEqual(16 - PLAYER_RADIUS + 1e-9);
      const p = resolveCollisions(world, s.x, s.z, PLAYER_RADIUS, -Infinity, s.y + STEP_UP);
      expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeLessThan(1e-6);
    }
  });
});
