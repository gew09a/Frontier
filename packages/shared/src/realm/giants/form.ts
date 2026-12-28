import { atan2, cos, hypot, pow, sin } from '../../exact.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import type { Giant } from './list.ts';

/**
 * How a giant is made, by rule. She is no post with a skin on it but a bundle: eight to eleven strands that come out of the ground far apart, stand on
 * it like the legs of a bridge, close into one trunk, turn round each other a little on the way up, and leave it again one by one as limbs. So legs,
 * the deep folds in the trunk and the limbs are one thing, and no two of her sides are alike. Everything is in metres in the world, and the same on both sides
 * of the wire: whatever is walked on or run into is worked out from here (index.ts), whatever is drawn as well (client/src/render/env/giants).
 *
 * Directions: 0 is south, a quarter turn is east, as for whoever walks: x = sin, z = cos.
 */
export interface Knot { x: number; y: number; z: number; /** Half as thick as it is there. */ r: number }
export interface Strand {
  /** Where its foot stands, and where it has its place in the trunk. */
  readonly foot: number; readonly place: number;
  /** From the tip of the root to the tip of the limb. */
  readonly knots: readonly Knot[];
  /** Which of them is the first in the closed trunk, and which the last before it leaves as a limb. */
  readonly closes: number; readonly leaves: number;
}
export interface Shelf { /** Which way one looks out: there nothing stands, and the rim is low. */ readonly view: number; readonly x: number; readonly z: number; readonly y: number; /** Half as broad as it is. */ readonly r: number; readonly turn: number }
export interface Runner {
  /** From this direction to that, and how high it lies at both ends, over the sea. */
  readonly from: number; readonly to: number; readonly low: number; readonly high: number;
  readonly shelf: Shelf;
}
export interface Form {
  readonly giant: Giant;
  /** The ground at her middle, metres over the sea. */
  readonly y: number;
  readonly strands: readonly Strand[];
  /** Boughs as thick as houses that leave the closed trunk far below the crown, reach further than anything else of her and sink again at their ends. */
  readonly arms: readonly Strand[];
  readonly runner: Runner | null;
}
/** What the rule cannot know: how her legs stand where a way goes through, and where a road goes up. Degrees. */
interface Own { legs: readonly number[]; /** Which way the boughs go, and how high over the ground they leave her. */ arms?: readonly (readonly [number, number])[]; runner?: { from: number; to: number; up: number; shelf: { at: number; out: number; r: number; view: number } } }
const OWN: Readonly<Record<string, Own>> = {
  // Two great gates: to the north-east, where one comes over the pass, and to the south-west, down into the country.
  // No bough towards the pass: from there one sees all of her, and the road going up.
  first: { legs: [28, 62, 92, 114, 168, 205, 245, 282, 352], arms: [[8, 80], [36, 64], [64, 82], [92, 70], [208, 100], [226, 102], [242, 60], [262, 102], [277, 62], [293, 103], [308, 58], [323, 76], [338, 60], [353, 78]], runner: { from: 135, to: 252, up: 26.5, shelf: { at: 279, out: 46, r: 23, view: 316 } } },
};
const RAD = Math.PI / 180, TURN = Math.PI * 2;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ease = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The way round from one direction to another, the shorter one. */
export const between = (a: number, b: number): number => { let d = (b - a) % TURN; if (d > Math.PI) d -= TURN; if (d < -Math.PI) d += TURN; return d; };

/** Half as broad as people walk on it, and from its middle to where the vine rounds off. */
export const RUNNER_HALF = 5;
/** Metres from her middle to the middle of the road, by direction. */
export function runnerOut(r: Runner, a: number): number { const t = (a - r.from) / (r.to - r.from); return 39.6 + 5.4 * ease(0.45, 1, t); }
/** How high its back lies there. It comes out of the ground, climbs evenly, and is level where it ends. */
export function runnerHigh(r: Runner, a: number): number { const t = Math.min(1, Math.max(0, (a - r.from) / (r.to - r.from))), u = Math.max(0, t - 0.86); return mix(r.low, r.high, (t - u) / 0.93 + (u - (u * u) / 0.28) / 0.93); }

