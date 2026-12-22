import { afterEach, describe, expect, it } from 'vitest';
import {
  CELL_M, CONTINENT, FLYING, FLY_FAST, FLY_SPEED, INPUT_DT, ON_FOOT, PLAYER_SPEED, SWIMMING, SWIM_DEPTH, cellScatter, collisionForZone, contHeight, createCollisionWorld, createLandCollision, createMoveState, endFlight, mulberry32, setCellSource,
  resolveCollisions, startDash, startFlight, stepMovement, waterAt, wildSpawns, type Collider, type CollisionWorld, type LandCollision, type MoveCommand, type MoveState, type WaterAt,
} from '../src/index.ts';

const go = (mx: number, mz: number, over: Partial<MoveCommand> = {}): MoveCommand => ({ seq: 0, mx, mz, yaw: 0, jump: false, ...over });
const run = (s: MoveState, c: MoveCommand, seconds: number, world: CollisionWorld, speed = PLAYER_SPEED): MoveState => { for (let i = 0; i < seconds * 60; i++) stepMovement(s, c, speed, world); return s; };
const land = (): LandCollision => collisionForZone(CONTINENT) as LandCollision;

describe('a land by cells', () => {
  const bare = (cx: number, cz: number) => ({ scatter: cellScatter(cx, cz), colliders: [] as Collider[] });
  afterEach(() => setCellSource(bare));

  it('finds exactly what a complete list would find, in the same order, from wherever one comes', () => {
    // A corner of the land, built whole, against the same corner worked out bit by bit along random ways.
    const cx0 = -41, cz0 = 18, n = 8, all: Collider[] = [];
    for (let cz = cz0 - 1; cz <= cz0 + n; cz++) for (let cx = cx0 - 1; cx <= cx0 + n; cx++) for (const p of cellScatter(cx, cz)) all.push({ k: 'circle', x: p.x, z: p.z, r: p.r, h: p.h, tag: p.kind });
    const whole = createCollisionWorld(CONTINENT.bounds, all, contHeight), rng = mulberry32(5), worlds = [land(), land()];
    const at = (): [number, number] => [(cx0 + rng() * n) * CELL_M, (cz0 + rng() * n) * CELL_M];
    // Two that have been to different places first.
    for (const w of worlds) for (let i = 0; i < 40; i++) w.query(...at(), 0);
    let met = 0;
    for (let i = 0; i < 6000; i++) {
      const [x, z] = at(), a = [...worlds[0]!.query(x, z, 0.5)], b = [...worlds[1]!.query(x, z, 0.5)];
      expect(a).toEqual(b);
      expect(new Set(a.map((c) => `${c.x} ${c.z}`))).toEqual(new Set(whole.query(x, z, 0.5).map((c) => `${c.x} ${c.z}`)));
      met += a.length;
    }
    expect(met).toBeGreaterThan(300);
  });

  it('forgets what nobody is near, and works it out again the same', () => {
    const w = land(), before = [...w.query(-2200, 1300, 0)], places = Array.from({ length: 300 }, (_, i) => [-2200 + (i % 20) * 64, 1300 + Math.floor(i / 20) * 64] as const);
    for (const [x, z] of places) w.query(x, z, 0);
    expect(w.held).toBeGreaterThan(280);
    for (let i = 0; i < 8; i++) { w.query(-2200, 1300, 0); w.tidy(4); }
    expect(w.held).toBe(1);
    expect([...w.query(-2200, 1300, 0)]).toEqual(before);
    for (const [x, z] of places) w.query(x, z, 0);
    expect([...w.query(-2200, 1300, 0)]).toEqual(before);
    // However far somebody travels without anybody tidying up.
    const small = createLandCollision({ bounds: CONTINENT.bounds, height: contHeight, water: waterAt, climb: 1.1, limit: 100 });
    for (let i = 0; i < 2000; i++) small.query(-5000 + i * 5, -3000 + i * 3, 0);
    expect(small.held).toBeLessThanOrEqual(100);
    expect(() => small.query(9999, 9999, 0)).not.toThrow();
  });

  it('knows what has been built, takes trees out of its way, and gives them back', () => {
    const house: Collider = { k: 'box', x: -2207, z: 1337, hx: 4, hz: 3, yaw: 0.4, h: 5, tag: 'house' };
    setCellSource((cx, cz) => (cx === Math.floor(house.x / CELL_M) && cz === Math.floor(house.z / CELL_M) ? { ...bare(cx, cz), colliders: [house] } : bare(cx, cz)));
    const w = land();
    expect(w.query(house.x, house.z, 0)).toContain(house);
    expect(resolveCollisions(w, house.x, house.z, 0.45)).not.toMatchObject({ x: house.x, z: house.z });
    const tree = cellScatter(-34, 20)[0]!, trees = () => w.query(tree.x, tree.z, 0).filter((c) => c.x === tree.x).length;
    expect(trees()).toBe(1);
    const wall: Collider = { k: 'box', x: tree.x + 3, z: tree.z, hx: 0.5, hz: 6, yaw: 0, h: 4, tag: 'wall' };
    w.put('town:b', { colliders: [wall], clears: [{ x: tree.x, z: tree.z, r: 5 }] });
    expect(trees()).toBe(0); expect(w.query(tree.x, tree.z, 0)).toContain(wall); expect(w.cleared(tree.x, tree.z, 1)).toBe(true);
    // Order by name, whoever was told of what first.
    const gate: Collider = { ...wall, tag: 'gate' }, other = land();
    w.put('town:a', { colliders: [gate] });
    other.put('town:a', { colliders: [gate] }); other.put('town:b', { colliders: [wall], clears: [{ x: tree.x, z: tree.z, r: 5 }] });
    expect([...w.query(tree.x, tree.z, 0)]).toEqual([...other.query(tree.x, tree.z, 0)]);
    w.put('town:b', null); w.put('town:a', null);
    expect(trees()).toBe(1); expect(w.query(tree.x, tree.z, 0)).not.toContain(wall);
  });

  it('can be got ready ahead of whoever comes, a little at a time', () => {
    let grown = 0;
    setCellSource((cx, cz) => { grown++; return bare(cx, cz); });
    const w = land();
    expect(w.warm(100, 100, 92, 2)).toBe(2); expect(grown).toBe(2);
    let calls = 1;
    while (w.warm(100, 100, 92, 2) > 0) calls++;
    const all = grown;
    expect(all).toBe(49); expect(calls).toBe(25);
    for (let i = 0; i < 200; i++) w.query(100 + Math.cos(i) * 92, 100 + Math.sin(i) * 92, 0);
    expect(grown).toBe(all);
  });

  it('is cheap to ask', () => {
    const w = land(), rng = mulberry32(8), n = 200_000, at = Array.from({ length: 4000 }, () => [-2600 + rng() * 900, 1200 + rng() * 900] as const);
    for (const [x, z] of at) w.query(x, z, 0);
    const time = (what: (x: number, z: number) => unknown): number => { const t = performance.now(); for (let i = 0; i < n; i++) { const [x, z] = at[i % at.length]!; what(x, z); } return ((performance.now() - t) / n) * 1e6; };
    const s = createMoveState(-2400, 1500, 0, w), c = go(0.6, 0.8), t = performance.now();
    for (let i = 0; i < 60_000; i++) { if (i % 600 === 0) { const a = rng() * 6.28; c.mx = Math.sin(a); c.mz = Math.cos(a); } stepMovement(s, c, PLAYER_SPEED, w); }
    const step = ((performance.now() - t) / 60_000) * 1000, spawns = performance.now();
    for (let i = 0; i < 400; i++) wildSpawns(-60 + (i % 20), 10 + Math.floor(i / 20));
    console.log(`query ${time((x, z) => w.query(x, z, 0)).toFixed(0)} ns, height ${time(contHeight).toFixed(0)} ns, water ${time(waterAt).toFixed(0)} ns, one movement step ${step.toFixed(1)} us, wild cell ${((performance.now() - spawns) / 400).toFixed(2)} ms`);
    expect(step).toBeLessThan(60);
  });

  it('is populated the same way every time, by what belongs to the level of the region', () => {
    const cells = Array.from({ length: 400 }, (_, i) => [-45 + (i % 20), 12 + Math.floor(i / 20)] as const), a = cells.map(([x, z]) => wildSpawns(x, z));
    expect(cells.map(([x, z]) => wildSpawns(x, z))).toEqual(a);
    const all = a.flat();
    expect(all.length).toBeGreaterThan(200);
    for (const s of all) { expect(s.level).toBeGreaterThanOrEqual(8); expect(s.level).toBeLessThanOrEqual(27); expect(waterAt(s.x, s.z)).toBeNull(); }
  });
});

