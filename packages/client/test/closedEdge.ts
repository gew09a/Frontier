import * as THREE from 'three';
import { CAVES, CONTINENT, buildNav, navField, wayLength, wayPoint, DUNGEONS, UNDER_M, ZONES, before, behind, caveFloor, caveRoof, collisionForZone, contHeight, theMouths, underlandOf, dungeonZone, galleryDistance, groundOf, type CollisionWorld, type DungeonGround, type DungeonId, type WireDungeon } from '@frontier/shared';
import type { Closed } from '../src/contracts.ts';
import { createDungeonCollision } from '../src/game/party/dungeonCollision.ts';
import { createOrbitCamera } from '../src/render/camera.ts';
import { SOLID_INSIDE, touches } from '../src/render/closed.ts';
import { createCaves } from '../src/render/env/caves/index.ts';
import { createDungeon } from '../src/render/env/dungeon/index.ts';
import { roofsOf } from '../src/render/env/dungeon/roofs.ts';
import { SETTINGS, type Space } from './closedWalk.ts';

/**
 * Is a picture taken from outside the walls? Not asked of what the camera believes about them, but of what is drawn: rays through the
 * picture against the very triangles of floors, walls, roofs and gates. They are drawn from inside only. Whoever sees one of them from
 * behind stands where nobody should stand.
 */
export interface Drawn {
  /** The first triangle that way from `near` metres on: how far, and seen from its front (1) or from behind (-1). 0: nothing. */
  hit(x: number, y: number, z: number, dx: number, dy: number, dz: number, near: number, far: number): 0 | 1 | -1;
  readonly at: number; readonly name: string; readonly triangles: number;
}
export function drawn(meshes: readonly THREE.Mesh[], /** Leave out this triangle? */ skip: (name: string, corners: readonly number[]) => boolean = () => false): Drawn {
  const p: number[] = [], names: string[] = [], of: number[] = [], v = new THREE.Vector3();
  for (const m of meshes) {
    m.updateMatrixWorld(true);
    const at = m.geometry.getAttribute('position'), ix = m.geometry.index!, name = names.push(m.name || 'gate') - 1;
    for (let i = 0; i < ix.count; i += 3) {
      const c: number[] = [];
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(at as THREE.BufferAttribute, ix.getX(i + k)).applyMatrix4(m.matrixWorld); c.push(v.x, v.y, v.z); }
      if (!skip(m.name, c)) { p.push(...c); of.push(name); }
    }
  }
  const T = new Float64Array(p), n = T.length / 9, CELL = 1;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < T.length; i += 3) { x0 = Math.min(x0, T[i]!); x1 = Math.max(x1, T[i]!); z0 = Math.min(z0, T[i + 2]!); z1 = Math.max(z1, T[i + 2]!); }
  x0 -= 1; z0 -= 1; const cols = Math.ceil(x1 + 1 - x0), rows = Math.ceil(z1 + 1 - z0), cells: number[][] = Array.from({ length: cols * rows }, () => []);
  for (let t = 0; t < n; t++) {
    const k = t * 9, a = Math.min(T[k]!, T[k + 3]!, T[k + 6]!), b = Math.max(T[k]!, T[k + 3]!, T[k + 6]!), c = Math.min(T[k + 2]!, T[k + 5]!, T[k + 8]!), d = Math.max(T[k + 2]!, T[k + 5]!, T[k + 8]!);
    for (let i = Math.floor((a - x0) / CELL - 1e-6); i <= Math.floor((b - x0) / CELL + 1e-6); i++) for (let j = Math.floor((c - z0) / CELL - 1e-6); j <= Math.floor((d - z0) / CELL + 1e-6); j++) cells[j * cols + i]!.push(t);
  }
  let at = 0, name = '';
  return {
    get at() { return at; }, get name() { return name; }, triangles: n,
    hit(x, y, z, dx, dy, dz, near, far) {
      let i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL), best = far, side: 0 | 1 | -1 = 0;
      const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, tx = Math.abs(CELL / dx), tz = Math.abs(CELL / dz);
      let nx = ((dx > 0 ? (i + 1) * CELL : i * CELL) + x0 - x) / dx, nz = ((dz > 0 ? (j + 1) * CELL : j * CELL) + z0 - z) / dz;
      if (dx === 0) nx = Infinity; if (dz === 0) nz = Infinity;
      for (;;) {
        if (i < 0 || j < 0 || i >= cols || j >= rows) break;
        for (const t of cells[j * cols + i]!) {
          const k = t * 9, ax = T[k]!, ay = T[k + 1]!, az = T[k + 2]!, e1x = T[k + 3]! - ax, e1y = T[k + 4]! - ay, e1z = T[k + 5]! - az, e2x = T[k + 6]! - ax, e2y = T[k + 7]! - ay, e2z = T[k + 8]! - az;
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
          if (Math.abs(det) < 1e-12) continue;
          const sx = x - ax, sy = y - ay, sz = z - az, u = (sx * px + sy * py + sz * pz) / det; if (u < -1e-9 || u > 1 + 1e-9) continue;
          const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (dx * qx + dy * qy + dz * qz) / det; if (w < -1e-9 || u + w > 1 + 1e-9) continue;
          const d = (e2x * qx + e2y * qy + e2z * qz) / det;
          if (d > near && d < best) { best = d; side = det > 0 ? 1 : -1; name = names[of[t]!]!; }
        }
        const next = Math.min(nx, nz);
        if (best <= next || next > far) break;
        if (nx < nz) { i += si; nx += tx; } else { j += sj; nz += tz; }
      }
      at = best;
      return side;
    },
  };
}