export function formOf(giant: Giant, ground: (x: number, z: number) => number): Form {
  const { thick, high } = giant, k = thick / 57, v = high / 320, /** Lesser ones close further down. */ c = Math.min(1, pow(k, 0.72)), shut = 38 * c, y0 = ground(giant.x, giant.z), rng = mulberry32(hashString(`giant ${giant.id}`)), own = OWN[giant.id];
  const n = own?.legs.length ?? (thick < 24 ? 4 + Math.floor(rng() * 2) : 8 + Math.floor(rng() * 3)), start = rng() * TURN, feet = own ? own.legs.map((d) => d * RAD) : Array.from({ length: n }, (_, i) => start + ((i + (rng() - 0.5) * 0.55) / n) * TURN);
  // In the trunk they stand side by side, each as near over its own foot as the others let it.
  const off = feet.reduce((s, a, i) => s + (a - (i / n) * TURN), 0) / n;
  const at = (x: number, z: number): number => ground(x, z) - y0;
  const own_ = own?.runner, road = own_ ? { from: own_.from * RAD, to: own_.to * RAD } : null;
  const order = Array.from({ length: n }, (_, i) => ((i * 0.382 + 0.11) % 1));
  const strands = feet.map((foot, i): Strand => {
    const place = off + (i / n) * TURN + (rng() - 0.5) * 0.14, fat = 0.9 + rng() * 0.24, turns = 0.34 + (rng() - 0.5) * 0.08, wander = (rng() - 0.5) * 0.3, long = 0.86 + rng() * 0.34;
    const knots: Knot[] = [], put = (a: number, out: number, y: number, r: number): void => { const l = Math.max(0, y / high) ** 1.4; knots.push({ x: giant.x + sin(a) * out * k + giant.lean[0] * l, y: y0 + y, z: giant.z + cos(a) * out * k + giant.lean[1] * l, r: r * k * fat }); };
    const g = (a: number, out: number): number => at(giant.x + sin(a) * out * k, giant.z + cos(a) * out * k), D = between(foot, place);
    if (road && foot > road.from + 0.1 && foot < road.to) {
      // Where a road goes round her she stands straight: it lies against her shins.
      const deep = g(foot, 33);
      put(foot, 31, deep - 7, 8.4); put(foot, 29.4, deep + 1, 8.0); put(foot + D * 0.15, 28, mix(deep + 1, 38, 0.36), 7.7); put(foot + D * 0.5, 26.4, mix(deep + 1, 38, 0.7), 8.3);
    } else {
      // She stands on slopes as well: a leg goes to where the ground is, and where it meets a wall of rock it goes into it.
      const low = Math.max(-16 * c, Math.min(17 * c, g(foot, 50))), climb = (out: number, a: number, up: number): number => Math.min(g(a, out) + up * c, low + 17 * c);
      put(foot + wander, 92 * long, Math.min(g(foot + wander, 92 * long), low + 15 * c) - 2.4 * c, 0.9); put(foot + wander * 0.6, 76, climb(76, foot + wander * 0.6, -0.3), 2.3); put(foot + wander * 0.25, 62, climb(62, foot + wander * 0.25, 1.2), 4.0);
      put(foot, 50.5, low + 4.2 * c, 5.7); put(foot + D * 0.06, 42, mix(low + 4 * c, shut, 0.30), 6.9); put(foot + D * 0.3, 33, mix(low + 4 * c, shut, 0.70), 8.1);
    }
    put(foot + D * 0.8, 25, shut, 9.3);
    const closes = knots.length; put(place, 20.4, 1.5 * shut, 10.1);
    // Up the trunk, all of them turning the same way.
    const rest = order[i]!, leave = (0.40 + 0.31 * rest) * high, ring = (y: number): number => mix(19.6, 9.5, ease(0.15, 0.72, y / high)), stout = (y: number): number => mix(10.2, 5.6, ease(0.2, 0.74, y / high)), turn = (y: number): number => place + turns * ((y - 1.5 * shut) / 200);
    for (let y = shut + 50 * c; y < leave - 18 * v; y += 34) put(turn(y), ring(y), y, stout(y));
    put(turn(leave), ring(leave), leave, stout(leave)); const leaves = knots.length - 1;
    // And out. The lower ones reach furthest and sink again at their ends, the upper ones go up: so she has a broad hem and a round top.
    const reach = mix(1.30, 0.60, rest) * v / k * (0.9 + rng() * 0.2), rise = mix(0.80, 1.24, rest) * v, sinks = mix(15, 0, rest) * v, a = turn(leave), sway = (rng() - 0.5) * 0.7, r0 = stout(leave), y1 = leave;
    put(a + 0.02, ring(leave) + 9 * reach, y1 + 17 * rise, r0 * 0.84); put(a + sway * 0.25, ring(leave) + 30 * reach, y1 + 35 * rise, r0 * 0.62); put(a + sway * 0.55, ring(leave) + 58 * reach, y1 + 49 * rise, r0 * 0.44);
    put(a + sway * 0.8, ring(leave) + 87 * reach, y1 + 57 * rise - sinks * 0.4, r0 * 0.28); put(a + sway, ring(leave) + 112 * reach, y1 + 60 * rise - sinks, r0 * 0.09);
    return { foot, place, knots, closes, leaves };
  });
  let runner: Runner | null = null;
  if (own_ && road) {
    const a = own_.shelf.at * RAD, out = own_.shelf.out * k, up = y0 + own_.up, first = 39.6 * k;
    runner = { ...road, low: ground(giant.x + sin(road.from) * first, giant.z + cos(road.from) * first) - 1.4, high: up, shelf: { view: own_.shelf.view * RAD, x: giant.x + sin(a) * out, z: giant.z + cos(a) * out, y: up, r: own_.shelf.r * k, turn: a } };
  }
  const arms = (own?.arms ?? []).map(([d, up], i): Strand => {
    const a = d * RAD, sway = (rng() - 0.5) * 0.5, long = 0.92 + rng() * 0.22, sag = 10 + rng() * 12, knots: Knot[] = [];
    for (const [out, y, r, turn] of [[12, -5, 5.2, 0], [26, -1, 4.9, 0], [47, 6, 4.0, 0.1], [78, 10, 3.1, 0.35], [108, 7, 2.2, 0.65], [135, -1, 1.3, 0.9], [156, -sag, 0.35, 1.1]] as const) { const b = a + sway * turn * (i % 2 ? 1 : -1), o = out < 30 ? out : 30 + (out - 30) * long; knots.push({ x: giant.x + sin(b) * o * k, y: y0 + up + y, z: giant.z + cos(b) * o * k, r: r * k }); }
    return { foot: a, place: a, knots, closes: -1, leaves: 0 };
  });
  return { giant, y: y0, strands, arms, runner };
}