const BOUNDS = { minX: -400, maxX: 400, minZ: -400, maxZ: 400 };
/** Dry, then a bed that falls away from z = 0 on, `slope` metres per metre down to 6 m, and rises again from z = 40. */
const river = (slope: number, flowX = 0, kind: WaterAt['kind'] = 'river'): CollisionWorld => {
  const height = (_x: number, z: number): number => 2 - Math.max(0, Math.min(8, Math.min(z, 40 - z) * slope));
  return { ...createCollisionWorld(BOUNDS, [], height, 1.1), water: (x, z) => { const h = height(x, z); return h < 1 ? { kind, level: 1, depth: 1 - h, flowX, flowZ: 0 } : null; } };
};

describe('water', () => {
  it('is waded into, swum through on the surface, and left on the other side', () => {
    const w = river(0.8), s = createMoveState(0, -10, 0, w), modes: number[] = [];
    let lowest = Infinity, jump = 0;
    for (let i = 0; i < 60 * 14; i++) {
      const y = s.y;
      stepMovement(s, go(0, 1), PLAYER_SPEED, w);
      jump = Math.max(jump, Math.abs(s.y - y)); lowest = Math.min(lowest, s.y);
      if (modes.at(-1) !== s.mode) modes.push(s.mode);
      expect(s.grounded).toBe(true);
    }
    expect(modes).toEqual([ON_FOOT, SWIMMING, ON_FOOT]);
    expect(lowest).toBeCloseTo(1 - SWIM_DEPTH, 5); expect(s.z).toBeGreaterThan(45); expect(jump).toBeLessThan(0.12);
  });
  it('is slower than walking, and carries whoever does nothing', () => {
    const w = river(0.8, 1.2), s = createMoveState(0, 20, 0, w), x = run(s, go(0, 0), 5, w).x;
    expect(x).toBeGreaterThan(3); expect(x).toBeLessThan(6);
    const still = river(0.8), t = run(createMoveState(0, 20, 0, still), go(1, 0), 3, still);
    expect(t.x / 3).toBeLessThan(PLAYER_SPEED * 0.62); expect(t.x / 3).toBeGreaterThan(PLAYER_SPEED * 0.5);
    // At the bank, up to the knees, it is only wet.
    const knee = river(0.8, 1.2), k = run(createMoveState(0, 1.8, 0, knee), go(0, 0), 3, knee);
    expect(k.x).toBe(0);
  });
  it('lets one out over a low bank however steep it is, and not up a cliff', () => {
    const low = river(6), s = run(createMoveState(0, 20, 0, low), go(0, -1), 12, low);
    expect(s.y).toBeLessThan(1.7);
    const bank: CollisionWorld = { ...createCollisionWorld(BOUNDS, [], (_x, z) => (z < 10 ? 1.4 : -5), 1.1), water: (_x, z) => (z < 10 ? null : { kind: 'lake', level: 1, depth: 6, flowX: 0, flowZ: 0 }) };
    expect(run(createMoveState(0, 20, 0, bank), go(0, -1), 5, bank).z).toBeLessThan(8);
    const cliff: CollisionWorld = { ...createCollisionWorld(BOUNDS, [], (_x, z) => (z < 10 ? 9 : -5), 1.1), water: (_x, z) => (z < 10 ? null : { kind: 'lake', level: 1, depth: 6, flowX: 0, flowZ: 0 }) };
    expect(run(createMoveState(0, 20, 0, cliff), go(0, -1, { jump: true }), 5, cliff).z).toBeGreaterThan(9.9);
  });
  it('catches whoever falls in: under for a moment, then up and swimming', () => {
    const w = river(0.8), s = createMoveState(0, 20, 0, w);
    s.y = 25; s.grounded = false;
    let deepest = Infinity;
    for (let i = 0; i < 60 * 6; i++) { stepMovement(s, go(0, 0), PLAYER_SPEED, w); deepest = Math.min(deepest, s.y); expect(s.y).toBeGreaterThanOrEqual(w.height(s.x, s.z)); }
    expect(deepest).toBeLessThan(1 - SWIM_DEPTH - 0.4); expect(s).toMatchObject({ mode: SWIMMING, grounded: true }); expect(s.y).toBeCloseTo(1 - SWIM_DEPTH, 5);
  });
});

