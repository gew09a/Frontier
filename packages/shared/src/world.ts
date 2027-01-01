import { UNDER_M, joined, onSheet, trueX, xFor } from './caves/under.ts';
import type { WaterAt } from './continent/api.ts';
import { ROUND_OUT, isRound, topShare } from './tops.ts';

/** Static geometry both sides collide against, plus the terrain height function. */

/** A piece of something larger: where that has its middle. What stands in the way of an eye opens as a whole. */
export type Whole = readonly [x: number, z: number];
export type Collider =
  | { k: 'circle'; x: number; z: number; r: number; /** Height; low props do not block line of sight. */ h: number; tag?: string; whole?: Whole; top?: number; /** How high it stands. Said where one looks over things from above (see Floors); left out: on the ground at its place. */ y?: number }
  | { k: 'box'; x: number; z: number; hx: number; hz: number; yaw: number; h: number; tag?: string; whole?: Whole; /** Where feet may stand on it, metres above the ground it stands on. Left out: what tops.ts says about its kind. */ top?: number; y?: number };

export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }

export interface CollisionWorld {
  bounds: Bounds;
  /** Colliders that could touch a circle at (x, z) with radius r. */
  query(x: number, z: number, r: number): readonly Collider[];
  height(x: number, z: number): number;
  /** Steepest rise over run a person can walk up. Where it is set, cliffs stop feet and hills stop sight. */
  readonly climb?: number;
  /** Rise over run from which on the ground is a wall: nobody gets higher on it, whichever way he goes, and whoever stands on it slides down (see movement.ts). Asked of the land alone (`under`), never of what was laid over it. */
  readonly cliff?: number;
  /** A land where that is not so everywhere yet: the limit at this place, infinite where there is none. Asked only where the ground is steeper than `cliff`. */
  cliffAt?(x: number, z: number): number;
  /** See ZoneDef.storey. */
  readonly storey?: number;
  /** Rivers, lakes, the sea, lava. Left out: a world without any. */
  water?(x: number, z: number): WaterAt | null;
  /** The bed and the water as if nobody had laid boards over them: whoever dives swims on under a jetty or a bridge. Left out: there are none. */
  readonly under?: Beneath;
  /** Lands with caves: what a step from here to there adds to x (caves/under.ts). Nearly always nothing. */
  seam?(x0: number, z0: number, x1: number, z1: number): number;
  /** Places wide enough for height to count, with one floor over another here and there (dungeons/ground.ts). */
  readonly floors?: Floors;
  /** Somebody is being carried, and not by his own feet: where he is now. Only a world that belongs to one player has it. */
  carried?(): { readonly x: number; readonly y: number; readonly z: number } | null;
  /** Is the floor under him one that goes up or down at the moment? His feet stay on it. */
  rides?(x: number, z: number): boolean;
  /** Wind out of the floor at this place and height: how fast it takes one up, or below 0 lets one fall, m/s. */
  vents?(x: number, y: number, z: number): number | null;
  /** Wind across: how it carries whoever is in the air, m/s. */
  winds?(x: number, z: number): { readonly x: number; readonly z: number } | null;
  /** Floors that turn: what the one under this place does to whoever stands on it, m/s. Null: it stands still. */
  turns?(x: number, z: number): { readonly x: number; readonly z: number } | null;
  /** Rock: nobody gets in there, not in a jump either. The ground is a cliff there as well, for eyes. */
  rock?(x: number, z: number): boolean;
  /** At the edge of such rock: which way it is out of it, a metre long. Whoever runs along it slides, however it bends. */
  wall?(x: number, z: number): { readonly x: number; readonly z: number } | null;
  /** And where those lie: the edges of the world for whoever is below. */
  readonly deep?: Bounds;
}
/** See CollisionWorld.under. */
export interface Beneath { height(x: number, z: number): number; water(x: number, z: number): WaterAt | null }

/** One over the other. Everything but `shift` in true places. */
export interface Floors {
  /** The sheet of each tier (caves/under.ts), the ground first: 0. */
  readonly sheets: readonly number[];
  readonly bounds: readonly Bounds[];
  /** What x has to be changed by for whoever has his feet at `y` there, because he is on another tier now. Nearly always nothing. */
  shift(x: number, z: number, y: number): number;
  /** Which tiers have a floor near here, as bits. Said a little too often, never too seldom. */
  near(x: number, z: number): number;
  /** The floor of the n-th there, or -Infinity. */
  height(n: number, x: number, z: number): number;
}

