import * as THREE from 'three';
import { BRIARVALE, DUNGEONS, PLAYER_SPEED, VALE_STRUCTURES, buildNav, collisionForZone, createMoveState, dungeonZone, galleryDistance, groundOf, navField, onFloor, roomOf as roomIn, stepMovement, valeHeight, wayPoint, type CollisionWorld, type Structure } from '@frontier/shared';
import type { ClientSettings, Closed } from '../src/contracts.ts';
import type { OrbitCamera } from '../src/render/camera.ts';
import { CANDLEPIT, closedHall, closedHome } from '../src/render/env/closed.ts';
import { roofOver, roofsOf } from '../src/render/env/dungeon/roofs.ts';

/**
 * The measuring walk: somebody goes through a closed space, looks about and fights there, and every picture is asked whether the lens
 * is in the rock, whether one sees oneself, and how fast the lens moved of itself. `npx tsx packages/client/test/closedWalk.ts` prints
 * the table; closed.test.ts holds the camera to it.
 */
export interface Space { name: string; world: CollisionWorld; way: { x: number; z: number }[]; /** As the scenery answers it. */ closed(x: number, z: number): Closed | null; /** Houses: he has gone there. */ moved?(x: number, z: number): void }
type Orbit = Pick<OrbitCamera, 'update' | 'snap' | 'setWorld' | 'distance' | 'setClosed'> & { yaw: number; pitch: number };
type Make = (camera: THREE.PerspectiveCamera, settings: ClientSettings) => Orbit;
export type Walker = 'runs' | 'looks' | 'fights';
export interface Count { pictures: number; /** Lens in rock. */ rock: number; /** One sees oneself. */ seen: number; /** Why not: out of the picture, behind rock, so near that one's body goes. */ outside: number; hidden: number; near: number; /** Pictures in which the lens was faster than it may. */ fast: number; /** Fastest it ever was beyond what turning allows, m/s. */ top: number; /** Nearer, further, nearer: turns of more than half a metre, per minute. */ pumps: number; /** Metres back, in the middle. */ back: number; ms: number }
export const SETTINGS = { shake: false, mouseSensitivity: 1 } as ClientSettings;

