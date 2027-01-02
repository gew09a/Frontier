import { describe, expect, it } from 'vitest';
import {
  FOOTPRINTS, INPUT_DT, JUMP_EARLY, JUMP_LATE, PLAYER_RADIUS, PLAYER_SPEED, STEP_UP, createCollisionWorld, createMoveState, lineOfSightBlocked, mulberry32, packFeet, startDash, stepMovement, structureColliders, unpackFeet,
  type Collider, type CollisionWorld, type MoveState, type StructureKind,
} from '../src/index.ts';

const BOUNDS = { minX: -60, maxX: 60, minZ: -60, maxZ: 60 };
const flat = (...list: Collider[]): CollisionWorld => createCollisionWorld(BOUNDS, list, () => 0);
/** The thing itself, standing at the origin, its long side across the way. */
const one = (kind: StructureKind, s = 1): Collider[] => structureColliders([{ kind, x: 0, z: 0, yaw: 0, s, seed: 1 }]);
const rock = (tag: string, r: number, h: number): Collider => ({ k: 'circle', x: 0, z: 0, r, h, tag });
interface Go { x?: number; z?: number; jump?: boolean }
function run(s: MoveState, w: CollisionWorld, n: number, go: (i: number) => Go): number {
  let high = -Infinity;
  for (let i = 0; i < n; i++) { const g = go(i); stepMovement(s, { seq: i, mx: g.x ?? 0, mz: g.z ?? 0, yaw: 0, jump: g.jump ?? false }, PLAYER_SPEED, w); high = Math.max(high, s.y); }
  return high;
}
/** Runs at it from the south and jumps so far in front of it, m. Where does that end? */
function over(w: CollisionWorld, before: number): MoveState {
  const s = createMoveState(0, -8, 0, w);
  run(s, w, 200, () => ({ z: s.z < 6 ? 1 : 0, jump: s.grounded && s.z > -before - 0.12 && s.z < -before }));
  return s;
}

describe('a jump', () => {
  it('goes two metres up, and is over in seven tenths of a second', () => {
    const w = flat(), s = createMoveState(0, 0, 0, w);
    let steps = 0;
    const high = run(s, w, 80, (i) => { if (i > 0 && !s.grounded) steps++; return { jump: i === 0 }; });
    expect(high).toBeGreaterThan(1.9); expect(high).toBeLessThan(2.1);
    expect(steps * INPUT_DT).toBeGreaterThan(0.6); expect(steps * INPUT_DT).toBeLessThan(0.8);
    expect(s.grounded).toBe(true);
  });

  it('costs no speed, and can be steered', () => {
    const w = flat(), s = createMoveState(0, -20, 0, w);
    run(s, w, 60, () => ({ z: 1 }));
    const from = s.z;
    run(s, w, 60, (i) => ({ z: 1, jump: i === 5 }));
    expect(s.z - from).toBeCloseTo(PLAYER_SPEED, 1);
    // Straight up, and only then forward; and back again before one is down.
    const t = createMoveState(0, 0, 0, w);
    run(t, w, 12, (i) => ({ jump: i === 0 }));
    run(t, w, 9, () => ({ z: 1 }));
    expect(t.grounded).toBe(false); expect(t.vz).toBeGreaterThan(PLAYER_SPEED * 0.95);
    run(t, w, 14, () => ({ z: -1 }));
    expect(t.grounded).toBe(false); expect(t.vz).toBeLessThan(-PLAYER_SPEED * 0.9);
  });

  it('counts when it is asked for a moment too early, and no longer than that', () => {
    const w = flat(), landsAfter = (() => { const s = createMoveState(0, 0, 0, w); let n = 0; run(s, w, 80, (i) => { if (i > 1 && !s.grounded) n = i; return { jump: i === 0 }; }); return n; })();
    const again = (early: number): boolean => { const s = createMoveState(0, 0, 0, w); let up = false; run(s, w, landsAfter + 12, (i) => { if (i > landsAfter + 1 && !s.grounded) up = true; return { jump: i === 0 || i === landsAfter + 1 - early }; }); return up; };
    expect(again(JUMP_EARLY - 2)).toBe(true);
    expect(again(JUMP_EARLY + 3)).toBe(false);
  });

  it('counts for a moment after one has run off an edge', () => {
    const edge = (late: number): number => { const w = flat({ k: 'box', x: 0, z: 0, hx: 3, hz: 3, yaw: 0, h: 1.4, top: 1.3 }), s = createMoveState(0, 10, 0, w); s.z = 0; s.y = 1.3; s.on = true; let off = -1; return run(s, w, 90, (i) => { if (off < 0 && !s.grounded) off = i; return { z: 1, jump: off >= 0 && i === off + late }; }); };
    expect(edge(JUMP_LATE - 2)).toBeGreaterThan(2.6);
    // Too late for the edge; asked for early enough before the ground, it goes up from there.
    expect(edge(JUMP_LATE + 2)).toBeLessThan(2.2);
  });

  it('clears everything a person would jump over', () => {
    for (const kind of ['fence', 'hedge', 'low_wall', 'iron_fence', 'queue_rail', 'log_pile', 'bench', 'gravestone', 'crates', 'barrels', 'fold_wall', 'ruin_wall'] as const) {
      const s = over(flat(...one(kind)), 1.6);
      expect(s.z, kind).toBeGreaterThan(3);
    }
    // The front: the low works of our line and of theirs, from wherever one takes off within half a metre.
    for (const kind of ['ours_bank', 'ours_baskets', 'ours_wagon', 'ours_abatis', 'ours_sacks', 'ours_stores', 'ours_spikes', 'field_stakes', 'field_barricade', 'field_cart', 'field_stumps', 'vhar_stakes'] as const) for (const off of [2, 2.25, 2.5]) expect(over(flat(...one(kind)), off).z, `${kind} ${off}`).toBeGreaterThan(3);
    for (const size of [0.92, 1.28]) expect(over(flat(rock('boulder', 1.2 * size, 2.2 * size)), 2.1).z, `boulder ${size}`).toBeGreaterThan(3);
  });

  it('clears nothing that is meant to keep one out, however often one tries', () => {
    for (const kind of ['palisade', 'stone_wall', 'castle_wall', 'cottage', 'townhouse', 'bee_bole', 'thorn_wall', 'ours_pale', 'ours_deck', 'field_palisade', 'vhar_wall'] as const) {
      const w = flat(...one(kind)), s = createMoveState(0, -9, 0, w);
      run(s, w, 900, (i) => ({ z: 1, jump: i % 7 === 0 }));
      expect(s.z, kind).toBeLessThan(0);
    }
  });
});