/** A collision world whose geometry can change while it is in use. */
export interface MutableCollisionWorld extends CollisionWorld {
  /**
   * Replace part of the geometry: `remove` must be the very objects added earlier. Costs only the
   * cells involved. New colliders go to the end of their cells, so replacing one node's buildings
   * gives the same order, and therefore bit-identical collisions, as building everything anew.
   */
  swap(remove: readonly Collider[], add: readonly Collider[]): void;
}

/** What nobody climbs, in the vale as on the continent: 40 degrees. */
export const WALL = 0.84;

const CELL = 8;

/** Uniform-grid collider index. */
export function createCollisionWorld(bounds: Bounds, colliders: readonly Collider[], height: (x: number, z: number) => number, climb?: number, storey?: number, rest: Partial<Pick<CollisionWorld, 'water' | 'under' | 'cliff' | 'cliffAt' | 'floors' | 'deep'>> = {}): MutableCollisionWorld {
  const cells = new Map<number, Collider[]>();
  const key = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);
  const eachCell = (c: Collider, visit: (k: number) => void) => {
    const ext = c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz);
    // Pad by the largest query radius we use so a single-cell lookup is enough.
    const pad = ext + 2.5;
    for (let cx = Math.floor((c.x - pad) / CELL); cx <= Math.floor((c.x + pad) / CELL); cx++) {
      for (let cz = Math.floor((c.z - pad) / CELL); cz <= Math.floor((c.z + pad) / CELL); cz++) visit(key(cx, cz));
    }
  };
  const add = (list: readonly Collider[]) => {
    for (const c of list) eachCell(c, (k) => { const cell = cells.get(k); if (cell) cell.push(c); else cells.set(k, [c]); });
  };
  add(colliders);
  const none: Collider[] = [];
  return {
    bounds,
    height,
    ...(climb === undefined ? {} : { climb }),
    ...(storey === undefined ? {} : { storey }), ...rest,
    query: (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? none,
    swap(remove, fresh) {
      const gone = new Set(remove);
      const touched = new Set<number>();
      for (const c of remove) eachCell(c, (k) => touched.add(k));
      for (const k of touched) cells.set(k, cells.get(k)?.filter((c) => !gone.has(c)) ?? []);
      add(fresh);
    },
  };
}

const out = { x: 0, z: 0 };

/** How high the top of a thing is above its ground, or infinity: nobody gets onto that. */
const topOf = (c: Collider): number => c.top ?? c.h * ((c.tag === undefined ? undefined : topShare(c.tag)) ?? Infinity);
/** A round thing has its full height in the middle only. This is what is left of it, as a share, at so many of its radii from there. */
const roundness = (d: number): number => Math.sqrt(1 - Math.min(1, d) ** 2 / ROUND_OUT ** 2);

/** The last call of `resolveCollisions` let somebody over something: whoever moved asks `standOn` what is under their feet now. */
let steppedOver = false;
export const wentOver = (): boolean => steppedOver;

/**
 * Push a circle out of everything it overlaps. `feet`: things that end below this height are passed over (whoever
 * flies). `hold`: what has a top is no obstacle up to this height (whoever walks or jumps; see tops.ts).
 * Returns a shared object; copy the values out.
 */