export interface Hall { /** Is there floor, and from where to where at all? */ ground: Pick<DungeonGround, 'inside' | 'bounds'>; /** Can somebody stand there? */ stands?(x: number, z: number): boolean; world: CollisionWorld; closed: () => Closed | null; stone: Drawn }
/** A dungeon as it is drawn and as one bumps into it, with every gate shut or every gate open. */
export function hallOf(id: DungeonId, open: boolean): Hall {
  const def = DUNGEONS[id], env = createDungeon(dungeonZone(def)), walls = createDungeonCollision(ZONES[id]);
  const wire: WireDungeon = { id, size: 1, startedAt: 0, endedAt: null, open: open ? def.gates.map((q) => q.id) : [], used: [], bosses: {}, checkpoint: def.checkpoints[0]!.id, pools: {} };
  walls.apply(wire); env.setDungeon!(wire, () => 0);
  const list: THREE.Mesh[] = [];
  env.object.traverse((o) => { if (o instanceof THREE.Mesh && !(o instanceof THREE.BatchedMesh) && /^(floor|walls|roof):/.test(o.name)) list.push(o); });
  // And the leaves of what is shut and cannot be looked through.
  if (!open) env.object.traverse((o) => { if (o instanceof THREE.Mesh && SOLID_INSIDE.test(o.name)) list.push(o); });
  const middle = def.checkpoints[0]!, timber = roofsOf(def).filter((r) => r.kind === 'gable' || r.kind === 'flat');
  // Beams hang free in the room, and the lens may be on either side of one. Of a timbered roof only its boards count.
  const beam = (name: string, c: readonly number[]): boolean => { const roof = timber.filter((r) => name === `roof:${r.room.id}`); return roof.length > 0 && ![0, 3, 6].every((i) => c[i + 1]! >= roof[0]!.room.top - 0.01 && roof.some((r) => Math.abs(c[i + 1]! - r.height(c[i]!, c[i + 2]!)) < 0.03)); };
  return { ground: groundOf(id), world: walls.world, closed: () => env.closed!(middle.x, middle.z), stone: drawn(list, beam) };
}
/**
 * A cave as it is drawn, and the bank it goes into. The skin of the land is not among the stone: before the mouth there is no floor of a cave, and
 * whoever's lens is out there is in the open.
 */