describe('what one stands on', () => {
  const crates = flat(...one('crates')), top = 1.33;

  it('carries whoever lands on it, and lets them down again', () => {
    const s = createMoveState(0, -4, 0, crates);
    run(s, crates, 120, () => ({ z: s.z < -0.2 ? 1 : 0, jump: s.z > -2.2 && s.z < -2.05 }));
    expect(s.y).toBeCloseTo(top, 5); expect(s.on).toBe(true); expect(s.grounded).toBe(true); expect(Math.hypot(s.x, s.z)).toBeLessThan(0.9);
    // From up there one jumps as from the ground.
    expect(run(s, crates, 80, (i) => ({ jump: i === 0 }))).toBeGreaterThan(top + 1.9);
    expect(s.y).toBeCloseTo(top, 5);
    let air = false;
    run(s, crates, 60, () => { air ||= !s.grounded; return { z: 1 }; });
    expect(air).toBe(true); expect(s.y).toBe(0); expect(s.on).toBe(false); expect(s.z).toBeGreaterThan(3);
  });

  it('is no way through at the bottom', () => {
    const s = createMoveState(0, -4, 0, crates);
    run(s, crates, 120, () => ({ z: 1 }));
    expect(s.z).toBeLessThan(-0.9 - PLAYER_RADIUS + 0.01); expect(s.y).toBe(0);
  });

  it('lets nobody come to rest on its rim or on a rail', () => {
    const s = createMoveState(0, -9, 0, crates);
    s.z = -1.2; s.y = top; s.on = true;
    run(s, crates, 60, () => ({}));
    expect(s.y).toBe(0); expect(s.z).toBeLessThan(-1.34);
    const fence = flat(...one('fence')), f = createMoveState(0, -9, 0, fence);
    // Dropped onto the middle of it while drifting north: off to the north.
    f.z = -0.05; f.y = 1.6; f.grounded = false; f.vz = 1.5;
    run(f, fence, 90, () => ({ z: f.y > 1.05 ? 0.3 : 0 }));
    expect(f.y).toBe(0); expect(f.z).toBeGreaterThan(0.5);
  });

  it('may be run along, even if it is a rail', () => {
    const fence = flat(...one('fence')), f = createMoveState(-9, 0, 0, fence);
    f.x = -1.8; f.y = 1.02; f.on = true; f.vx = PLAYER_SPEED;
    run(f, fence, 24, () => ({ x: 1 }));
    expect(f.y).toBeGreaterThan(0.9); expect(f.x).toBeGreaterThan(0.5);
  });

  it('is stepped onto without a jump when it is small, and hardly noticed', () => {
    const w = flat(rock('crates', 0.7, 0.44)), s = createMoveState(0, -5, 0, w);
    run(s, w, 40, () => ({ z: 1 }));
    const from = s.z, high = run(s, w, 40, () => ({ z: 1 }));
    expect(s.z - from).toBeCloseTo((PLAYER_SPEED * 40) / 60, 2); expect(high).toBeCloseTo(0.44 * 0.95, 5); expect(high).toBeLessThan(STEP_UP); expect(s.y).toBe(0);
  });

  it('is round when it is a rock: up at the side, down on the other', () => {
    const w = flat(rock('boulder', 1.2, 2.2)), s = createMoveState(0, -6, 0, w), seen: number[] = [];
    run(s, w, 160, () => { if (s.on) seen.push(s.y); return { z: 1, jump: s.grounded && !s.on && s.z > -3.3 && s.z < -3.1 }; });
    expect(s.z).toBeGreaterThan(5); expect(Math.max(...seen)).toBeGreaterThan(1.7);
    expect(Math.min(...seen)).toBeLessThan(Math.max(...seen) - 0.2);
  });

  it('never throws anybody far aside', () => {
    // From everywhere, in every direction, with and without jumping: no step is longer than running and pushing out make it.
    const w = flat(...one('crates'), ...one('fence').map((c) => ({ ...c, x: 2.4 })), { ...rock('boulder', 1.3, 2.4), x: -2.6 }, ...one('palisade').map((c) => ({ ...c, z: 2.5 })));
    let far = 0;
    for (let n = 0; n < 400; n++) {
      const a = n * 2.399, s = createMoveState(Math.sin(a) * 6, Math.cos(a) * 6 - 2, 0, w);
      for (let i = 0; i < 300; i++) {
        const b = a + Math.PI + Math.sin(i * 0.05 + n) * 1.2, x = s.x, z = s.z;
        stepMovement(s, { seq: i, mx: Math.sin(b), mz: Math.cos(b), yaw: 0, jump: (i * 7 + n) % 41 === 0 }, PLAYER_SPEED, w);
        far = Math.max(far, Math.hypot(s.x - x, s.z - z));
      }
    }
    expect(far).toBeLessThan(0.3);
  });

  it('does not hide whoever stands on it', () => {
    const w = flat(...one('ruin_wall'));
    expect(lineOfSightBlocked(w, 0, -6, 0, 6)).toBe(true);
    expect(lineOfSightBlocked(w, 0, 0, 0, 6)).toBe(false);
    expect(lineOfSightBlocked(w, 0, -6, 0, 0.2)).toBe(false);
  });
});