/** A strand as a smooth line: `t` from 0 at its tip to the number of its knots less one. */
export function along(s: Strand, t: number, out: Knot): Knot {
  const l = s.knots, i = Math.min(l.length - 2, Math.max(0, Math.floor(t))), f = t - i, p1 = l[i]!, p2 = l[i + 1]!, p0 = l[i - 1] ?? p1, p3 = l[i + 2] ?? p2, f2 = f * f, f3 = f2 * f, a = -0.5 * f3 + f2 - 0.5 * f, b = 1.5 * f3 - 2.5 * f2 + 1, c = -1.5 * f3 + 2 * f2 + 0.5 * f, d = 0.5 * f3 - 0.5 * f2;
  out.x = p0.x * a + p1.x * b + p2.x * c + p3.x * d; out.y = p0.y * a + p1.y * b + p2.y * c + p3.y * d; out.z = p0.z * a + p1.z * b + p2.z * c + p3.z * d; out.r = Math.max(0.1, p0.r * a + p1.r * b + p2.r * c + p3.r * d);
  return out;
}
/**
 * How far out her bark is in one direction at one height over the sea, measured from her middle; 0 where nothing of her stands in that direction. Without the ridges of the bark.
 */
export function barkOut(f: Form, a: number, y: number): number {
  const { giant } = f, ux = sin(a), uz = cos(a), p: Knot = { x: 0, y: 0, z: 0, r: 0 }, q: Knot = { x: 0, y: 0, z: 0, r: 0 }; let far = 0;
  for (const s of f.strands) {
    along(s, 0, p);
    for (let t = 0.25; t <= s.leaves; t += 0.25) {
      along(s, t, q);
      if ((p.y - y) * (q.y - y) <= 0 && q.y !== p.y) {
        const m = (y - p.y) / (q.y - p.y), x = mix(p.x, q.x, m) - giant.x, z = mix(p.z, q.z, m) - giant.z, r = mix(p.r, q.r, m), out = x * ux + z * uz, side = Math.abs(x * uz - z * ux), l = hypot(q.x - p.x, q.y - p.y, q.z - p.z), steep = Math.max(0.35, Math.abs(q.y - p.y) / (l || 1));
        if (side < r && out > -r) far = Math.max(far, out + (Math.sqrt(r * r - side * side) / steep));
      }
      p.x = q.x; p.y = q.y; p.z = q.z; p.r = q.r;
    }
  }
  return far;
}
/** In which direction from her middle something lies, counted on from `from` upwards. */
export function aroundFrom(f: Form, x: number, z: number, from: number): number { let a = atan2(x - f.giant.x, z - f.giant.z); while (a < from) a += TURN; while (a >= from + TURN) a -= TURN; return a; }
