import * as THREE from 'three';
import { DUNGEONS, ZONES, dungeonZone, groundOf, type CollisionWorld, type DungeonId, type WireDungeon } from '@frontier/shared';
import type { Closed } from '../src/contracts.ts';
import { createDungeonCollision } from '../src/game/party/dungeonCollision.ts';
import { createOrbitCamera } from '../src/render/camera.ts';
import { SOLID_INSIDE, touches } from '../src/render/closed.ts';
import { createDungeon } from '../src/render/env/dungeon/index.ts';
import { SETTINGS } from './closedWalk.ts';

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
export function drawn(meshes: readonly THREE.Mesh[]): Drawn {
  const p: number[] = [], names: string[] = [], of: number[] = [], v = new THREE.Vector3();
  for (const m of meshes) {
    m.updateMatrixWorld(true);
    const at = m.geometry.getAttribute('position'), ix = m.geometry.index!, name = names.push(m.name || 'gate') - 1;
    for (let i = 0; i < ix.count; i++) { v.fromBufferAttribute(at as THREE.BufferAttribute, ix.getX(i)).applyMatrix4(m.matrixWorld); p.push(v.x, v.y, v.z); if (i % 3 === 0) of.push(name); }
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

export interface Hall { id: DungeonId; world: CollisionWorld; closed: () => Closed | null; stone: Drawn }
/** A dungeon as it is drawn and as one bumps into it, with every gate shut or every gate open. */
export function hallOf(id: DungeonId, open: boolean): Hall {
  const def = DUNGEONS[id], env = createDungeon(dungeonZone(def)), walls = createDungeonCollision(ZONES[id]);
  const wire: WireDungeon = { id, size: 1, startedAt: 0, endedAt: null, open: open ? def.gates.map((q) => q.id) : [], used: [], bosses: {}, checkpoint: def.checkpoints[0]!.id, pools: {} };
  walls.apply(wire); env.setDungeon!(wire, () => 0);
  const list: THREE.Mesh[] = [];
  env.object.traverse((o) => { if (o instanceof THREE.Mesh && !(o instanceof THREE.BatchedMesh) && /^(floor|walls|roof):/.test(o.name)) list.push(o); });
  const middle = def.checkpoints[0]!;
  return { id, world: walls.world, closed: () => env.closed!(middle.x, middle.z), stone: drawn(list) };
}
/** Everywhere along the walls where somebody can stand: the place, and the way out of the wall. */
export function alongWalls(h: Hall, step: number): { x: number; z: number; out: number }[] {
  const g = groundOf(h.id), { minX, maxX, minZ, maxZ } = g.bounds, list: { x: number; z: number; out: number }[] = [], R = 0.45;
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

export interface Edge { places: number; pictures: number; /** From behind a wall, a floor or a roof. */ outside: number; /** The same, but only somewhere at the edge of the picture: a gap in what is built. */ gaps: number; /** Stone between him and the lens. */ hidden: number; /** One's own body gone. */ faded: number; where: string[] }
/**
 * He backs into the wall, turns right round as fast as a hand can throw the mouse, back again the other way, and looks up and down meanwhile.
 */
export function edge(h: Hall, places: readonly { x: number; z: number; out: number }[], fps = 60, aspect = 16 / 9, turns: readonly number[] = [16, -16, 7]): Edge {
  const cam = new THREE.PerspectiveCamera(58, aspect, 0.1, 900), orbit = createOrbitCamera(cam, SETTINGS), dt = 1 / fps, r: Edge = { places: places.length, pictures: 0, outside: 0, gaps: 0, hidden: 0, faded: 0, where: [] }, d = new THREE.Vector3();
  orbit.setWorld(h.world); orbit.setClosed(h.closed);
  const look = (x: number, y: number, z: number, what: string): void => {
    r.pictures++;
    const e = cam.position, up = Math.tan((cam.fov * Math.PI) / 360);
    let behind = 0, first = '', all = 0;
    for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
      const a = (i / 4) * 0.998 * up * cam.aspect, b = (j / 3) * 0.998 * up; d.set(a, b, -1).transformDirection(cam.matrixWorld);
      const s = Math.hypot(a, b, 1); all++;
      if (h.stone.hit(e.x, e.y, e.z, d.x, d.y, d.z, cam.near * s, 60) < 0) { behind++; first ||= `${h.stone.name} at ${h.stone.at.toFixed(2)} m, ray ${i},${j}`; }
    }
    const lx = e.x - x, ly = e.y - y - 1.3, lz = e.z - z, l = Math.hypot(lx, ly, lz);
    if (l > 0.01 && h.stone.hit(x, y + 1.3, z, lx / l, ly / l, lz / l, 0, l) !== 0) r.hidden++;
    if (orbit.faded > 0.5) r.faded++;
    if (behind > 0) { if (behind > 3) r.outside++; else r.gaps++; if (r.where.length < 4000) r.where.push(`${behind > 3 ? 'OUTSIDE' : 'gap'} ${behind}/${all} ${what}: he ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)} yaw ${orbit.yaw.toFixed(2)} pitch ${orbit.pitch.toFixed(2)}, lens ${e.x.toFixed(2)},${e.y.toFixed(2)},${e.z.toFixed(2)} back ${orbit.distance.toFixed(2)}: ${first}`); }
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
  const g = groundOf(h.id), n = Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.3);
  for (let i = 0; i <= n; i++) { const u = p.x + ((x - p.x) * i) / Math.max(1, n), v = p.z + ((z - p.z) * i) / Math.max(1, n); if (!g.inside(u, v)) return false; for (const c of h.world.query(u, v, 0.4)) if (touches(c, u, v, 0.4)) return false; }
  return true;
}
