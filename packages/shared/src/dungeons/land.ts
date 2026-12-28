import { theCountry } from './country.ts';
import type { Knot3, LandDef, LandForm, Pt, RoomDef } from './types.ts';

/**
 * Land under a dungeon: from what is written down about it (LandDef) to a height at every corner of a grid. Worked out once, the same on
 * both sides: only the four operations and the square root, so a browser and a server never differ by a digit.
 * docs/dungeon-ground.md
 */
export interface Land {
  readonly def: LandDef;
  /** Corners row by row from (minX, minZ), `cell` apart. */
  readonly minX: number; readonly minZ: number; readonly cell: number; readonly cols: number; readonly rows: number;
  readonly y: Float32Array;
  /** Per corner: an index into `pavings`, and into `rooms`. */
  readonly paving: Uint8Array; readonly pavings: readonly string[];
  readonly room: Uint8Array; readonly rooms: readonly RoomDef[];
  /** Per cell: 0 outside, 1 inside, 2 its edge goes through it, 3 inside, and a floor lies over all of it. */
  readonly cover: Uint8Array;
  height(x: number, z: number): number;
  inside(x: number, z: number): boolean;
}
/** Every closed line round it, land to the left of a → b seen from above with z down: the outline, and the other way round every rock left standing in it. */
export interface Side { ax: number; az: number; bx: number; bz: number; /** Out of the land, a metre long. */ nx: number; nz: number; kind: NonNullable<LandDef['edge']> }

/** Corners beyond the outline on every side: what lies under the drawing's own rock. */
const RIM = 3;

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const areaOf = (s: readonly Pt[]): number => { let a = 0; for (let i = 0; i < s.length; i++) { const [x0, z0] = s[i]!, [x1, z1] = s[(i + 1) % s.length]!; a += x0 * z1 - x1 * z0; } return a / 2; };
export function within(s: readonly Pt[], x: number, z: number): boolean {
  let odd = false;
  for (let i = 0, j = s.length - 1; i < s.length; j = i++) { const [xi, zi] = s[i]!, [xj, zj] = s[j]!; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) odd = !odd; }
  return odd;
}
/** To the nearest of its sides, however far. */
export function toOutline(s: readonly Pt[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0, j = s.length - 1; i < s.length; j = i++) best = Math.min(best, toSegment(s[j]![0], s[j]![1], s[i]![0], s[i]![1], x, z));
  return Math.sqrt(best);
}
/** How far inside of a shape, below 0 outside of it. */
export const depthOf = (s: readonly Pt[], x: number, z: number): number => (within(s, x, z) ? toOutline(s, x, z) : -toOutline(s, x, z));
/** Squared. `along`: where on it the nearest point lies, 0 to 1. */
let along = 0;
function toSegment(ax: number, az: number, bx: number, bz: number, x: number, z: number): number {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; along = l > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
  const px = x - ax - dx * along, pz = z - az - dz * along; return px * px + pz * pz;
}
/** The nearest place of a line: how far, and which height is written there. */
function onLine(line: readonly Knot3[], x: number, z: number): { d: number; y: number } {
  let best = Infinity, y = line[0]![2];
  for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!, d = toSegment(a[0], a[1], b[0], b[1], x, z); if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * along; } }
  if (line.length === 1) best = (x - line[0]![0]) ** 2 + (z - line[0]![1]) ** 2;
  return { d: Math.sqrt(best), y };
}
const knobs = (i: number, j: number, seed: number): number => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed + 1, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** -1 to 1, round between whole numbers. */
function noise(x: number, z: number, seed: number): number {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j), a = knobs(i, j, seed), b = knobs(i + 1, j, seed), c = knobs(i, j + 1, seed), d = knobs(i + 1, j + 1, seed);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}

type Box = readonly [x0: number, z0: number, x1: number, z1: number];
const boxOf = (s: readonly (readonly number[])[], pad: number): Box => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of s) { a = Math.min(a, p[0]!); b = Math.min(b, p[1]!); c = Math.max(c, p[0]!); d = Math.max(d, p[1]!); } return [a - pad, b - pad, c + pad, d + pad]; };
const EVERYWHERE: Box = [-Infinity, -Infinity, Infinity, Infinity];
function reachOf(f: LandForm): Box {
  switch (f.k) {
    case 'level': case 'slope': return boxOf(f.shape, f.bank);
    case 'way': case 'bed': return boxOf(f.line, f.wide / 2 + f.bank);
    case 'ridge': return boxOf(f.line, f.wide / 2);
    case 'heap': return [f.x - f.r, f.z - f.r, f.x + f.r, f.z + f.r];
    case 'rough': return f.shape ? boxOf(f.shape, 0) : EVERYWHERE;
    case 'rock': case 'cover': return boxOf(f.shape, 0);
  }
}
/** How much of a form is felt here: 1 on it, less over its bank, 0 beyond. A cliff has none. */
const share = (inside: boolean, d: number, bank: number): number => (inside ? 1 : bank > 0 && d < bank ? smooth(1 - d / bank) : 0);

