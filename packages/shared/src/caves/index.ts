import type { Bounds, Collider, CollisionWorld } from '../world.ts';
import { MOUTH_REACH, knowMouths } from './under.ts';
import { CAVE_CELL, bakeCave, bakeRoom, caveFloor, caveRoof, caveWalk, holdsCave, inRock, outOfRock, type CaveSheet, type CaveShape } from './shape.ts';
import { PORCH_IN, PORCH_OUT, UNDER_M, before, behind, beside, isUnder, mouthBetween, seamShift, sheetOf, trueX, type Mouth } from './under.ts';

export * from './under.ts';
export { CAVE_CELL, bakeCave, caveFloor, caveRoof, type CaveSheet, type CaveShape, type Knot } from './shape.ts';

export type CaveZone = 'briarvale' | 'continent';
/** One cave, or one storey of one. Everything in true places; which sheet it lies on says `sheet`. docs/CAVES.md */
export interface CaveDef {
  id: string;
  name: string;
  zone: CaveZone;
  /** The place over it, by its whole name: what is down there counts as being there. */
  area?: string;
  sheet: number;
  /** Asked once, with the height of the land: a mouth has to meet the ground it opens in. */
  plan(land: (x: number, z: number) => number): CavePlan;
  /** Who and what is in it. */
  life?: CaveLife;
}
export interface CavePlan { shape: CaveShape; mouths: readonly Mouth[]; /** What stands in it, true places. */ colliders?: readonly Collider[] }
/** A place in a cave, true. */
export interface CaveSpot { x: number; z: number; yaw?: number }
/** Everybody by the name he has in the book of his region. */
export interface CaveLife {
  spawns: readonly (CaveSpot & { enemy: string; level: number; roam: number; /** Lets people pass. */ mild?: true })[];
  people?: readonly (CaveSpot & { id: string })[];
  things?: readonly (CaveSpot & { id: string })[];
}

/** One that has been worked out. */
export interface Cave { /** Where it is not looked for outside of; left out: ask its sheet. */ readonly box?: Bounds; readonly def: CaveDef; readonly sheet: CaveSheet; readonly room: Float32Array; readonly mouths: readonly Mouth[]; readonly colliders: readonly Collider[] }
export function digCave(def: CaveDef, land: (x: number, z: number) => number): Cave {
  const { shape, mouths, colliders = [] } = def.plan(land), sheet = bakeCave(shape);
  return { def, sheet, room: bakeRoom(sheet), mouths, colliders };
}
/** The same, but worked out only when somebody first asks for its floor: a land with ten caves would let everybody wait for all of them. `box` says before that where it can be at all. */
export function digLater(def: CaveDef, land: (x: number, z: number) => number): Cave {
  const { shape, mouths, colliders = [] } = def.plan(land), all = shape.arms.flat(), wide = (i: 0 | 1, by: 1 | -1): number => all.reduce((m, q) => Math[by > 0 ? 'max' : 'min'](m, q[i] + by * q[3]), -by * Infinity) + by * 8;
  let sheet: CaveSheet | null = null, room: Float32Array | null = null;
  return { def, mouths, colliders, box: { minX: wide(0, -1), maxX: wide(0, 1), minZ: wide(1, -1), maxZ: wide(1, 1) }, get sheet() { return sheet ??= bakeCave(shape); }, get room() { return room ??= bakeRoom(this.sheet); } };
}

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** So far to the side of the opening the porch reaches, metres. */
const CHEEK = 0.35;
/** The side walls of a porch: how thick, and from where to where along the way in. */
const WALL_M = 0.8, WALL_FROM = -1.4, WALL_H = 4.5;

/** Everything there is below one land: heights, walls, lines. */
export interface Underland {
  readonly caves: readonly Cave[];
  readonly mouths: readonly Mouth[];
  /** Where one stands: on the land's own sheet its height, with the porches of the caves in it; on the others the floor of a cave. */
  height(x: number, z: number): number;
  /** The cave whose box a place lies in, on its own sheet. */
  caveAt(x: number, z: number): Cave | null;
  /** Below: is there room for somebody? */
  open(x: number, z: number): boolean;
  /** How high the roof hangs. Infinity over the land. */
  roof(x: number, z: number): number;
  /** Below: in the rock. Never over the land, nor before a mouth. */
  rock(x: number, z: number): boolean;
  /** Below, at the edge of the rock: which way it is out of it, a metre long. */
  wall(x: number, z: number): { readonly x: number; readonly z: number } | null;
  /** What one bumps into near a place that belongs to a cave or to a porch. */
  query(x: number, z: number): readonly Collider[] | null;
  /** What a step adds to x. */
  seam(x0: number, z0: number, x1: number, z1: number): number;
}
/** Under less than this nobody stands. */
const STOOPS_M = 1.5;
const BUCKET = 8;
const NOTHING: readonly Collider[] = [];

