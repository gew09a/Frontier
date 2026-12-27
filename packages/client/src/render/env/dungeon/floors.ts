import { type DungeonDef, type DungeonGround, type FloorPiece, type Pt } from '@frontier/shared';
import { boxOf, cut, inset, overlap, without, type Shape } from './flat.ts';
import { chance, drift, mixLay, stain, type Lay, type LitMesh } from './mesh.ts';
import { styleOf, type Style } from './styles.ts';

/**
 * Slabs, treads and mud. Whoever walks here walks on a smooth slope (see ground.ts in shared); drawn it is
 * a flight of steps whose middles lie on that slope.
 */
const RISER = 0.17;
/** Joints between slabs, and how far down their dark bed lies. */
const JOINT = 0.022, BED = 0.045;
const MOSS = '#46503a', MUD = '#3c3528', WET = '#2f342c';

export interface FloorJob { piece: FloorPiece; shape: Shape; mesh: LitMesh; room: string; style: Style }

const lay: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };

/** Which parts of each piece are really its own: later ones lie over earlier ones, but a dais does not cut into what it stands on. */
export function ownParts(floors: readonly FloorPiece[]): Shape[][] {
  return floors.map((p, i) => {
    let parts: Shape[] = [p.shape];
    for (const q of floors.slice(i + 1)) if (!(q.steps && q.y > (q.base ?? -Infinity) && q.y > p.y - 0.3)) parts = parts.flatMap((s) => without(s, q.shape));
    return parts;
  });
}

const up = (s: Shape, y: number): number[] => s.flatMap(([x, z]) => [x, y, z]);
/** Corners get less light: it does not find its way in there. */
const corner = (g: DungeonGround, x: number, z: number): number => 1 - 0.11 * ((g.inside(x + 0.6, z) ? 0 : 1) + (g.inside(x - 0.6, z) ? 0 : 1) + (g.inside(x, z + 0.6) ? 0 : 1) + (g.inside(x, z - 0.6) ? 0 : 1));

/** One slab, tread or board, cut to what is left of it. */
function slab(j: FloorJob, g: DungeonGround, s: Shape, y: number, seed: number, wear: number): void {
  const [c0, c1] = j.style.floor.c, first = s[0]!, m = drift(first[0], first[1]);
  mixLay(c0, c1, seed, 0.86 + 0.28 * chance(seed * 91, m), j.style.floor.surf, lay);
  if (j.style.floor.surf !== 'timber') stain(lay, MOSS, Math.max(0, m - 0.62) * 0.9 * wear);
  j.mesh.face(up(s, y), 0, 1, 0, lay, j.room, s.map(([x, z]) => corner(g, x, z)));
}