export function caveOf(id: string): Hall {
  const under = underlandOf('continent', contHeight)!, cave = under.caves.find((c) => c.def.id === id)!, land = collisionForZone(CONTINENT), off = cave.def.sheet * UNDER_M, view = createCaves(contHeight), m = cave.mouths.find((q) => q.from === 0)!, { sheet: c } = cave;
  view.look(m.x, m.z); while (view.work(Infinity)); view.sheet = cave.def.sheet;
  const list: THREE.Mesh[] = []; view.object.traverse((o) => { if (o instanceof THREE.Mesh && o.name === 'cave:rock') list.push(o); });
  const world = { bounds: land.bounds, height: (x: number, z: number) => land.height(x + off, z), query: (x: number, z: number, r: number) => land.query(x + off, z, r).map((q) => ({ ...q, x: q.x - off })), rock: (x: number, z: number) => land.rock!(x + off, z), wall: (x: number, z: number) => land.wall!(x + off, z), ...(land.climb === undefined ? {} : { climb: land.climb }) } as CollisionWorld;
  return {
    world, closed: () => view.closed(m.x + Math.sin(m.yaw) * 6, m.z + Math.cos(m.yaw) * 6), stone: drawn(list, (_n, p) => [0, 3, 6].every((i) => p[i + 1]! > contHeight(p[i]!, p[i + 2]!) || (before(m, p[i]!, p[i + 2]!) && behind(m, p[i]!, p[i + 2]!) < -0.5))),
    ground: { bounds: { minX: c.minX, minZ: c.minZ, maxX: c.minX + (c.cols - 1) / 2, maxZ: c.minZ + (c.rows - 1) / 2 }, inside: (x: number, z: number) => before(m, x, z) || caveRoof(c, x, z) - caveFloor(c, x, z) > 0.05 },
    stands: (x, z) => !land.rock!(x + off, z),
  };
}
/** Through a cave from place to place, the nearest next, for the measuring walk (closedWalk.ts). */
export function throughCave(id: string): Space {
  const h = caveOf(id), def = CAVES.find((c) => c.id === id)!, m = def.plan(contHeight).mouths[0]!, nav = buildNav({ ...h.world, bounds: h.ground.bounds }, (x, z) => h.stands!(x, z)), way: { x: number; z: number }[] = [];
  let at = { x: m.x + Math.sin(m.yaw) * 5, z: m.z + Math.cos(m.yaw) * 5 }; way.push(at);
  const left = [...def.life?.spawns ?? [], ...def.life?.people ?? [], ...def.life?.things ?? []].map(({ x, z }) => ({ x, z }));
  while (left.length) {
    const from = navField(nav, at.x, at.z, 600); left.sort((a, b) => wayLength(from, a.x, a.z) - wayLength(from, b.x, b.z)); const f = navField(nav, left[0]!.x, left[0]!.z, 600); left.shift();
    for (let i = 0; i < 400; i++) { const p = wayPoint(f, at.x, at.z, 4); if (!p) break; at = { x: p.x, z: p.z }; way.push(at); }
  }
  return { name: `cave: ${id}`, world: h.world, closed: () => h.closed(), way };
}
/** Everywhere in a cave where somebody can stand within a step of its rock. */
export function alongRock(h: Hall, step: number): { x: number; z: number; out: number }[] {
  const { minX, maxX, minZ, maxZ } = h.ground.bounds, m = theMouths(), list: { x: number; z: number; out: number }[] = [], stands = (x: number, z: number): boolean => h.ground.inside(x, z) && h.stands!(x, z) && !blocked(h, x, z);
  for (let x = minX; x <= maxX; x += step) for (let z = minZ; z <= maxZ; z += step) {
    if (m.some((q) => before(q, x, z) || Math.hypot(q.x - x, q.z - z) < 1) || !stands(x, z)) continue;
    let sx = 0, sz = 0; for (let i = 0; i < 16; i++) { const u = Math.sin((i * Math.PI) / 8), v = Math.cos((i * Math.PI) / 8); if (!stands(x + u * 0.8, z + v * 0.8)) { sx += u; sz += v; } }
    if (sx !== 0 || sz !== 0) list.push({ x, z, out: Math.atan2(-sx, -sz) });
  }
  return list;
}
const blocked = (h: Hall, x: number, z: number): boolean => h.world.query(x, z, 0.4).some((c) => touches(c, x, z, 0.4));
/** Everywhere along the walls where somebody can stand: the place, and the way out of the wall. */
export function alongWalls(h: Hall, step: number): { x: number; z: number; out: number }[] {
  const g = h.ground, { minX, maxX, minZ, maxZ } = g.bounds, list: { x: number; z: number; out: number }[] = [], R = 0.45;
  for (let x = minX; x <= maxX; x += step) for (let z = minZ; z <= maxZ; z += step) {
    if (!g.inside(x, z)) continue;
    let shut = false, sx = 0, sz = 0;
    for (const c of h.world.query(x, z, R)) if (touches(c, x, z, R)) shut = true;
    if (shut) continue;
    for (let i = 0; i < 16; i++) { const u = Math.sin((i * Math.PI) / 8), v = Math.cos((i * Math.PI) / 8), px = x + u * 1.1, pz = z + v * 1.1; let wall = !g.inside(px, pz); if (!wall) for (const c of h.world.query(px, pz, 0.05)) if (c.tag !== undefined && SOLID_INSIDE.test(c.tag) && touches(c, px, pz, 0.05)) wall = true; if (wall) { sx += u; sz += v; } }
    if (sx !== 0 || sz !== 0) list.push({ x, z, out: Math.atan2(-sx, -sz) });
  }
  return list;
}