/** What a form makes of the height that was there; `paved` says whether it is covered with what the form brings. */
let paved = false;
function shape(f: LandForm, x: number, z: number, was: number): number {
  paved = false;
  switch (f.k) {
    case 'level': case 'slope': {
      const inside = within(f.shape, x, z), k = share(inside, inside || f.bank === 0 ? 0 : toOutline(f.shape, x, z), f.bank);
      if (k === 0) return was;
      let y: number; if (f.k === 'level') y = f.y; else { const dx = f.to[0] - f.from[0], dz = f.to[1] - f.from[1], t = ((x - f.from[0]) * dx + (z - f.from[1]) * dz) / (dx * dx + dz * dz); y = f.y[0] + (f.y[1] - f.y[0]) * Math.max(0, Math.min(1, t)); }
      paved = k > 0.6; return was + (y - was) * k;
    }
    case 'way': { const { d, y } = onLine(f.line, x, z), half = f.wide / 2, k = share(d <= half, d - half, f.bank); paved = d <= half + 0.3; return was + (y - was) * k; }
    case 'bed': { const { d, y } = onLine(f.line, x, z), half = f.wide / 2; paved = d <= half; return was - y * share(d <= half, d - half, f.bank); }
    case 'heap': { const d = Math.sqrt((x - f.x) * (x - f.x) + (z - f.z) * (z - f.z)) / f.r, flat = f.flat ?? 0; if (d >= 1) return was; paved = d < 0.92; return was + f.h * (d <= flat ? 1 : smooth(1 - (d - flat) / (1 - flat))); }
    case 'ridge': { const { d, y } = onLine(f.line, x, z), u = d / (f.wide / 2); if (u >= 1) return was; paved = u < 0.85; return was + y * smooth(1 - u); }
    case 'rough': return f.shape && !within(f.shape, x, z) ? was : was + f.amp * (noise(x / f.wave, z / f.wave, f.seed ?? 0) * 0.7 + noise((x / f.wave) * 2.6, (z / f.wave) * 2.6, (f.seed ?? 0) + 7) * 0.3);
    case 'cover': paved = within(f.shape, x, z); return was;
    case 'rock': return was;
  }
}

/** The lines land ends at, all turned so that `n` looks out of it. */
export function sidesOf(def: LandDef): Side[] {
  const out: Side[] = [], ring = (s: readonly Pt[], outer: boolean, kind: (i: number) => Side['kind']): void => {
    const left = areaOf(s) > 0;
    s.forEach(([ax, az], i) => {
      const [bx, bz] = s[(i + 1) % s.length]!, l = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)); if (l < 1e-6) return;
      // Out of the shape is to the right of a → b if its area is positive, and out of the land is into the shape where that is a rock.
      const k = left === outer ? 1 : -1; out.push({ ax, az, bx, bz, nx: ((bz - az) / l) * k, nz: (-(bx - ax) / l) * k, kind: kind(i) });
    });
  };
  ring(def.outline, true, (i) => def.sides?.[i] ?? def.edge ?? 'rock');
  for (const f of def.forms) if (f.k === 'rock') ring(f.shape, false, () => f.edge ?? def.edge ?? 'rock');
  return out;
}