function paved(j: FloorJob, g: DungeonGround, parts: readonly Shape[], y: number): void {
  const size = j.style.floor.slab, boards = j.style.floor.surf === 'timber', w = boards ? size : size, d = boards ? 3.2 : size * 1.12;
  for (const part of parts) {
    const b = boxOf(part);
    // The bed shows in the joints, and where a slab is gone.
    for (let x = Math.floor(b.x0 / 4) * 4; x < b.x1; x += 4) for (let z = Math.floor(b.z0 / 4) * 4; z < b.z1; z += 4) {
      const s = overlap(part, [[x, z], [x + 4, z], [x + 4, z + 4], [x, z + 4]]);
      if (s.length) { mixLay(MUD, WET, chance(x, z), 0.8, 'earth', lay); j.mesh.face(up(s, y - BED), 0, 1, 0, lay, j.room); }
    }
    for (let i = Math.floor(b.x0 / w); i * w < b.x1; i++) {
      // Rows shifted against each other, or it would be a chessboard.
      const shift = boards ? chance(i, 3) * d : i % 2 ? d / 2 : 0;
      for (let k = Math.floor((b.z0 - shift) / d); k * d + shift < b.z1; k++) {
        const q = chance(i, k), x0 = i * w + JOINT, x1 = (i + 1) * w - JOINT, z0 = k * d + shift + JOINT, z1 = (k + 1) * d + shift - JOINT;
        const s = overlap(part, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
        if (!s.length) continue;
        // Here and there one has cracked and sunk a little, each half its own way.
        if (!boards && q > 0.955 && !j.piece.steps) {
          const nx = q > 0.98 ? 0.8 : -0.6, nz = q > 0.98 ? 0.6 : 0.8, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
          for (const side of [1, -1]) { const h = cut(s, cx + nx * side * 0.035, cz + nz * side * 0.035, nx * side, nz * side); if (h.length >= 3) slab(j, g, h, y - (side > 0 ? 0.012 : 0.03), q * (side > 0 ? 0.5 : 0.35), 1.4); }
          continue;
        }
        slab(j, g, s, y + (q - 0.7) * 0.02, q, 1);
      }
    }
  }
}

/** Soft ground: no joints, a skin of bumps. */
function muddy(j: FloorJob, g: DungeonGround, parts: readonly Shape[], y: number): void {
  const bump = (x: number, z: number): number => y + (drift(x * 1.7, z * 1.7) - 0.6) * 0.16;
  for (const part of parts) {
    const b = boxOf(part);
    for (let x = Math.floor(b.x0 / 1.4) * 1.4; x < b.x1; x += 1.4) for (let z = Math.floor(b.z0 / 1.4) * 1.4; z < b.z1; z += 1.4) {
      const s = overlap(part, [[x, z], [x + 1.4, z], [x + 1.4, z + 1.4], [x, z + 1.4]]);
      if (!s.length) continue;
      stain(mixLay('#4d4a36', '#3a3a2a', chance(x, z), 1, 'earth', lay), '#4b5a36', Math.max(0, drift(x, z) - 0.5));
      j.mesh.face(s.flatMap(([px, pz]) => [px, bump(px, pz), pz]), 0, 1, 0, lay, j.room);
    }
  }
}

/** Trodden ground, of whatever it is: the same skin in the colours of the room. */
function trodden(j: FloorJob, parts: readonly Shape[], y: number): void {
  const { c, surf } = j.style.floor, bump = (x: number, z: number): number => y + (drift(x * 1.3, z * 1.3) - 0.55) * 0.07;
  for (const part of parts) {
    const b = boxOf(part);
    for (let x = Math.floor(b.x0 / 1.6) * 1.6; x < b.x1; x += 1.6) for (let z = Math.floor(b.z0 / 1.6) * 1.6; z < b.z1; z += 1.6) {
      const s = overlap(part, [[x, z], [x + 1.6, z], [x + 1.6, z + 1.6], [x, z + 1.6]]);
      if (!s.length) continue;
      mixLay(c[0], c[1], 0.25 + 0.6 * drift(x * 0.45, z * 0.45) + 0.2 * chance(x, z), 1, surf, lay);
      j.mesh.face(s.flatMap(([px, pz]) => [px, bump(px, pz), pz]), 0, 1, 0, lay, j.room);
    }
  }
}

function riser(j: FloorJob, a: Pt, b: Pt, y0: number, y1: number, nx: number, nz: number): void {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8));
  for (let i = 0; i < n; i++) {
    const p: Pt = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], q: Pt = [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n];
    mixLay(j.style.floor.c[1], j.style.floor.c[0], chance(p[0], p[1]) * 0.6, 0.82, j.style.floor.surf, lay);
    j.mesh.face([p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y1, p[1]], nx, 0, nz, lay, j.room, [0.62, 0.62, 1, 1]);
  }
}

/** Cuts a tread into slabs a good metre long. */
function tread(j: FloorJob, g: DungeonGround, s: Shape, y: number, ux: number, uz: number): void {
  const along = s.map(([x, z]) => x * ux + z * uz), lo = Math.min(...along), hi = Math.max(...along), n = j.style.floor.slab === 0 ? 1 : Math.max(1, Math.round((hi - lo) / 1.5));
  for (let i = 0; i < n; i++) {
    const a = lo + ((hi - lo) * i) / n + (i ? 0.012 : 0), b = lo + ((hi - lo) * (i + 1)) / n - (i + 1 < n ? 0.012 : 0);
    const part = cut(cut(s, ux * a, uz * a, -ux, -uz), ux * b, uz * b, ux, uz);
    if (part.length >= 3) slab(j, g, part, y - chance(a, y, 5) * 0.018, chance(a * 3.1, y * 7.7), 1.2);
  }
}