export function resolveCollisions(world: CollisionWorld, x: number, z: number, r: number, feet = -Infinity, hold = -Infinity): { x: number; z: number } {
  const b = world.deep !== undefined && x > (world.bounds.maxX + world.deep.minX) / 2 ? world.deep : world.bounds;
  steppedOver = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const c of world.query(x, z, r)) {
      if (c.k === 'circle') {
        const dx = x - c.x, dz = z - c.z;
        let min = r + c.r;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min || (feet !== -Infinity && world.height(c.x, c.z) + c.h <= feet)) continue;
        if (hold !== -Infinity) {
          const top = topOf(c);
          if (top !== Infinity) {
            const free = hold - world.height(c.x, c.z);
            if (top <= free) { steppedOver = true; continue; }
            // Up its side as far as one gets: from there on it is as wide as it is at that height.
            if (isRound(c.tag) && top * roundness(1) <= free) {
              steppedOver = true;
              min = c.r * ROUND_OUT * Math.sqrt(1 - (free / top) ** 2);
              if (d2 >= min * min) continue;
            }
          }
        }
        const d = Math.sqrt(d2);
        if (d < 1e-6) { x = c.x + min; continue; }
        x = c.x + (dx / d) * min;
        z = c.z + (dz / d) * min;
      } else {
        const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
        const dx = x - c.x, dz = z - c.z;
        const lx = dx * co - dz * s;
        const lz = dx * s + dz * co;
        const qx = Math.max(-c.hx, Math.min(c.hx, lx));
        const qz = Math.max(-c.hz, Math.min(c.hz, lz));
        let nx = lx - qx, nz = lz - qz;
        const d2 = nx * nx + nz * nz;
        if (d2 >= r * r || (feet !== -Infinity && world.height(c.x, c.z) + c.h <= feet)) continue;
        if (hold !== -Infinity) {
          const top = topOf(c);
          if (top !== Infinity && world.height(c.x, c.z) + top <= hold) { steppedOver = true; continue; }
        }
        let px: number, pz: number;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          nx /= d; nz /= d;
          px = qx + nx * r; pz = qz + nz * r;
        } else {
          // Centre is inside the box: leave by the nearest face.
          const ox = c.hx - Math.abs(lx), oz = c.hz - Math.abs(lz);
          if (ox < oz) { px = Math.sign(lx || 1) * (c.hx + r); pz = lz; }
          else { px = lx; pz = Math.sign(lz || 1) * (c.hz + r); }
        }
        x = c.x + px * co + pz * s;
        z = c.z - px * s + pz * co;
      }
    }
  }
  out.x = Math.max(b.minX + r, Math.min(b.maxX - r, x));
  out.z = Math.max(b.minZ + r, Math.min(b.maxZ - r, z));
  return out;
}

/** Thinner than this nobody stands on it: a rail, a fence. */
const THIN = 0.25;
/** So much of one may be over the edge. */
const TOES = 0.15;
/** What is under somebody's feet besides the ground. One object, overwritten by every call. */
const under = { y: -Infinity, /** Both feet on it. If not, this is the way off: over the nearest edge. */ firm: true, /** A rail: either side will do. */ thin: false, offX: 0, offZ: 0 };
export type Under = Readonly<typeof under>;

/**
 * Touching is not standing on it. Whoever has been pushed out of a thing is exactly as far from it as he is wide, and whoever
 * has gone up the side of a rock as far as he gets is exactly as high as his step: there a hair decides, and a position loses more
 * than that on its way over the wire. Server and browser would go apart by a metre. One millimetre, and both say the same.
 */
export const TOUCH = 1e-3;
/** The highest top, up to `hold`, that a circle rests on here. */
export function standOn(world: CollisionWorld, x: number, z: number, r: number, hold: number): Under {
  under.y = -Infinity; under.firm = true;
  for (const c of world.query(x, z, r)) {
    const dx = x - c.x, dz = z - c.z, reach = r - TOUCH + (c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz));
    if (dx * dx + dz * dz >= reach * reach) continue;
    const top = topOf(c);
    if (top === Infinity) continue;
    if (c.k === 'circle') {
      const d = Math.sqrt(dx * dx + dz * dz), y = world.height(c.x, c.z) + (isRound(c.tag) ? top * roundness(d / c.r) : top);
      if (y > hold + TOUCH || y <= under.y) continue;
      under.y = y; under.firm = d < c.r + TOES && c.r >= THIN; under.thin = false; under.offX = d > 1e-6 ? dx / d : 1; under.offZ = d > 1e-6 ? dz / d : 0;
      continue;
    }
    const s = Math.sin(c.yaw), co = Math.cos(c.yaw), lx = dx * co - dz * s, lz = dx * s + dz * co, ox = Math.abs(lx) - c.hx, oz = Math.abs(lz) - c.hz;
    if (Math.max(0, ox) ** 2 + Math.max(0, oz) ** 2 >= (r - TOUCH) ** 2) continue;
    const y = world.height(c.x, c.z) + top;
    if (y > hold || y <= under.y) continue;
    // Off a rail one falls to the side of it, never along it.
    const side = c.hx < THIN ? true : c.hz < THIN ? false : ox > oz, sign = (side ? lx : lz) < 0 ? -1 : 1;
    under.y = y; under.thin = Math.min(c.hx, c.hz) < THIN; under.firm = !under.thin && ox < TOES && oz < TOES;
    under.offX = (side ? co : s) * sign; under.offZ = (side ? -s : co) * sign;
  }
  return under;
}