export function bakeLand(def: LandDef, roomOf: (id: string) => RoomDef): Land {
  const cell = def.cell ?? (def.country ? 2 : 1), [x0, z0, x1, z1] = boxOf(def.outline, RIM * cell), minX = Math.floor(x0 / cell) * cell, minZ = Math.floor(z0 / cell) * cell, cols = Math.ceil((x1 - minX) / cell) + 1, rows = Math.ceil((z1 - minZ) / cell) + 1, n = cols * rows;
  const y = new Float32Array(n).fill(def.y), paving = new Uint8Array(n), room = new Uint8Array(n), cover = new Uint8Array(n), pavings = [def.paving ?? 'earth'], rooms = [roomOf(def.room)], rocks = def.forms.flatMap((f) => (f.k === 'rock' ? [f.shape] : []));
  const nth = <T>(list: T[], v: T): number => { const i = list.indexOf(v); if (i >= 0) return i; if (list.length > 254) throw new Error(`land of ${def.room}: too many kinds`); return list.push(v) - 1; };
  const corners = ([a, b, c, d]: Box, visit: (k: number, x: number, z: number) => void): void => {
    const i0 = Math.max(0, Math.ceil((a - minX) / cell)), i1 = Math.min(cols - 1, Math.floor((c - minX) / cell)), j0 = Math.max(0, Math.ceil((b - minZ) / cell)), j1 = Math.min(rows - 1, Math.floor((d - minZ) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * cols + i, minX + i * cell, minZ + j * cell);
  };
  if (def.country) { const c = theCountry(`the land of ${def.room}`); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) y[j * cols + i] = c.height(minX + i * cell, minZ + j * cell) + def.y; }
  for (const f of def.forms) {
    if (f.k === 'rock') continue;
    const p = 'paving' in f && f.paving ? nth(pavings, f.paving) : -1;
    corners(reachOf(f), (k, x, z) => { y[k] = shape(f, x, z, y[k]!); if (paved && p >= 0) paving[k] = p; });
  }
  for (const q of def.places ?? []) { const r = nth(rooms, roomOf(q.room)); corners(boxOf(q.shape, 0), (k, x, z) => { if (within(q.shape, x, z)) room[k] = r; }); }
  const holds = (x: number, z: number): boolean => within(def.outline, x, z) && !rocks.some((r) => within(r, x, z));
  // Row by row where the lines cross it, instead of asking every cell about every side.
  for (let j = 0; j + 1 < rows; j++) {
    const z = minZ + (j + 0.5) * cell, cuts: number[] = [];
    for (const s of [def.outline, ...rocks]) for (let i = 0, q = s.length - 1; i < s.length; q = i++) { const [xi, zi] = s[i]!, [xj, zj] = s[q]!; if (zi > z !== zj > z) cuts.push(((xj - xi) * (z - zi)) / (zj - zi) + xi); }
    cuts.sort((a, b) => a - b);
    let at = 0; for (let i = 0; i + 1 < cols; i++) { const x = minX + (i + 0.5) * cell; while (at < cuts.length && cuts[at]! < x) at++; if (at % 2 === 1) cover[j * cols + i] = 1; }
  }
  for (const s of [def.outline, ...rocks]) for (let i = 0, q = s.length - 1; i < s.length; q = i++) {
    const [ax, az] = s[q]!, [bx, bz] = s[i]!, steps = Math.max(1, Math.ceil((Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az)) / cell) * 4));
    for (let t = 0; t <= steps; t++) { const u = (ax + ((bx - ax) * t) / steps - minX) / cell, v = (az + ((bz - az) * t) / steps - minZ) / cell; for (const du of [-0.02, 0.02]) for (const dv of [-0.02, 0.02]) cover[Math.floor(v + dv) * cols + Math.floor(u + du)] = 2; }
  }
  return {
    def, minX, minZ, cell, cols, rows, y, paving, pavings, room, rooms, cover,
    height(x, z) {
      const gx = Math.max(0, Math.min(cols - 1.0001, (x - minX) / cell)), gz = Math.max(0, Math.min(rows - 1.0001, (z - minZ) / cell)), c = Math.floor(gx), r = Math.floor(gz), fx = gx - c, fz = gz - r, i = r * cols + c, a = y[i]!, d = y[i + cols + 1]!;
      return fx >= fz ? a + (y[i + 1]! - a) * fx + (d - y[i + 1]!) * fz : a + (d - y[i + cols]!) * fx + (y[i + cols]! - a) * fz;
    },
    inside(x, z) {
      const i = Math.floor((x - minX) / cell), j = Math.floor((z - minZ) / cell); if (i < 0 || j < 0 || i >= cols - 1 || j >= rows - 1) return false;
      const c = cover[j * cols + i]!; return c === 2 ? holds(x, z) : c !== 0;
    },
  };
}
/** Index of the corner next to a place. */
export const cornerOf = (l: Land, x: number, z: number): number => Math.max(0, Math.min(l.rows - 1, Math.round((z - l.minZ) / l.cell))) * l.cols + Math.max(0, Math.min(l.cols - 1, Math.round((x - l.minX) / l.cell)));