// ── Three caves to try things in ────────────────────────────────────────────────
/** x, z, floor, half the width, height. */
type Knot = readonly [x: number, z: number, y: number, wide: number, high: number];
function cave(name: string, arms: readonly (readonly Knot[])[], way: readonly (readonly [number, number])[], rocks: readonly (readonly [x: number, z: number, r: number])[] = [], ledge?: (x: number, z: number) => number): Space {
  const at = { floor: 0, roof: -Infinity };
  const ask = (x: number, z: number): void => {
    let sum = 0, floor = 0, roof = -Infinity, least = Infinity, below = 0;
    // Rough walls: a tunnel of even width would flatter the camera.
    const rough = 1 + 0.10 * Math.sin(x * 1.7 + z * 0.6) * Math.cos(z * 1.3 - x * 0.4) + 0.05 * Math.sin(x * 3.1 - z * 2.7);
    for (const arm of arms) for (let i = 0; i + 1 < arm.length; i++) {
      const a = arm[i]!, b = arm[i + 1]!, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), k = t * t * (3 - 2 * t);
      const wide = (a[3] + (b[3] - a[3]) * k) * rough, high = (a[4] + (b[4] - a[4]) * k) * (0.92 + 0.1 * rough), y = a[2] + (b[2] - a[2]) * t, u = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) / wide;
      if (u < least) { least = u; below = y; }
      // Beside the passage the roof lies under the floor, the deeper the further in: so it can be asked for between two points of the sheet.
      if (u >= 1) { roof = Math.max(roof, y + 0.3 - (u - 1) * 5); continue; }
      const w = (1 - u) ** 2 + 1e-6; sum += w; floor += w * (y + 0.5 * u ** 5); roof = Math.max(roof, y + 0.3 + (high - 0.3) * Math.sqrt(1 - u ** 2.6));
    }
    at.floor = sum > 0 ? floor / sum : below;
    for (const [rx, rz, r] of rocks) roof = Math.min(roof, at.floor + 0.3 + (Math.hypot(x - rx, z - rz) - r) * 9);
    at.roof = roof;
    if (ledge && sum > 0) at.floor = Math.max(at.floor, ledge(x, z));
  };
  // Worked out once for every quarter of a metre, as a real one is.
  const N = 512, C = 0.25, floors = new Float32Array(N * N).fill(NaN), roofs = new Float32Array(N * N);
  const of = (sheet: Float32Array, x: number, z: number): number => {
    const u = x / C + N / 2, v = z / C + N * 0.8, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j;
    const one = (a: number, b: number): number => { const k = b * N + a; if (Number.isNaN(floors[k])) { ask((a - N / 2) * C, (b - N * 0.8) * C); floors[k] = at.floor; roofs[k] = at.roof; } return sheet[k]!; };
    return (one(i, j) * (1 - p) + one(i + 1, j) * p) * (1 - q) + (one(i, j + 1) * (1 - p) + one(i + 1, j + 1) * p) * q;
  };
  // Feet are stopped by a cliff half a metre before the wall one sees: nobody stands with his shoulder in it.
  const tight = (x: number, z: number): number => { let least = Infinity; for (let i = 0; i < 9; i++) { const d = i === 8 ? 0 : i < 4 ? 0.45 : 0.32, a = (i * Math.PI) / 2 + (i > 3 ? Math.PI / 4 : 0), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; least = Math.min(least, of(roofs, px, pz) - of(floors, px, pz)); } return least; };
  const world: CollisionWorld = { bounds: { minX: -60, maxX: 60, minZ: -90, maxZ: 20 }, query: () => [], height: (x, z) => of(floors, x, z) + Math.max(0, 1.7 - tight(x, z)) * 6, climb: 1.1 };
  const inside: Closed = { air: (_w, x, z, thick, out) => { let lo = of(floors, x, z), hi = of(roofs, x, z); if (thick > 0) for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, px = x + Math.sin(a) * thick, pz = z + Math.cos(a) * thick; lo = Math.max(lo, of(floors, px, pz)); hi = Math.min(hi, of(roofs, px, pz)); } out.lo = lo + thick; out.hi = hi - thick; } };
  return { name, world, closed: () => inside, way: way.map(([x, z]) => ({ x, z })) };
}
const crawl: Knot[] = [[0, 0, 0, 1.6, 2.3], [0, -9, 0.2, 1.3, 2.1], [4, -17, 0.9, 1.25, 2.05], [11, -21, 1.2, 1.5, 2.2], [19, -19, 0.6, 2.6, 2.6], [26, -23, 0.2, 1.3, 2.1], [29, -32, -0.6, 1.25, 2.1], [25, -41, -1, 1.7, 2.4]];
const bends: Knot[] = [[0, 0, 0, 2.2, 3.4], [0, -10, 0, 1.7, 3], [9, -14, 1.4, 1.6, 3.2], [12, -5, 2.4, 2.3, 4.6], [21, -4, 2.2, 1.6, 2.9], [23, -14, 0.6, 1.9, 3.4], [15, -21, -0.8, 1.7, 3.8], [18, -31, -2.4, 2.4, 4.4], [29, -30, -3, 1.6, 2.8], [34, -21, -2.2, 2, 3.6], [43, -22, -1, 3, 5]];
const hall: Knot[][] = [[[0, 0, 0, 2.1, 3.2], [0, -10, 0, 2, 3.4], [0, -24, -0.6, 13, 10.5], [12, -30, -0.8, 11, 9], [18, -44, 0, 2.4, 3.8], [14, -54, 1, 2, 3.2]]];
/** A shelf along the west wall, four metres up, and a slope that leads onto it. */
const shelf = (x: number, z: number): number => { if (x > -5.5 || z > -13.5 || z < -34) return -Infinity; const up = Math.min(1, (z + 34) / 8.5); return x < -7.5 ? -0.6 + 4.4 * (1 - Math.max(0, up - 0) * 0) * Math.min(1, Math.max(0, (-14.5 - z) / 7)) : -Infinity; };
export const CAVES: readonly Space[] = [
  cave('low crawl', [crawl], crawl.map(([x, z]) => [x, z] as const)),
  cave('winding passage', [bends], bends.map(([x, z]) => [x, z] as const)),
  cave('hall with a gallery', hall, [[0, 0], [0, -10], [-3, -14], [-9, -14.5], [-9.4, -20], [-9.6, -28], [-9, -30.5], [-4, -30.5], [0.5, -28], [1.5, -20], [9, -24], [15, -30], [11, -36], [18, -44], [14, -54]], [[4.4, -27, 1.5], [-2.2, -23.5, 0.9]], shelf),
];