function flight(j: FloorJob, g: DungeonGround, parts: readonly Shape[]): void {
  const { from, to, y: y1 } = j.piece.ramp!, y0 = j.piece.y, dx = to[0] - from[0], dz = to[1] - from[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, n = Math.max(1, Math.round(Math.abs(y1 - y0) / RISER)), rise = (y1 - y0) / n, run = len / n;
  for (const part of parts) for (let k = -1; k <= n; k++) {
    const a = k < 0 ? -50 : k * run, b = k < 0 ? 0 : k === n ? 50 : (k + 1) * run, y = k < 0 ? y0 : k === n ? y1 : y0 + rise * (k + 0.5);
    const s = cut(cut(part, from[0] + ux * a, from[1] + uz * a, -ux, -uz), from[0] + ux * b, from[1] + uz * b, ux, uz);
    if (s.length < 3) continue;
    tread(j, g, s, y, -uz, ux);
    // The front of this step, seen from below.
    const back = rise > 0 ? a : b, edge = s.filter(([x, z]) => Math.abs((x - from[0]) * ux + (z - from[1]) * uz - back) < 1e-3);
    if (edge.length === 2 && k >= 0 && k < n + 1) riser(j, edge[0]!, edge[1]!, y - Math.abs(rise) * (k === 0 || k === n ? 0.5 : 1) - 0.02, y, rise > 0 ? -ux : ux, rise > 0 ? -uz : uz);
  }
}

/** Raised or sunk, with steps all round. */
function terrace(j: FloorJob, g: DungeonGround, base: number): void {
  const { shape, y, steps } = j.piece, n = Math.max(1, Math.round(Math.abs(y - base) / RISER)), rise = (y - base) / n;
  let ring: Shape | null = inset(shape, 0.001);
  for (let k = 0; k < n && ring; k++) {
    const next = inset(shape, (steps! * (k + 1)) / n), h = base + rise * (k + 0.5);
    const parts = next ? without(ring, next) : [ring];
    for (const p of parts) {
      const [ax, az] = p[0]!, [bx, bz] = p[1]!, l = Math.hypot(bx - ax, bz - az) || 1;
      tread(j, g, p, h, (bx - ax) / l, (bz - az) / l);
    }
    // Going up the front of a step stands at its outer edge, going down at its inner one.
    const at: Shape | null = rise > 0 ? ring : next;
    if (at) at.forEach((a, i) => { const b = at[(i + 1) % at.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s = rise > 0 ? 1 : -1; riser(j, a, b, (rise > 0 ? h : h + rise) - Math.abs(rise) - 0.03, rise > 0 ? h : h, nx * s, nz * s); });
    ring = next;
  }
  if (ring) { if (j.piece.paving === 'mud') muddy(j, g, [ring], y); else paved(j, g, [ring], y); }
}

/** Everything one piece of floor looks like. */
export function layFloor(def: DungeonDef, g: DungeonGround, i: number, parts: readonly Shape[], mesh: LitMesh): void {
  const piece = def.floors[i]!, room = def.rooms.find((r) => r.id === piece.room)!, own = styleOf(room.style), style = piece.paving === 'plinth' ? { ...own, floor: { c: ['#7d8179', '#5f645e'] as const, surf: 'stone' as const, slab: 1.5 } } : own;
  const j: FloorJob = { piece, shape: piece.shape, mesh, room: piece.room, style };
  if (piece.ramp) flight(j, g, parts);
  else if (piece.steps) {
    const e = piece.shape[0]!, f = piece.shape[1]!, m: Pt = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2], [cx, cz] = [boxOf(piece.shape).x0 / 2 + boxOf(piece.shape).x1 / 2, boxOf(piece.shape).z0 / 2 + boxOf(piece.shape).z1 / 2], d = Math.hypot(m[0] - cx, m[1] - cz);
    terrace(j, g, piece.base ?? g.height(m[0] + ((m[0] - cx) / d) * 0.1, m[1] + ((m[1] - cz) / d) * 0.1));
  } else if (piece.paving === 'mud') muddy(j, g, parts, piece.y);
  else if (style.floor.slab === 0) trodden(j, parts, piece.y);
  else paved(j, g, parts, piece.y);
}
