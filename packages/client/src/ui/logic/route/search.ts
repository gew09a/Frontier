import type { Legs } from './legs.ts';

export interface Point { x: number; z: number }
/** The country in squares, as somebody sees it who wants to get somewhere: what is trodden, what is steep, wet or walled, and where he would not live long. */
export interface Ground {
  /** Metres from square to square. */ readonly cell: number;
  /** The corner with the smallest x and z, and how many squares there are each way. */ readonly x: number; readonly z: number; readonly w: number; readonly h: number;
  /** What feet have made of it: nothing, a track, a road. */ readonly feet: Uint8Array;
  /** From the middle of a trodden square to where the track really runs, in sixteenths of a metre. */ readonly aside: Int8Array;
  /** The least level of the place it lies in; 0: nobody's. */ readonly level: Uint8Array;
  /** Ground that one had better walk round: `at`: whose a square is, by a number of its own, 0: nobody's; `more`: by that number, what a metre costs more there, in eighths of a metre of road. It can change at any time (Guide.forget). */ danger?: { readonly at: Uint16Array; readonly more: Uint8Array };
  /** Roads climb along scarps here: beside one of those the arrow keeps to the middle of the road, as in a gate. Or it cuts the bend, and points up a wall. And whether feet get straight from one point to another there. */ brinks?(ax: number, az: number, bx: number, bz: number): boolean;
  /** A way as the roads on it really run, beside a scarp and round its bends (legs.ts). */ legs?: Legs; /** How high the land is there, metres. */ height?(x: number, z: number): number;
  /** What a metre costs here, in eighths of a metre of road; SHUT: nobody gets through; 0: nobody has looked yet. */ readonly price: Uint8Array;
  /** 1: a gate, an arch, a bridge. Here one keeps to the middle of the way. */ readonly narrow: Uint8Array;
  /** 1: part of a house stands in it. Two streets with a row of houses between them can touch in squares of this size. */ readonly built: Uint8Array;
  /** Nothing one would have to walk through stands between these two points. */ open(ax: number, az: number, bx: number, bz: number): boolean;
  /** A street runs from this square to the one there. Nobody builds in a street, though the straight line between the two may cut the corner of a house where it bends. */ street?(i: number, d: number): boolean;
  /** Height above the sea in tenths of a metre. */ readonly high: Int16Array;
  /** Rise a metre that feet still go up. */ readonly climb: number;
  /** Bit by bit towards +x, +x+z, +z, -x+z: a wall lies between this square and the one there; FINELY: looked at so closely that the heights of the middles say no more. Written by `survey`. */ readonly sheer?: Uint8Array;
  /** Baskets on a line: from this square one gets to that one. */ readonly rides: ReadonlyMap<number, number>;
  /** Has a look at this square and those around it, and says what this one costs. */ survey(i: number): number;
  /** Somebody wants to walk about in here: what is written down about it goes onto the sheet, a piece with every call. False: nothing is left to do. */ write(x0: number, z0: number, x1: number, z1: number): boolean;
}
export const TRACK = 1, ROAD = 2, FINELY = 16;
/** What a metre of track and of road costs; of wild ground at the least; and where one gets through only if there is no other way at all, or not at all. */
export const PRICE = [0, 9, 8] as const, WILD = 12, WORST = 250, SHUT = 255;

/** `danger.more` of what is nobody's, but in the way of everybody, wherever he is sent: a barricade of ours. */
export const BARRED = 255;
/** What a metre of that costs, in eighths of a metre of road: over it one gets only if there is no gate anywhere. */
const OVER_BARS = 4000;
/** And of a road cut into a scarp: whoever slips off it stands below it, so rather a longer way that is wide. */
const LEDGE = 12;
/** Metres that it costs to go from one leg of a hairpin straight to the other, down or up the scarp between them: any bend is shorter, and yet no road falls in two where its squares are too coarse for it. */
const HAIRPIN_M = 60;
/** So many levels above mine, and I am better off going round. What that adds on wild ground, on a track, and on a road, where people are let be. */
const TOO_STRONG = 2, THERE = [72, 56, 14] as const;
/** Squares. Nobody waits for a longer search than this, twice. */
const MOST = 150_000;
/** Metres of road that a ride in a basket is worth. */
const RIDE_M = 40;
/** So far beyond the two ends somebody may have to go round. */
const ROUND_M = 500;
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1], RIDE = 8, DONE = 128;