// ── What there is already ───────────────────────────────────────────────────────
export function abbey(): Space {
  const def = DUNGEONS.drowned_abbey, g = groundOf('drowned_abbey'), world = collisionForZone(dungeonZone(def)), roofs = roofsOf(def), nav = buildNav(world, g.inside), way: { x: number; z: number }[] = [];
  let at = { x: def.checkpoints[0]!.x, z: def.checkpoints[0]!.z };
  // Through every room, the nearest one next.
  const left = def.rooms.map((r) => { const f = def.floors.filter((q) => q.room === r.id); const s = f[f.length >> 1]!.shape; return { x: s.reduce((n, p) => n + p[0], 0) / s.length, z: s.reduce((n, p) => n + p[1], 0) / s.length }; });
  while (left.length) {
    const field = navField(nav, at.x, at.z, 900); let best = -1, near = Infinity;
    left.forEach((q, i) => { const k = Math.hypot(q.x - at.x, q.z - at.z); if (k < near) { near = k; best = i; } });
    const [to] = left.splice(best, 1); void field;
    const f = navField(nav, to!.x, to!.z, 900);
    for (let i = 0; i < 400; i++) { const p = wayPoint(f, at.x, at.z, 5); if (!p) break; at = { x: p.x, z: p.z }; way.push(at); }
  }
  const inside = closedHall((x, z) => roofOver(roofs, x, z)?.height(x, z) ?? g.roomAt(x, z)?.top ?? 30);
  return { name: 'abbey', world, closed: () => inside, way };
}
/** In at the door, round the room and out again, in one house of each kind. */
/** `only`: that one. */
export function houses(only = ''): Space[] {
  const world = collisionForZone(BRIARVALE), seen = new Set<string>(), out: Space[] = [];
  for (const s of VALE_STRUCTURES as readonly Structure[]) {
    const room = roomIn(s); if (!room || room.top > 20 && s.kind !== 'keep' || s.kind === 'mage_tower' || seen.has(s.kind)) continue;
    seen.add(s.kind);
    const k = s.kind === 'windmill' ? 2 : 1, y = valeHeight(s.x, s.z), at = (u: number, v: number): { x: number; z: number } => ({ x: s.x + (u * Math.cos(s.yaw) + v * Math.sin(s.yaw)) * k, z: s.z + (-u * Math.sin(s.yaw) + v * Math.cos(s.yaw)) * k });
    const f = room.floor[0]!, last = room.floor.at(-1)!, d = room.door[0], x0 = f[0] + 0.7, x1 = f[1] - 0.7, z0 = f[2] + 0.7, z1 = f[3] - 0.7;
    const there = closedHome(s, room, y, k)!;
    let within = false;
    out.push({
      name: `house: ${s.kind}`, world, way: [at(d, last[3] + 9), at(d, last[3] + 2), at(d, last[3] - 0.6), at((x0 + x1) / 2, z1), at(x0, z1), at(x0, z0), at(x1, z0), at(x1, z1), at(d, z1), at(d, last[3]), at(d, last[3] + 7), at(d - 4, last[3] + 9)],
      // As the scenery does it: somebody is in once he stands well inside, and out when he has left the floor.
      closed: () => (within ? there : null), moved(x, z) { within = within ? onFloor(s, room, x, z, 0.25) : onFloor(s, room, x, z, -0.35); },
    });
  }
  let below = false;
  out.push({ name: 'mine: Candlepit', world, way: [[-248, 27], [-255.5, 21.6], [-270.4, 12.8], [-283, 13.4], [-287, 8], [-287.6, 0], [-285, 13], [-270.4, 12.8], [-255.5, 21.6], [-248, 27]].map(([x, z]) => ({ x: x!, z: z! })), closed: () => (below ? CANDLEPIT : null), moved(x, z) { below = galleryDistance(x, z) < (below ? 0.1 : -0.8) && x < (below ? -258 : -260); } });
  return out.filter((q) => q.name.includes(only));
}