export function createUnderland(caves: readonly Cave[], land: (x: number, z: number) => number): Underland {
  const mouths = caves.flatMap((c) => c.mouths), sheets = Math.max(1, ...caves.map((c) => c.def.sheet + 1)), on: Cave[][] = Array.from({ length: sheets }, (_, i) => caves.filter((c) => c.def.sheet === i));
  // Boxes round the porches: one look, and most of the land is done with.
  const near = mouths.map((m) => ({ m, r: m.half + PORCH_IN + 1.5 }));
  const inPorch = (x: number, z: number, sheet: number): Mouth | null => {
    for (let i = 0; i < near.length; i++) {
      const { m, r } = near[i]!;
      if (x - m.x > r || m.x - x > r || z - m.z > r || m.z - z > r || (sheet !== m.from && sheet !== m.to)) continue;
      const b = behind(m, x, z);
      if (b > -PORCH_OUT && b < PORCH_IN && Math.abs(beside(m, x, z)) < m.half + CHEEK) return m;
    }
    return null;
  };
  const find = (tx: number, z: number, sheet: number): Cave | null => { const list = on[sheet]; if (list) for (const c of list) if (!(c.box && (tx < c.box.minX || tx > c.box.maxX || z < c.box.minZ || z > c.box.maxZ)) && holdsCave(c.sheet, tx, z)) return c; return null; };
  const ofMouth = new Map(caves.flatMap((c) => c.mouths.map((m) => [m, c] as const)));
  /** Out in the open before one of its mouths. */
  const outside = (c: Cave, tx: number, z: number): boolean => c.mouths.some((q) => q.from === 0 && before(q, tx, z));
  const height = (x: number, z: number): number => {
    const sheet = sheetOf(x), tx = sheet === 0 ? x : x - sheet * UNDER_M, m = inPorch(tx, z, sheet);
    if (m) {
      // The ground before the opening runs over into the floor behind it, on both sheets alike.
      const c = ofMouth.get(m)!, b = behind(m, tx, z);
      if (b >= 0) return caveWalk(c.sheet, c.room, tx, z);
      const k = smooth((b + PORCH_OUT) / PORCH_OUT), g = land(tx, z);
      return g + (caveFloor(c.sheet, tx, z) - g) * k;
    }
    if (sheet === 0) return land(x, z);
    const c = find(tx, z, sheet);
    return c && !outside(c, tx, z) ? caveWalk(c.sheet, c.room, tx, z) : land(tx, z);
  };

  const cells = new Map<number, Collider[]>(), key = (cx: number, cz: number): number => (cx + 8192) * 16384 + cz + 8192;
  const file = (c: Collider): void => {
    const pad = (c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) + 2.5;
    for (let i = Math.floor((c.x - pad) / BUCKET); i <= Math.floor((c.x + pad) / BUCKET); i++) for (let j = Math.floor((c.z - pad) / BUCKET); j <= Math.floor((c.z + pad) / BUCKET); j++) { const k = key(i, j), l = cells.get(k); if (l) l.push(c); else cells.set(k, [c]); }
  };
  for (const c of caves) {
    for (const q of c.colliders) file({ ...q, x: q.x + c.def.sheet * UNDER_M });
    for (const m of c.mouths) for (const sheet of [m.from, m.to]) for (const side of [-1, 1]) {
      // Both cheeks on both sheets; on the land they reach behind the line as well, and somebody who comes over the hill finds rock there.
      const to = sheet === 0 ? PORCH_IN + 0.6 : 0.4, mid = (WALL_FROM + to) / 2, off = side * (m.half + WALL_M / 2), s = Math.sin(m.yaw), co = Math.cos(m.yaw);
      file({ k: 'box', x: m.x + s * mid + co * off + sheet * UNDER_M, z: m.z + co * mid - s * off, hx: WALL_M / 2, hz: (to - WALL_FROM) / 2, yaw: m.yaw, h: WALL_H, tag: 'cave_mouth' });
      if (sheet === 0 && side > 0) file({ k: 'box', x: m.x + s * (PORCH_IN + 0.6), z: m.z + co * (PORCH_IN + 0.6), hx: m.half + WALL_M, hz: 0.4, yaw: m.yaw, h: WALL_H, tag: 'cave_mouth' });
    }
  }
  return {
    caves, mouths, height,
    caveAt: (x, z) => (isUnder(x) ? find(trueX(x), z, sheetOf(x)) : null),
    open: (x, z) => { const c = isUnder(x) ? find(trueX(x), z, sheetOf(x)) : null; return c !== null && caveRoof(c.sheet, trueX(x), z) - caveFloor(c.sheet, trueX(x), z) > STOOPS_M; },
    roof: (x, z) => { const tx = trueX(x), c = isUnder(x) ? find(tx, z, sheetOf(x)) : null; return c ? caveRoof(c.sheet, tx, z) : Infinity; },
    rock(x, z) {
      if (!isUnder(x)) return false;
      const sheet = sheetOf(x), tx = x - sheet * UNDER_M, c = find(tx, z, sheet);
      return c !== null && !outside(c, tx, z) && inRock(c.sheet, c.room, tx, z);
    },
    wall(x, z) { const tx = trueX(x), c = isUnder(x) ? find(tx, z, sheetOf(x)) : null; return c ? outOfRock(c.sheet, c.room, tx, z) : null; },
    query: (x, z) => cells.get(key(Math.floor(x / BUCKET), Math.floor(z / BUCKET))) ?? (isUnder(x) ? NOTHING : null),
    seam: (x0, z0, x1, z1) => seamShift(mouths, x0, z0, x1, z1),
  };
}

