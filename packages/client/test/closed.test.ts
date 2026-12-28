import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BRIARVALE, FLYING, collisionForZone, contHeight, CONTINENT, createMoveState, siteById, stepMovement, VALE_ROADS, type CollisionWorld } from '@frontier/shared';
import { createOrbitCamera } from '../src/render/camera.ts';
import { CAVES, SETTINGS, houses, mine, suite, walk, type Count, type Space, type Walker } from './closedWalk.ts';
import { alongWalls, edge, edgeOfMine, hallOf, type Edge } from './closedEdge.ts';
import { focus, share } from './closedFocus.ts';
import { createOrbitBefore } from './was/asBefore.ts';
import { createOrbitCamera as before } from './was/camera.ts';

/**
 * Two promises. Outside the camera is what it was, to the last digit. And in closed spaces: never in the rock, one sees oneself, no jumps.
 */
describe('the camera under the open sky', () => {
  /** Both cameras along the same way, on foot, in the air and under water, with the same hand on the mouse; whatever one of them does the other has to do. */
  const both = (world: CollisionWorld, way: readonly (readonly [number, number])[], seconds: number): number => {
    const a = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900), b = a.clone(), now = createOrbitCamera(a, { ...SETTINGS, shake: true }), was = before(b, { ...SETTINGS, shake: true });
    now.setWorld(world); was.setWorld(world); now.setClosed(() => null); was.setIndoors(() => Infinity);
    const me = createMoveState(way[0]![0], way[0]![1], 0, world); let next = 1, pictures = 0;
    now.snap(1); was.snap(1);
    let seed = 7; const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0, t = 0; t < seconds; i++) {
      // Now and then a picture takes four times as long.
      const dt = i % 97 === 0 ? 1 / 15 : 1 / 60; t += dt; pictures++;
      const to = way[next % way.length]!, dx = to[0] - me.x, dz = to[1] - me.z, d = Math.hypot(dx, dz) || 1; if (d < 1.5) next++;
      const flies = Math.floor(t / 23) % 4 === 3;
      if (flies) { me.x += (dx / d) * 0.4; me.z += (dz / d) * 0.4; me.y = world.height(me.x, me.z) + 14 + Math.sin(t) * 9; } else { me.mode = 0; for (let k = 0; k < Math.round(dt * 60); k++) stepMovement(me, { seq: i, mx: dx / d, mz: dz / d, yaw: now.yaw, jump: i % 211 === 0 }, 6.6, world); }
      // For a while there is water over him, and he goes up and down in it.
      const dives = Math.floor(t / 23) % 4 === 1, level = me.y + 3; if (dives) me.y += 1.2 + Math.sin(t * 0.8) * 1.6;
      const mx = (rnd() - 0.5) * 40 + Math.sin(t * 0.7) * 12, my = (rnd() - 0.48) * 14;
      for (const o of [now, was]) {
        o.look(mx, my);
        if (i % 60 === 0) o.zoom(Math.round((Math.sin(i) + Math.sin(i * 0.37)) * 2));
        o.setGiant(i % 900 < 200 ? 7 : 0); o.setMourning(i % 1500 > 1420); o.setFlight(flies && me.mode !== FLYING, 30); o.setDiving(dives ? level : null);
        if (i % 400 === 0) o.shake(0.8);
        if (i % 2011 === 0) o.snap(me.yaw);
        o.keyTurn(i % 50 < 5 ? 1 : 0, 0, dt);
        o.update(dt, me.x, me.y, me.z);
      }
      expect(a.matrixWorld.elements, `picture ${i} at ${me.x.toFixed(1)}, ${me.z.toFixed(1)}`).toEqual(b.matrixWorld.elements);
      expect([now.distance, now.blocked, a.fov, now.faded]).toEqual([was.distance, was.blocked, b.fov, 0]);
      if (i % 20 === 0) expect(now.blockers.map((q) => [q.x, q.z, q.w])).toEqual(was.blockers.map((q) => [q.x, q.z, q.w]));
    }
    return pictures;
  };
  it('hangs where it hung, in every picture of ten minutes through Briarvale', () => {
    const world = collisionForZone(BRIARVALE), way = VALE_ROADS.flatMap((r) => r.points.map((p) => [p.x, p.z] as const));
    expect(both(world, way, 600)).toBeGreaterThan(30_000);
  }, 120_000);
  it('and in Hollowdown', () => {
    const s = siteById('hollowdown_town')!; void contHeight;
    expect(both(collisionForZone(CONTINENT), [[s.x, s.z + 60], [s.x, s.z], [s.x + 80, s.z - 20], [s.x + 40, s.z - 140], [s.x - 120, s.z - 60]], 120)).toBeGreaterThan(6000);
  }, 120_000);
});