describe('flight', () => {
  const hills = (): CollisionWorld => ({ ...createCollisionWorld(BOUNDS, [{ k: 'circle', x: 0, z: 60, r: 1, h: 12, tag: 'tree' }], (x, z) => 20 * Math.sin(x * 0.02) * Math.cos(z * 0.017) + 10, 1.1) });
  const flat = (): CollisionWorld => createCollisionWorld(BOUNDS, [{ k: 'circle', x: 0, z: 60, r: 1, h: 12, tag: 'tree' }], () => 0, 1.1);
  const up = (w: CollisionWorld): MoveState => { const s = createMoveState(0, 0, 0, w); startFlight(s); return s; };

  it('takes off, hovers, and gets as fast as it says', () => {
    const w = flat(), s = run(up(w), go(0, 0), 3, w);
    expect(s.mode).toBe(FLYING); expect(s.y).toBeGreaterThan(1); expect(s.y).toBeLessThan(4); expect(s.vy).toBe(0); expect(s.grounded).toBe(false);
    const y = s.y; run(s, go(0, 0), 5, w); expect(s.y).toBe(y);
    run(s, go(0, 0, { my: 1 }), 4, w);
    run(s, go(1, 0), 2.5, w); expect(Math.hypot(s.vx, s.vz)).toBeCloseTo(FLY_SPEED, 0);
    const wide = createCollisionWorld({ minX: -9000, maxX: 9000, minZ: -9000, maxZ: 9000 }, [], () => 0, 1.1), f = run(run(up(wide), go(0, 0, { my: 1 }), 2, wide), go(1, 0, { fast: true }), 5, wide);
    expect(f.vx).toBeGreaterThan(FLY_SPEED * FLY_FAST * 0.98);
    // Smoothly: no step changes the speed by more than a rider can hold on to.
    const g = run(up(wide), go(0, 0, { my: 1 }), 2, wide); let last = 0, jolt = 0;
    for (let i = 0; i < 300; i++) { stepMovement(g, go(1, 0, { fast: true }), PLAYER_SPEED, wide); jolt = Math.max(jolt, g.vx - last); last = g.vx; }
    expect(jolt).toBeLessThan(4);
  });
  it('is never under the ground or in the water, whatever one does', () => {
    const w: CollisionWorld = { ...hills(), water: (x, z) => { const h = 20 * Math.sin(x * 0.02) * Math.cos(z * 0.017) + 10; return h < 4 ? { kind: 'lake', level: 4, depth: 4 - h, flowX: 0, flowZ: 0 } : null; } };
    const s = up(w), rng = mulberry32(2), c = go(0, 0);
    for (let i = 0; i < 60 * 240; i++) {
      if (i % 90 === 0) { const a = rng() * 6.28, p = rng() * 2 - 1; c.mx = Math.sin(a) * (1 - p * p); c.mz = Math.cos(a) * (1 - p * p); c.my = p; c.fast = rng() < 0.4; }
      stepMovement(s, c, PLAYER_SPEED, w);
      expect(s.y).toBeGreaterThanOrEqual(Math.max(w.height(s.x, s.z), w.water!(s.x, s.z) ? 4 : -Infinity) - 1e-9);
    }
  });
  it('comes down softly and stands', () => {
    const w = flat(), s = run(up(w), go(0, 0, { my: 1 }), 3, w);
    let last = 0;
    for (let i = 0; i < 60 * 12 && !s.grounded; i++) { stepMovement(s, go(0, 0, { my: -1 }), PLAYER_SPEED, w); last = s.vy || last; }
    expect(s.grounded).toBe(true); expect(s.y).toBe(0); expect(last).toBeGreaterThan(-1);
    run(s, go(0, 0), 1, w); expect(s.grounded).toBe(true);
    run(s, go(0, 1), 1, w); expect(s.grounded).toBe(false); expect(s.y).toBeGreaterThan(0.8);
  });
  it('bumps into a tree among the trees, and not above them', () => {
    const w = flat(), low = run(up(w), go(0, 1), 5, w);
    expect(Math.abs(low.x)).toBeLessThan(1e-9); expect(low.z).toBeLessThan(59);
    const high = run(run(up(w), go(0, 0, { my: 1 }), 2, w), go(0, 1), 5, w);
    expect(high.z).toBeGreaterThan(100);
  });
  it('can be left in the air: one falls, and walks on', () => {
    const w = flat(), s = run(up(w), go(0, 0, { my: 1 }), 6, w), y = s.y;
    expect(y).toBeGreaterThan(100);
    endFlight(s, w);
    expect(s).toMatchObject({ mode: ON_FOOT, grounded: false });
    let fastest = 0;
    for (let i = 0; i < 60 * 12; i++) { stepMovement(s, go(0, 1), PLAYER_SPEED, w); fastest = Math.min(fastest, s.vy); }
    expect(s).toMatchObject({ y: 0, grounded: true, mode: ON_FOOT }); expect(fastest).toBeGreaterThanOrEqual(-45);
  });
  it('knows no leaps, and stands still in the air when its rider may not move', () => {
    const w = flat(), s = run(up(w), go(0, 0, { my: 1 }), 2, w);
    startDash(s, 1, 0, 9, 0.4, 4); expect(s.dashT).toBe(0);
    run(s, go(1, 0), 4, w, 0); expect(Math.hypot(s.vx, s.vz)).toBe(0); expect(s.mode).toBe(FLYING);
    expect(INPUT_DT).toBeCloseTo(1 / 60);
  });
});