export interface Edge {
  places: number; pictures: number;
  /** Taken from outside: drawn stone between him and the lens, or between the lens and a corner of what it looks through, or no floor under it. */
  outside: number;
  /** Taken from inside, but something in them is seen from behind: a kerb, the end of a vault, half a pillar the lens is in. */
  backs: number;
  /** One's own body gone. */
  faded: number;
  where: string[];
}
/**
 * He backs into the wall, turns right round as fast as a hand can throw the mouse, back again the other way, and looks up and down meanwhile.
 */
export function edge(h: Hall, places: readonly { x: number; z: number; out: number }[], fps = 60, aspect = 16 / 9, turns: readonly number[] = [16, -16, 7]): Edge {
  const cam = new THREE.PerspectiveCamera(58, aspect, 0.1, 900), orbit = createOrbitCamera(cam, SETTINGS), dt = 1 / fps, r: Edge = { places: places.length, pictures: 0, outside: 0, backs: 0, faded: 0, where: [] }, d = new THREE.Vector3(), g = h.ground;
  orbit.setWorld(h.world); orbit.setClosed(h.closed);
  const between = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean => { const x = bx - ax, y = by - ay, z = bz - az, l = Math.hypot(x, y, z); return l > 1e-3 && h.stone.hit(ax, ay, az, x / l, y / l, z / l, 0, l) !== 0; };
  const look = (x: number, y: number, z: number, what: string): void => {
    r.pictures++;
    const e = cam.position, up = Math.tan((cam.fov * Math.PI) / 360);
    let why = between(x, y + 1.3, z, e.x, e.y, e.z) ? `behind ${h.stone.name}` : g.inside(e.x, e.z) ? '' : 'over no floor';
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { d.set(a * up * cam.aspect, b * up, -1).multiplyScalar(cam.near).applyMatrix4(cam.matrixWorld); if (!why && between(e.x, e.y, e.z, d.x, d.y, d.z)) why = `a corner behind ${h.stone.name}`; }
    let behind = 0;
    for (let i = -4; i <= 4; i += 2) for (let j = -3; j <= 3; j += 2) { const a = (i / 4) * 0.998 * up * cam.aspect, b = (j / 3) * 0.998 * up; d.set(a, b, -1).transformDirection(cam.matrixWorld); if (h.stone.hit(e.x, e.y, e.z, d.x, d.y, d.z, cam.near * Math.hypot(a, b, 1), 60) < 0) behind++; }
    if (behind) r.backs++;
    if (orbit.faded > 0.5) r.faded++;
    if (why) { r.outside++; if (r.where.length < 4000) r.where.push(`${why}, ${what}: he ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)} yaw ${orbit.yaw.toFixed(2)} pitch ${orbit.pitch.toFixed(2)}, lens ${e.x.toFixed(2)},${e.y.toFixed(2)},${e.z.toFixed(2)} back ${orbit.distance.toFixed(2)}`); }
  };
  let n = 0;
  for (const p of places) {
    n++;
    orbit.snap(p.out); orbit.pitch = 0.24;
    const wheel = [0, -9, 9][n % 3]!; orbit.zoom(wheel);
    // Two steps out of the wall he turns up, and goes back to it.
    for (let i = 0, m = Math.round(fps * 0.5); i <= m; i++) { const far = 1.8 * (1 - i / m), ux = p.x + Math.sin(p.out) * far, uz = p.z + Math.cos(p.out) * far, there = walks(h, p, ux, uz), x = there ? ux : p.x, z = there ? uz : p.z, y = h.world.height(x, z); orbit.update(dt, x, y, z); if (i % 2 === 0) look(x, y, z, 'backs in'); }
    const y = h.world.height(p.x, p.z);
    for (const v of turns) {
      const m = Math.ceil((Math.PI * 2 * fps) / Math.abs(v)), k0 = orbit.yaw, up0 = orbit.pitch, up1 = [-0.35, 1.35, 0.24, 0.7][(n + Math.round(v)) & 3]!;
      for (let i = 1; i <= m + 6; i++) { orbit.yaw = k0 + v * dt * Math.min(i, m); orbit.pitch = up0 + (up1 - up0) * Math.min(1, i / m); orbit.update(dt, p.x, y, p.z); look(p.x, y, p.z, `turns ${v}`); }
    }
    orbit.zoom(-wheel);
  }
  return r;
}
function walks(h: Hall, p: { x: number; z: number }, x: number, z: number): boolean {
  const g = h.ground, n = Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.3);
  for (let i = 0; i <= n; i++) { const u = p.x + ((x - p.x) * i) / Math.max(1, n), v = p.z + ((z - p.z) * i) / Math.max(1, n); if (!g.inside(u, v) || (h.stands && !h.stands(u, v))) return false; for (const c of h.world.query(u, v, 0.4)) if (touches(c, u, v, 0.4)) return false; }
  return true;
}