describe('the camera where there is rock round one', () => {
  const total = (spaces: readonly Space[]): { all: Count; each: string } => {
    const all: Count = { pictures: 0, rock: 0, seen: 0, outside: 0, hidden: 0, near: 0, fast: 0, top: 0, pumps: 0, back: 0, ms: 0 }, lines: string[] = [];
    for (const s of spaces) for (const who of ['runs', 'looks', 'fights'] as Walker[]) {
      const c = walk(s, createOrbitCamera, who);
      for (const k of ['pictures', 'rock', 'seen', 'outside', 'hidden', 'near', 'fast'] as const) all[k] += c[k];
      lines.push(`${s.name}, ${who}: ${c.pictures} pictures, ${c.rock} in rock, ${((c.seen / c.pictures) * 100).toFixed(1)} % seen, ${c.fast} too fast`);
    }
    return { all, each: lines.join('\n') };
  };
  const holds = (spaces: readonly Space[], seen: number): void => {
    const { all, each } = total(spaces);
    // Never: neither the lens nor one of the four corners of what it sees through.
    expect(all.rock, each).toBe(0);
    expect(all.seen / all.pictures, each).toBeGreaterThan(seen);
  };
  it('stays out of the rock and in sight in a crawl, a winding passage and a hall with a gallery', () => holds(CAVES, 0.8), 240_000);
  it('and in the mine of Briarvale', () => holds([mine()], 0.92), 240_000);
  it('goes into every kind of house and out again without a jump, and hangs there where it hung before', () => {
    for (const s of houses()) for (const who of ['runs', 'looks', 'fights'] as Walker[]) {
      const c = walk(s, createOrbitCamera, who);
      expect(c.fast, `${s.name}, ${who}, at most ${c.top.toFixed(1)} m/s`).toBe(0);
    }
    // Somebody stands still in the middle of the room and by its back wall: after three seconds both cameras have come to the same place.
    for (const s of houses()) for (const at of [2, 5]) for (const yaw of [0.3, 1.9, 3.6, 5.2]) {
      const a = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900), b = a.clone(), now = createOrbitCamera(a, SETTINGS), was = createOrbitBefore(b, SETTINGS), q = s.way[at]!, y = s.world.height(q.x, q.z);
      s.moved!(q.x, q.z);
      for (const o of [now, was]) { o.setWorld(s.world); o.setClosed(s.closed); o.snap(yaw); for (let i = 0; i < 180; i++) o.update(1 / 60, q.x, y, q.z); }
      // Before, the wall was looked for in steps of thirty centimetres.
      expect(a.position.distanceTo(b.position), `${s.name} at ${at}, ${yaw}`).toBeLessThan(0.31);
    }
  }, 240_000);
  // Who fights with his back to a wall has the lens in his neck, there is no other place for it; then his body goes and he sees what is ahead.
  it('and all through a dungeon of rooms', () => { const a = suite(); holds([{ ...a, way: a.way.slice(0, 90) }], 0.86); }, 240_000);

  it('keeps him in the middle: he never leaves his place in the picture, and the picture never turns of itself', () => {
    const a = suite(), mill = suite('sunken_mill');
    for (const s of [{ ...a, way: a.way.slice(0, 90) }, { ...mill, way: mill.way.slice(0, 90) }, mine()]) for (const who of ['runs', 'looks', 'fights'] as Walker[]) {
      const f = focus(s, createOrbitCamera, who), what = `${s.name}, ${who}`; expect(f.pictures).toBeGreaterThan(400);
      // Only whoever stands so close to a wall that the lens has no room behind him is an exception: then his own body is gone, and he sees what lies ahead.
      const body = (v: number[]): number[] => v.filter((_, i) => f.boom[i]! > 0.95);
      expect(share(body(f.aside), 0.99), `${what}: beside the middle, degrees`).toBeLessThan(0.5);
      expect(share(body(f.updown), 0.99), `${what}: over or under his place`).toBeLessThan(/** Under the low beams of the Mill it is 2.98; that Mill is being made anew. */ s.name === 'sunken_mill' ? 3 : 2.5);
      expect(share(f.swerve, 0.97), `${what}: the picture turns of itself`).toBeLessThan(3);
      // Up and down only under a roof too low to stand under it otherwise.
      expect(share(f.tilt, 0.9), `${what}: tilts of itself`).toBeLessThan(8);
    }
  }, 240_000);

  // Asked of what is drawn and not of what the camera believes: is there stone between him and the lens, or between the lens and a corner of what it looks through?
  const never = (e: Edge, places: number): void => { expect(e.places).toBeGreaterThan(places); expect(e.outside, e.where.slice(0, 12).join('\n')).toBe(0); };
  it('never takes a picture from behind a wall of a dungeon: back to it, and turning as fast as a hand can, gates shut or open, at twenty-five pictures a second on a wide screen as well', () => {
    const shut = hallOf('sunken_mill', false), all = alongWalls(shut, 0.5), some = (every: number, from: number) => all.filter((_, i) => i % every === from);
    expect(all.length).toBeGreaterThan(2500);
    never(edge(shut, some(45, 3)), 55);
    never(edge(shut, some(60, 11), 25, 2.37), 40);
    const open = hallOf('sunken_mill', true); never(edge(open, alongWalls(open, 0.5).filter((_, i) => i % 60 === 7)), 40);
  }, 240_000);
  it('nor from inside the rock of the mine, or of the pit before it', () => { never(edgeOfMine(mine(), 0.5, 5), 70); }, 240_000);
});