export interface Search {
  begin(from: Point, to: Point, level: number): void;
  /** Goes on for so many milliseconds. Null: not there yet. An empty way: there is none. */
  step(ms: number): Point[] | null;
  /** Squares the last one has looked at. */ readonly looked: number;
}

/** The cheapest way over it, wherever that is along roads and wherever across a meadow (A*). In pieces: one of three kilometres takes longer than a frame. */
export function createSearch(g: Ground): Search {
  const n = g.w * g.h, { price, high, feet, built, level: levels } = g, rise = g.climb * 10, cost = new Float32Array(n), back = new Uint8Array(n), seen = new Uint8Array(n);
  let run = 0, strict = true, sentTo = 0, goal = -1, start = -1, gx = 0, gz = 0, over = 99, looked = 0, size = 0, ends: readonly [Point, Point] = [{ x: 0, z: 0 }, { x: 0, z: 0 }], heapC = new Float32Array(4096), heapI = new Int32Array(4096);
  const of = (p: Point): number => { const i = Math.floor((p.x - g.x) / g.cell), k = Math.floor((p.z - g.z) / g.cell); return i < 0 || k < 0 || i >= g.w || k >= g.h ? -1 : k * g.w + i; };
  const push = (c: number, i: number): void => {
    if (size === heapC.length) { const c2 = new Float32Array(size * 2), i2 = new Int32Array(size * 2); c2.set(heapC); i2.set(heapI); heapC = c2; heapI = i2; }
    let k = size++; while (k > 0) { const up = (k - 1) >> 1; if (heapC[up]! <= c) break; heapC[k] = heapC[up]!; heapI[k] = heapI[up]!; k = up; } heapC[k] = c; heapI[k] = i;
  };
  const pop = (): number => {
    const top = heapI[0]!, c = heapC[--size]!, i = heapI[size]!; let k = 0;
    for (;;) { let m = k * 2 + 1; if (m >= size) break; if (m + 1 < size && heapC[m + 1]! < heapC[m]!) m++; if (heapC[m]! >= c) break; heapC[k] = heapC[m]!; heapI[k] = heapI[m]!; k = m; } heapC[k] = c; heapI[k] = i; return top;
  };
  /** Straight there on a road: never more than it costs in the end. */
  const left = (x: number, z: number): number => { const a = Math.abs(x - gx), b = Math.abs(z - gz); return (a > b ? a + b * 0.4142 : b + a * 0.4142) * g.cell; };
  const point = (i: number): Point => ({ x: g.x + ((i % g.w) + 0.5) * g.cell + g.aside[i * 2]! / 16, z: g.z + (Math.floor(i / g.w) + 0.5) * g.cell + g.aside[i * 2 + 1]! / 16 });
  /** Between two posts of a wall that stands aslant there is no gap. */
  const walled = (i: number): boolean => (price[i]! || g.survey(i)) >= WORST;
  /** From where the one track really runs to the other. */
  const free = (i: number, k: number): boolean => { const a = point(i), b = point(k); return g.open(a.x, a.z, b.x, b.z); };

  /** Between two squares beside each other: the one of them that has its bit says so for both. */
  const sheer = (i: number, k: number, d: number): boolean => g.sheer !== undefined && ((d < 4 ? g.sheer[i]! >> d : g.sheer[k]! >> (d - 4)) & 1) === 1;
  /** A worn track is no stair: where the ground has been looked at closely enough to say so, a wall is one to it as well. Only what has been paved goes up it. */
  const walls = (i: number, k: number): boolean => (feet[i] !== ROAD || feet[k] !== ROAD) && g.sheer !== undefined && (g.sheer[i]! & g.sheer[k]! & FINELY) > 0;
  /** Whether feet get off the road there, or onto it. It is cut into the slope, and seldom looked at so closely: only along a scarp, and once. */
  const off = new Map<number, boolean>(), leaves = (i: number, k: number, d: number): boolean => { const key = d < 4 ? i * 4 + d : k * 4 + d - 4; let v = off.get(key); if (v === undefined) { const a = point(i), b = point(k); off.set(key, v = g.brinks!(a.x, a.z, b.x, b.z)); } return v; };
  /** Nobody who is sent in there is led round it. */
  const dangerAt = (k: number): number => { const d = g.danger?.at[k] ?? 0; if (d === 0 || d === sentTo) return 0; const m = g.danger!.more[d]!; return m === BARRED ? OVER_BARS : m; };
  /** One square, and what one gets to from it. */
  function visit(i: number): void {
    const x = i % g.w, z = (i - x) / g.w, c = cost[i]!, here = price[i]! || g.survey(i), y = high[i]!;
    for (let d = 0; d < 8; d++) {
      const nx = x + DX[d]!, nz = z + DZ[d]!; if (nx < 0 || nz < 0 || nx >= g.w || nz >= g.h) continue;
      const k = nz * g.w + nx, old = seen[k] === run; if (old && back[k]! & DONE) continue;
      const p = price[k]! || g.survey(k), across = (d & 1) === 1, long = across ? g.cell * 1.4142 : g.cell; if (p === SHUT) continue;
      // Along a road it goes up as steeply as it likes: there are steps.
      if (p >= WILD || here >= WILD || walls(i, k)) { if (sheer(i, k, d) || (Math.abs(high[k]! - y) > rise * long && !(g.sheer && g.sheer[i]! & g.sheer[k]! & FINELY))) continue; if (across && (walled(z * g.w + nx) || walled(nz * g.w + x))) continue; }
      if (g.brinks && (feet[i] === ROAD) !== (feet[k] === ROAD) && ((g.sheer![i]! | g.sheer![k]!) & 15) !== 0 && !leaves(i, k, d)) continue;
      if (strict && (built[i] || built[k]) && i !== start && k !== goal && !g.street?.(i, d) && !free(i, k)) continue;
      const cuts = g.brinks !== undefined && feet[i] === ROAD && feet[k] === ROAD && ((g.sheer![i]! | g.sheer![k]!) & 15) !== 0 && !leaves(i, k, d);
      const e = c + (cuts ? HAIRPIN_M : 0) + ((p + (levels[k]! >= over ? THERE[feet[k] as 0]! : 0) + dangerAt(k) + (g.brinks && feet[k] === ROAD && (g.sheer![k]! & 15) !== 0 ? LEDGE : 0)) / 8) * long; if (old && e >= cost[k]!) continue;
      seen[k] = run; cost[k] = e; back[k] = d; push(e + left(nx, nz), k);
    }
    const r = g.rides.get(i); if (r === undefined || (seen[r] === run && c + RIDE_M >= cost[r]!)) return;
    seen[r] = run; cost[r] = c + RIDE_M; back[r] = RIDE; push(c + RIDE_M + left(r % g.w, Math.floor(r / g.w)), r);
  }

  function again(): void {
    if (++run === 256) { run = 1; seen.fill(0); }
    size = 0; gx = goal % g.w; gz = Math.floor(goal / g.w); cost[start] = 0; seen[start] = run; back[start] = 0; push(0, start);
  }

  return {
    get looked() { return looked; },
    begin(from, to, level) { over = level + TOO_STRONG; ends = [{ x: from.x, z: from.z }, { x: to.x, z: to.z }]; start = of(from); goal = of(to); strict = true; looked = 0; if (start < 0) goal = -1; sentTo = goal < 0 ? 0 : g.danger?.at[goal] ?? 0; if (g.danger?.more[sentTo] === BARRED) sentTo = 0; if (goal >= 0) again(); },
    step(ms) {
      if (goal < 0) return []; const [a, b] = ends, till = performance.now() + ms;
      while (g.write(Math.min(a.x, b.x) - ROUND_M, Math.min(a.z, b.z) - ROUND_M, Math.max(a.x, b.x) + ROUND_M, Math.max(a.z, b.z) + ROUND_M)) if (performance.now() > till) return null;
      while (size > 0) {
        const i = pop(); if (i === goal) break; if (back[i]! & DONE) continue; back[i] = back[i]! | DONE;
        if (++looked > MOST) break; visit(i);
        if ((looked & 31) === 0 && performance.now() > till) return null;
      }
      // Behind a wall without a gate, or in somebody's cellar: then as if there were a door somewhere.
      if (seen[goal] !== run) { if (!strict) return []; strict = false; looked = 0; again(); return null; }
      const way = [b]; let i = goal;
      while (i !== start) { const d = back[i]! & (DONE - 1); if (d === RIDE) { const to = i; for (const [p, q] of g.rides) if (q === to) { i = p; break; } } else i -= DX[d]! + DZ[d]! * g.w; if (i !== start) way.push(point(i)); }
      way.push(a); return way.reverse();
    },
  };
}