/** Whoever is over a thing that can be stood on stands on it: it is under them, and not in anybody's way. */
function isUnder(c: Collider, x: number, z: number): boolean {
  if (topOf(c) === Infinity) return false;
  const dx = x - c.x, dz = z - c.z, r = 0.3;
  if (c.k === 'circle') return dx * dx + dz * dz < (c.r + r) ** 2;
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
  return Math.abs(dx * co - dz * s) < c.hx + r && Math.abs(dx * s + dz * co) < c.hz + r;
}

/** Eyes of whoever looks, and the chest they look at. A crest has to rise this far over the line between them to hide anything. */
const EYES = 1.75, CHEST = 1.3, CREST = 0.3;
/** Does the land itself stand between two people? */
function hillBetween(world: CollisionWorld, ax: number, az: number, bx: number, bz: number, len: number): boolean {
  const ya = world.height(ax, az) + EYES, yb = world.height(bx, bz) + CHEST, n = Math.ceil(len / 1.2);
  for (let i = 1; i < n; i++) { const t = i / n; if (world.height(ax + (bx - ax) * t, az + (bz - az) * t) > ya + (yb - ya) * t + CREST) return true; }
  return false;
}

/** The middle of whoever hangs in the water, over his feet. */
const BODY = 1;
/** Does the bed, or a rock that stands on it, lie between two people of whom one at least is under water? `ya`, `yb`: how high their feet are. */
function bedBetween(world: CollisionWorld, ax: number, ya: number, az: number, bx: number, yb: number, bz: number, len: number): boolean {
  const land = world.under ?? world, a = ya + BODY, b = yb + BODY, n = Math.max(2, Math.ceil(len / 0.6));
  for (let i = 1; i < n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = a + (b - a) * t;
    if (land.height(x, z) > y + CREST) return true;
    for (const c of world.query(x, z, 0)) {
      if (c.h < 1.6 || land.height(c.x, c.z) + c.h < y || isUnder(c, ax, az) || isUnder(c, bx, bz)) continue;
      if (c.k === 'circle') { if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return true; continue; }
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
      if (Math.abs((x - c.x) * co - (z - c.z) * s) < c.hx && Math.abs((x - c.x) * s + (z - c.z) * co) < c.hz) return true;
    }
  }
  return false;
}

/** So far below a floor the line has to go before that hides anything: a crest, the edge of a bridge. */
const UNDER_IT = 0.35;
const sides: number[] = [];
/**
 * Where height counts: the straight line from the eyes of the one to the chest of the other. Hidden is whoever has a floor between
 * them (land is one, too: a line that comes out of a hill has gone into it first), or something that stands higher than the line passes.
 */