/** The same along the rock of the mine and of the pit before it. There it is asked of the heights: the ground is drawn from the very same ones, and the roof hangs where the camera thinks it does. */
export function edgeOfMine(s: Space, step: number, every = 1, turns: readonly number[] = [16, -16, 7]): Edge {
  const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900), orbit = createOrbitCamera(cam, SETTINGS), dt = 1 / 60, r: Edge = { places: 0, pictures: 0, outside: 0, backs: 0, faded: 0, where: [] }, q = new THREE.Vector3(), g = { lo: 0, hi: 0 }, { world } = s;
  orbit.setWorld(world); orbit.setClosed(s.closed);
  const deep = (x: number, y: number, z: number, px: number, pz: number): boolean => { const c = s.closed(px, pz); if (!c?.air) return y < world.height(x, z); c.air(world, x, z, 0, g); return y < g.lo || y > g.hi; };
  let n = 0;
  for (let x = -297; x < -250; x += step) for (let z = -10; z < 32; z += step) {
    const d = galleryDistance(x, z), slope = (u: number, v: number): number => Math.abs(world.height(x + u, z + v) - world.height(x, z));
    // Where one can stand, not further than a metre and a half from rock.
    if ((d > -0.15 && x < -256.5) || Math.max(slope(0.4, 0), slope(-0.4, 0), slope(0, 0.4), slope(0, -0.4)) > 0.7) continue;
    let sx = 0, sz = 0; for (let i = 0; i < 16; i++) { const u = Math.sin((i * Math.PI) / 8), v = Math.cos((i * Math.PI) / 8); if (world.height(x + u * 1.5, z + v * 1.5) > world.height(x, z) + 1.6) { sx += u; sz += v; } }
    if ((sx === 0 && sz === 0) || n++ % every !== 0) continue;
    r.places++;
    const out = Math.atan2(-sx, -sz), y = world.height(x, z), wheel = [0, -9, 9][n % 3]!;
    s.moved!(-200, 200); s.moved!(x, z); orbit.snap(out); orbit.pitch = 0.24; orbit.zoom(wheel);
    let yaw = out, i = 0;
    for (const v of [0, ...turns]) {
      const m = v ? Math.ceil((Math.PI * 120) / Math.abs(v)) : 20, k0 = yaw, up0 = orbit.pitch, up1 = v ? [-0.35, 1.35, 0.24, 0.7][(n + Math.round(v)) & 3]! : 0.24;
      for (i = 1; i <= m + 6; i++) {
        orbit.yaw = yaw = k0 + v * dt * Math.min(i, m); orbit.pitch = up0 + (up1 - up0) * Math.min(1, i / m); orbit.update(dt, x, y, z);
        const e = cam.position, up = Math.tan((cam.fov * Math.PI) / 360) * cam.near; let rock = deep(e.x, e.y, e.z, x, z);
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { q.set(a * up * cam.aspect, b * up, -cam.near).applyMatrix4(cam.matrixWorld); rock ||= deep(q.x, q.y, q.z, x, z); }
        r.pictures++; if (rock) { r.outside++; r.where.push(`turns ${v}: he ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)} yaw ${yaw.toFixed(2)} pitch ${orbit.pitch.toFixed(2)}, lens ${e.x.toFixed(2)},${e.y.toFixed(2)},${e.z.toFixed(2)}, ${s.closed(x, z)?.air ? 'in the mine' : 'in the pit'}`); }
        if (orbit.faded > 0.5) r.faded++;
      }
    }
    orbit.zoom(-wheel);
  }
  return r;
}