it('says the same to a server and to a browser that has every number off the wire', () => {
  // Whoever stands against a hedge and jumps comes down along it: caught on its edge or not must not hang on the sixth decimal.
  const wire = (v: number): number => Math.round(v * 1e5) / 1e5, LAG = 9, apart: string[] = [];
  const things: [string, Collider[]][] = [...(['crates', 'hedge', 'low_wall', 'fence', 'barrels', 'log_pile'] as const).map((k): [string, Collider[]] => [k, one(k)]), ['boulder', [rock('boulder', 1.2, 2.2)]], ['haystack', [rock('haystack', 1, 1.1)]]];
  for (const [name, list] of things) {
    const w = flat(...list), dice = mulberry32(7);
    for (let n = 0; n < 60; n++) {
      const there = createMoveState((dice() - 0.5) * 6, (dice() - 0.5) * 6, 0, w), here = { ...there }, was: MoveState[] = [], asked: Parameters<typeof stepMovement>[1][] = [];
      let way = 0, still = false;
      for (let i = 0; i < 480; i++) {
        if (i % 12 === 0 && dice() < 0.3) { way = Math.atan2(-there.x, -there.z) + (dice() - 0.5) * 2; still = dice() < 0.2; }
        const c = { seq: i, mx: still ? 0 : Math.sin(way), mz: still ? 0 : Math.cos(way), yaw: 0, jump: i % 12 === 0 && dice() < 0.4 };
        stepMovement(there, c, PLAYER_SPEED, w); stepMovement(here, c, PLAYER_SPEED, w); was.push({ ...there }); asked.push(c);
        if (i % 3 !== 0 || i < LAG) continue;
        const { x, y, z } = here;
        Object.assign(here, was[i - LAG]);
        for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz'] as const) here[k] = wire(here[k]);
        for (const again of asked.slice(i - LAG + 1)) stepMovement(here, again, PLAYER_SPEED, w);
        const off = Math.hypot(here.x - x, here.y - y, here.z - z);
        if (off > 0.02) apart.push(`${name} ${(off * 100).toFixed(0)} cm`);
      }
    }
  }
  expect(apart).toEqual([]);
});

it('fits what the feet are up to into one number', () => {
  const s = createMoveState(0, 0, 0, flat());
  expect(packFeet(s)).toBe(0);
  for (const on of [false, true]) for (const want of [0, 3, JUMP_EARLY]) for (const late of [0, 2, JUMP_LATE]) {
    const t = { ...s, on, want, late }, u = { ...s };
    unpackFeet(packFeet(t), u);
    expect(u).toEqual(t);
  }
});

it('carries a dash over what is low enough, and stops it at the rest', () => {
  const go = (kind: StructureKind, y: number): number => { const w = flat(...one(kind)), s = createMoveState(0, -4, 0, w); s.y = y; s.grounded = y === 0; startDash(s, 0, 1, 10, 0.3); run(s, w, 40, () => ({})); return s.z; };
  expect(go('fence', 0)).toBeLessThan(0);
  expect(go('fence', 1.4)).toBeGreaterThan(3);
  expect(go('palisade', 3)).toBeLessThan(0);
  expect(FOOTPRINTS.fence.k).toBe('box');
});