// ── The walk ────────────────────────────────────────────────────────────────────
const turnTo = (from: number, to: number): number => { const d = to - from; return d - Math.round(d / (Math.PI * 2)) * Math.PI * 2; };
export function walk(space: Space, make: Make, walker: Walker, fps = 60, each?: (n: number, cam: THREE.PerspectiveCamera, x: number, y: number, z: number, orbit: ReturnType<Make>) => void): Count {
  const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900), orbit = make(cam, SETTINGS), { world, way } = space, dt = 1 / fps, moved = space.moved;
  orbit.setWorld(world); orbit.setClosed(space.closed);
  // The very feet of the game, sixty steps a second.
  const me = createMoveState(way[0]!.x, way[0]!.z, 0, world);
  let { x, y, z } = me, next = 1, spin = 0, n = 0, time = 0, fight = 0, foe = { x: 0, z: 0 }, since = 0, steps = 0, tried = 0;
  let yaw = Math.atan2(way[1]!.x - x, way[1]!.z - z);
  orbit.snap(yaw);
  const c: Count = { pictures: 0, rock: 0, seen: 0, outside: 0, hidden: 0, near: 0, fast: 0, top: 0, pumps: 0, back: 0, ms: 0 }, booms: number[] = [], p = new THREE.Vector3(), was = { r: 0, u: 0, b: 0, yaw, y: 0 };
  let turnAt = 0, turning = 0;
  while (next < way.length && time < 900) {
    time += dt; n++;
    const to = way[next]!, d = Math.hypot(to.x - x, to.z - z), heading = Math.atan2(to.x - x, to.z - z);
    tried += dt;
    if (d < 0.35 || tried > 1.2 + d / 3) { next++; tried = 0; since++; if (walker === 'fights' && since % 2 === 0) { fight = 3.5; foe = { x: x + Math.sin(yaw) * 2.2, z: z + Math.cos(yaw) * 2.2 }; } continue; }
    let gx = to.x - x, gz = to.z - z, want = heading;
    if (fight > 0) {
      // Round the other one, to one side and back.
      fight -= dt; want = Math.atan2(foe.x - x, foe.z - z);
      const s = Math.sin(time * 1.9) > 0 ? 1 : -1; gx = Math.cos(want) * s; gz = -Math.sin(want) * s;
      if (Math.hypot(x + gx * 0.5 - foe.x, z + gz * 0.5 - foe.z) > 3) gx = gz = 0;
      tried = 0;
    }
    const long = Math.hypot(gx, gz) || 1;
    for (; steps < time * 60; steps++) stepMovement(me, { seq: steps, mx: gx / long, mz: gz / long, yaw, jump: false }, PLAYER_SPEED, world);
    ({ x, y, z } = me); moved?.(x, z);
    if (walker === 'looks') {
      // A look over the shoulder every second and a half, up to right round, and up and down.
      const k = Math.floor(time / 1.5), target = k % 3 === 0 ? 0 : Math.sin(k * 12.9898) * 3; want = heading + target;
      orbit.pitch += (0.24 + Math.sin(time * 0.7) * 0.45 - orbit.pitch) * Math.min(1, dt * 3);
    }
    // A hand on a mouse: starts, overshoots a little, corrects.
    spin += (turnTo(yaw, want) * 42 - spin * 11) * dt; spin = Math.max(-6, Math.min(6, spin)); yaw += spin * dt;
    orbit.yaw = yaw;
    const t0 = performance.now(); orbit.update(dt, x, y, z); c.ms += performance.now() - t0;
    each?.(n, cam, x, y, z, orbit);
    // ── What it looks like.
    c.pictures++;
    const e = cam.position, near = Math.tan((cam.fov * Math.PI) / 360) * cam.near;
    let rock = solid(space, e.x, e.y, e.z, 0.05, x, z);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { p.set(a * near * cam.aspect, b * near, -cam.near).applyMatrix4(cam.matrixWorld); rock ||= solid(space, p.x, p.y, p.z, 0, x, z); }
    if (rock) c.rock++;
    p.set(x, y + 1.25, z).project(cam);
    const framed = Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.98 && p.z < 1; let clear = true; const parts = Math.ceil(Math.hypot(e.x - x, e.z - z, e.y - y - 1.25) / 0.1);
    for (let i = 1; i < parts && clear; i++) { const t = i / parts; if (solid(space, x + (e.x - x) * t, y + 1.25 + (e.y - y - 1.25) * t, z + (e.z - z) * t, 0, x, z)) clear = false; }
    if (!framed) c.outside++; else if (!clear) c.hidden++; else if (orbit.distance < 0.75) c.near++; else c.seen++;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), dx = e.x - x, dz = e.z - z, r = -cy * dx + sy * dz, b = -(sy * dx + cy * dz), u = e.y - y;
    if (n > 30) {
      const v = Math.hypot(r - was.r, u - was.u, b - was.b) / dt - 5 * Math.abs(turnTo(was.yaw, yaw)) / dt;
      if (v > 9.5) c.fast++;
      c.top = Math.max(c.top, v);
    }
    was.r = r; was.u = u; was.b = b; was.yaw = yaw;
    booms.push(orbit.distance);
    // Extremes at least half a metre apart.
    const now = booms.at(-1)!;
    if (turning >= 0 && now < turnAt - 0.5) { if (turning > 0) c.pumps++; turning = -1; turnAt = now; } else if (turning <= 0 && now > turnAt + 0.5) { if (turning < 0) c.pumps++; turning = 1; turnAt = now; } else turnAt = turning > 0 ? Math.max(turnAt, now) : turning < 0 ? Math.min(turnAt, now) : turnAt || now;
  }
  c.pumps = (c.pumps / time) * 60; c.back = [...booms].sort((a, b) => a - b)[booms.length >> 1]!; c.ms /= c.pictures;
  return c;
}
/** Is this in the rock, in a wall, over the roof? The house next door does not count, it opens up. */
const g = { lo: 0, hi: 0 };
function solid(s: Space, x: number, y: number, z: number, air: number, px: number, pz: number): boolean {
  const c = s.closed(px, pz);
  if (!c) return y < s.world.height(x, z) + air;
  c.air(s.world, x, z, air, g);
  return y < g.lo || y > g.hi;
}
/** The camera of before, which asked for ceilings. */
export const asBefore = (make: (camera: THREE.PerspectiveCamera, settings: ClientSettings) => Omit<Orbit, 'setClosed'> & { setIndoors(c: ((x: number, z: number) => number) | null): void }, world: () => CollisionWorld): Make => (camera, settings) => {
  const o = make(camera, settings);
  let px = 0, pz = 0;
  const update = o.update.bind(o);
  o.update = (dt, x, y, z) => { px = x; pz = z; update(dt, x, y, z); };
  return Object.assign(o, { setClosed(ask: ((x: number, z: number) => Closed | null) | null) { o.setIndoors(ask && ((x, z) => { const c = ask(px, pz); if (!c) return Infinity; c.air(world(), x, z, 0, g); return g.lo > g.hi ? -Infinity : g.hi; })); } });
};