function hiddenBetween(world: CollisionWorld, floors: Floors, ax: number, ya: number, az: number, bx: number, yb: number, bz: number): boolean {
  const dx = bx - ax, dz = bz - az, from = ya + EYES, rise = yb + CHEST - from, n = Math.max(2, Math.ceil(Math.hypot(dx, dz, rise) / 0.5)), { sheets } = floors;
  sides.length = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = ax + dx * t, z = az + dz * t, y = from + rise * t, bits = floors.near(x, z);
    for (let k = 0; k < sheets.length; k++) {
      const floor = bits & (1 << k) ? floors.height(k, x, z) : -Infinity, was = sides[k] ?? 0;
      // Beside it: whoever looks past the edge of a bridge sees what is under it.
      if (floor === -Infinity) sides[k] = 0; else {
        const now = y > floor ? 1 : y < floor - UNDER_IT ? -1 : was;
        if (was !== 0 && now !== was) return true;
        sides[k] = now;
      }
      if (i === 0 || i === n || (k > 0 && !(bits & (1 << k)))) continue;
      for (const c of world.query(onSheet(x, sheets[k]!), z, 0)) {
        if (c.h < 1.6) continue;
        const foot = c.y ?? floor, sx = k ? trueX(c.x) : c.x;
        if (y > foot + c.h || y < foot - 0.5) continue;
        if (c.k === 'circle' ? (x - sx) ** 2 + (z - c.z) ** 2 >= c.r * c.r : !holds(c, x - sx, z - c.z)) continue;
        if (!isUnder(c, onSheet(ax, sheets[k]!), az) && !isUnder(c, onSheet(bx, sheets[k]!), bz)) return true;
      }
    }
  }
  return false;
}
const holds = (c: { hx: number; hz: number; yaw: number }, dx: number, dz: number): boolean => { const s = Math.sin(c.yaw), co = Math.cos(c.yaw); return Math.abs(dx * co - dz * s) < c.hx && Math.abs(dx * s + dz * co) < c.hz; };

/** The same where one of the two stands on a tower or a platform: what is lower than the line from eye to eye hides nobody. `ay`, `by`: how high their feet are. */
export function hiddenFromAbove(world: CollisionWorld, ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
  const len = Math.hypot(bx - ax, bz - az), steps = Math.ceil(len / 0.4), at = (c: Collider, x: number, z: number, more = 0): boolean => { if (c.k === 'circle') return (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + more) ** 2; const s = Math.sin(c.yaw), co = Math.cos(c.yaw); return Math.abs((x - c.x) * co - (z - c.z) * s) < c.hx + more && Math.abs((x - c.x) * s + (z - c.z) * co) < c.hz + more; };
  for (let i = 1; i < steps; i++) {
    const t = i / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t, eye = ay + 1.5 + (by - ay) * t, land = world.height(x, z); if (land > eye) return true;
    for (const c of world.query(x, z, 0)) if (c.h >= 1.6 && land + c.h > eye && at(c, x, z) && !at(c, ax, az, 0.3) && !at(c, bx, bz, 0.3)) return true;
  }
  return false;
}
/** True when a tall collider, or a hill in country that has them, sits between two points. Low props never block. */
/** `ya`, `yb`: how high the feet of the two are; given only when one of them is under water, and then hills and rocks count by their height. */
export function lineOfSightBlocked(world: CollisionWorld, ax: number, az: number, bx: number, bz: number, ya?: number, yb?: number): boolean {
  if (world.floors !== undefined) return hiddenBetween(world, world.floors, trueX(ax), ya ?? world.height(ax, az), az, trueX(bx), yb ?? world.height(bx, bz), bz);
  if (world.seam !== undefined && Math.abs(bx - ax) > UNDER_M / 2) {
    // Through the mouth of a cave: one looks from the sheet below, where the land before the mouth is there once more.
    if (!joined(ax, az, bx, bz)) return true;
    if (ax < bx) ax = xFor(bx, ax); else bx = xFor(ax, bx);
  }
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.01) return false;
  if (ya !== undefined && yb !== undefined) return bedBetween(world, ax, ya, az, bx, yb, bz, len);
  if (world.storey !== undefined && Math.abs(world.height(ax, az) - world.height(bx, bz)) > world.storey) return true;
  if (world.climb !== undefined && hillBetween(world, ax, az, bx, bz, len)) return true;
  const steps = Math.ceil(len / 0.4);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = ax + dx * t, z = az + dz * t;
    for (const c of world.query(x, z, 0)) {
      if (c.h < 1.6) continue;
      if (c.k === 'circle') {
        if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r && !isUnder(c, ax, az) && !isUnder(c, bx, bz)) return true;
      } else {
        const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
        const lx = (x - c.x) * co - (z - c.z) * s;
        const lz = (x - c.x) * s + (z - c.z) * co;
        if (Math.abs(lx) < c.hx && Math.abs(lz) < c.hz && !isUnder(c, ax, az) && !isUnder(c, bx, bz)) return true;
      }
    }
  }
  return false;
}