/** The caves of a land become part of its collision world: their ground, their walls, and the lines in their mouths. */
export function joinUnderland<W extends CollisionWorld>(world: W, under: Underland): W {
  if (under.caves.length === 0) return world;
  const { height, query, water } = world;
  // Lists put together from two, remembered by both: the land hands out one and the same empty list wherever nothing stands.
  type Joined = WeakMap<readonly Collider[], WeakMap<readonly Collider[], readonly Collider[]>>;
  const above: Joined = new WeakMap(), below: Joined[] = [];
  const join = (by: Joined, a: readonly Collider[], b: readonly Collider[], make: () => readonly Collider[]): readonly Collider[] => { let m = by.get(a); if (!m) by.set(a, m = new WeakMap()); let l = m.get(b); if (!l) m.set(b, l = make()); return l; };
  knowMouths(under.mouths);
  const own = createUnderland(under.caves, (x, z) => height.call(world, x, z));
  const b = world.bounds, deep: Bounds = { minX: UNDER_M + b.minX, maxX: UNDER_M * Math.max(...under.caves.map((c) => c.def.sheet)) + b.maxX, minZ: b.minZ, maxZ: b.maxZ };
  return Object.assign(world, {
    deep, height: own.height, seam: own.seam, rock: own.rock, wall: own.wall,
    query(x: number, z: number, r: number): readonly Collider[] {
      const mine = own.query(x, z);
      if (isUnder(x)) {
        // Before a mouth the land goes on, trees and all: whoever looks out of a cave looks past them.
        const tx = trueX(x), m = own.mouths.find((q) => q.from === 0 && sheetOf(x) === q.to && behind(q, tx, z) < 1 && Math.abs(tx - q.x) < MOUTH_REACH && Math.abs(z - q.z) < MOUTH_REACH);
        if (!m) return mine ?? NOTHING;
        const theirs = query.call(world, tx, z, r), off = x - tx;
        return join(below[sheetOf(x)] ??= new WeakMap(), theirs, mine ?? NOTHING, () => [...(mine ?? NOTHING), ...theirs.filter((c) => c.tag !== 'cave_mouth').map((c) => ({ ...c, x: c.x + off }))]);
      }
      const theirs = query.call(world, x, z, r);
      return mine ? join(above, theirs, mine, () => [...theirs, ...mine]) : theirs;
    },
    ...(water ? { water: (x: number, z: number) => (isUnder(x) ? null : water.call(world, x, z)) } : {}),
  });
}
export { mouthBetween };
