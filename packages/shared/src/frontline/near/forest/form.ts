import { cos, hypot, pow, sin } from '../../../exact.ts';
import { along, between, ease, type Form, type Knot, type Strand } from '../../../realm/giants/form.ts';
import type { Season } from '../../../realm/giants/list.ts';
import { hashString, mulberry32 } from '../../../rng.ts';

/**
 * The trees of the Giant Forest, by rule, like the giants of the first world (realm/giants/form.ts): a bundle of strands that stand on the ground like the legs of a bridge, close into one trunk and leave it again as limbs. Only that no two of these
 * are built alike: how the bundle closes, turns, parts and spreads is said by her shape, and the rest by her name. The same numbers on both sides of the wire: what one runs into (walls.ts) and what is drawn (client/src/render/frontline/near/forest).
 */
export type Shape = 'dome' | 'tower' | 'spread' | 'fork' | 'twist' | 'tiers' | 'broken' | 'arch' | 'stump';
export interface Tree { readonly id: string; readonly x: number; readonly z: number; /** The ground at her middle. */ readonly y: number; readonly thick: number; readonly high: number; readonly season: Season | 'red'; readonly shape: Shape; readonly lean: readonly [number, number]; /** Which way the road goes through between her legs, radians. */ readonly road?: number }
interface Build {
  /** How many strands, how far each goes round her on two hundred metres, how high over the ground they close (1: as most do). */ strands: readonly [number, number]; turns: number; shut: number;
  /** Between which shares of her height the limbs leave, how far they reach, how much they rise, how much their ends sink. */ leave: readonly [number, number]; reach: readonly [number, number]; rise: readonly [number, number]; sink: number;
  /** How thick the trunk still is where the last limb leaves, as a share of its foot. */ stout: number;
  /** The crown on top: how broad, how high it domes, how many heaps of leaves. */ top: readonly [wide: number, dome: number, heaps: number];
}
const BUILD: Readonly<Record<Shape, Build>> = {
  dome: { strands: [9, 11], turns: 0.34, shut: 1, leave: [0.44, 0.74], reach: [1.15, 0.6], rise: [0.8, 1.2], sink: 14, stout: 0.52, top: [1, 1, 24] },
  tower: { strands: [8, 9], turns: 0.2, shut: 0.85, leave: [0.6, 0.86], reach: [0.72, 0.42], rise: [0.5, 1.0], sink: 9, stout: 0.6, top: [0.56, 1.7, 14] },
  // As flat as a table, and broader than she is high.
  spread: { strands: [9, 11], turns: 0.5, shut: 1.05, leave: [0.5, 0.72], reach: [1.62, 1.15], rise: [0.95, 0.66], sink: 2, stout: 0.66, top: [1.1, 0.45, 20] },
  // Two trunks out of one foot, each with a crown.
  fork: { strands: [10, 11], turns: 0.16, shut: 1.1, leave: [0.58, 0.82], reach: [0.9, 0.55], rise: [0.7, 1.1], sink: 10, stout: 0.6, top: [1, 1, 20] },
  // Wrung like a cloth.
  twist: { strands: [7, 8], turns: 1.9, shut: 0.9, leave: [0.42, 0.78], reach: [1.2, 0.7], rise: [0.9, 1.1], sink: 12, stout: 0.56, top: [0.9, 1, 20] },
  // Limbs in three storeys, with air between them.
  tiers: { strands: [11, 12], turns: 0.3, shut: 0.95, leave: [0.32, 0.8], reach: [1.3, 0.72], rise: [0.34, 0.5], sink: 7, stout: 0.5, top: [0.62, 0.9, 12] },
  // A storm has taken her top, long ago.
  broken: { strands: [9, 10], turns: 0.4, shut: 1, leave: [0.46, 0.7], reach: [1.35, 0.9], rise: [0.5, 0.9], sink: 12, stout: 0.84, top: [0, 0, 0] },
  // She stands over a road.
  arch: { strands: [9, 10], turns: 0.4, shut: 1.3, leave: [0.46, 0.76], reach: [1.15, 0.62], rise: [0.8, 1.1], sink: 12, stout: 0.54, top: [1, 1, 22] },
  // What the Vhar leave.
  stump: { strands: [9, 11], turns: 0.3, shut: 0.8, leave: [1, 1], reach: [0, 0], rise: [0, 0], sink: 0, stout: 1, top: [0, 0, 0] },
};
/** Metres over the ground at which a trunk was sawn off. */
export const CUT_M = 15;
const TURN = Math.PI * 2, mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** So wide the way between the legs of an arch is, either side of the middle of the road, metres at a trunk of 56. */
const GATE_HALF = 12.5;
export interface TreeForm extends Form { readonly tree: Tree; readonly top: Build['top']; /** Which strands end in a splintered stump of a limb and bear nothing. */ readonly dead: ReadonlySet<number>; /** Where the two crowns of a fork have their middle, from hers. */ readonly heads: readonly (readonly [x: number, z: number])[] }

/** Where the elves' road goes round her (gallery.ts) her legs stand straight and have no roots: between these directions, degrees. */
const STRAIGHT: Readonly<Record<string, readonly [from: number, to: number]>> = { first: [6, 172] };
/** `toRoad`: metres to the nearest road. No root goes over one: where it would, it ends before it. */
export function treeForm(tree: Tree, ground: (x: number, z: number) => number, toRoad: (x: number, z: number) => number = () => 1e3): TreeForm {
  const { x: X, z: Z, thick, shape } = tree, b = BUILD[shape], stump = shape === 'stump', high = stump ? 300 : tree.high, k = thick / 57, v = high / 320, c = Math.min(1, pow(k, 0.72)), shut = 38 * c * b.shut, y0 = tree.y, rng = mulberry32(hashString(`forest ${tree.id}`));
  let n = b.strands[0] + Math.floor(rng() * (b.strands[1] - b.strands[0] + 1)); const start = rng() * TURN;
  let feet = Array.from({ length: n }, (_, i) => start + ((i + (rng() - 0.5) * 0.5) / n) * TURN);
  if (tree.road !== undefined) {
    // Legs to both sides of the road, and none where it goes in and out.
    const half = Math.round(n / 2); n = half * 2; const open = 0.62; feet = Array.from({ length: n }, (_, i) => { const side = i < half ? 0 : 1, j = i % half; return tree.road! + side * Math.PI + open + ((j + 0.15 + 0.7 * rng() * 0.3 + 0.1) / (half - 0.55)) * (Math.PI - 2 * open); });
  }
  const off = feet.reduce((s, a, i) => s + (a - (i / n) * TURN), 0) / n, at = (x: number, z: number): number => ground(x, z) - y0, order = Array.from({ length: n }, (_, i) => (i * 0.382 + 0.11) % 1), dead = new Set<number>();
  // A fork parts along a line, and each half goes its own way from a third of her height on.
  const split = rng() * TURN, apart = shape === 'fork' ? 46 * v : 0, heads = apart ? [1, -1].map((s) => [sin(split) * s * (apart + 12), cos(split) * s * (apart + 12)] as const) : [[0, 0] as const];
  const strands = feet.map((foot, i): Strand => {
    const place = off + (i / n) * TURN + (rng() - 0.5) * 0.14, fat = 0.9 + rng() * 0.24, turns = b.turns + (rng() - 0.5) * 0.08, wander = (rng() - 0.5) * 0.34, long = 0.84 + rng() * 0.4, half = cos(place + turns * 0.6 - split) >= 0 ? 1 : -1;
    const knots: Knot[] = [], put = (a: number, out: number, y: number, r: number): void => {
      const l = Math.max(0, y / high) ** 1.4, p = apart * ease(0.24, 0.66, y / high) * half; let x = sin(a) * out * k, z = cos(a) * out * k;
      if (tree.road !== undefined && y < 30 * k) { const s = sin(tree.road), t = cos(tree.road), ahead = x * s + z * t, side = x * t - z * s, want = (GATE_HALF + 0.9 * r) * k * (1 - ease(17, 30, y / k)); if (Math.abs(side) < want) { const d = (side < 0 ? -want : want) - side; x += d * t; z -= d * s; void ahead; } }
      knots.push({ x: X + x + tree.lean[0] * l + sin(split) * p, y: y0 + y, z: Z + z + tree.lean[1] * l + cos(split) * p, r: r * k * fat });
    };
    const g = (a: number, out: number): number => at(X + sin(a) * out * k, Z + cos(a) * out * k), D = between(foot, place), low = Math.max(-16 * c, Math.min(17 * c, g(foot, 50))), climb = (out: number, a: number, up: number): number => Math.min(g(a, out) + up * c, low + 17 * c);
    let end = 96 * long; for (let o = 54; o < end; o += 2) { const t = (o - 50) / (end - 50), w = foot + wander * ease(0, 1, t); if (toRoad(X + sin(w) * o * k, Z + cos(w) * o * k) < 6.5 + 4 * (1 - t)) { end = o - 5; break; } }
    const o2 = mix(50.5, end, 0.6), o1 = mix(50.5, end, 0.25);
    if (stump) { put(foot + wander, end, Math.min(g(foot + wander, end), low + 12 * c) - 2.4 * c, 0.9); put(foot + wander * 0.6, o2, climb(o2, foot + wander * 0.6, -0.2), 2.4); put(foot + wander * 0.25, o1, climb(o1, foot + wander * 0.25, 0.9), 3.9); put(foot, 50.5, low + 2.6 * c, 5.2); put(foot, 42, low + 5 * c, 6.2); put(foot, 33, low + 6.5 * c, 7); put(foot, 24, low + 7.5 * c, 7.4); const shutAt = knots.length; put(place, 18, low + 9 * c, 7.5); put(place, 14, low + 10 * c, 7); put(place, 10, low + 10.5 * c, 6); return { foot, place, knots, closes: shutAt, leaves: shutAt + 1 }; }
    const way = STRAIGHT[tree.id], deg = ((((foot * 180) / Math.PI) % 360) + 540) % 360 - 180; if (way && deg > way[0] && deg < way[1]) { const deep = g(foot, 30); put(foot, 30, deep - 7, 8.2); put(foot, 28.6, deep + 1, 7.9); put(foot + D * 0.15, 27.6, mix(deep + 1, shut, 0.36), 7.7); put(foot + D * 0.5, 26.2, mix(deep + 1, shut, 0.7), 8.3); } else {
    put(foot + wander, end, Math.min(g(foot + wander, end), low + 15 * c) - 2.4 * c, 0.9); put(foot + wander * 0.6, o2, climb(o2, foot + wander * 0.6, -0.1), 2.5); put(foot + wander * 0.25, o1, climb(o1, foot + wander * 0.25, 1.4), 4.2);
    put(foot, 50.5, low + 4.2 * c, 5.8); put(foot + D * 0.06, 42, mix(low + 4 * c, shut, 0.30), 6.9); put(foot + D * 0.3, 33, mix(low + 4 * c, shut, 0.70), 8.1); } put(foot + D * 0.8, 25, shut, 9.3);
    const closes = knots.length; put(place, 20.4, 1.5 * shut, 10.1);
    const rest = order[i]!, tier = shape === 'tiers' ? Math.round(rest * 2) / 2 + (rest - 0.5) * 0.06 : rest, leave = mix(b.leave[0], b.leave[1], tier) * high, wide = mix(19.6, 19.6 * b.stout * 0.9, 1), ring = (y: number): number => mix(19.6, wide, ease(0.15, 0.78, y / high)) * (apart ? 1 - 0.3 * ease(0.3, 0.6, y / high) : 1), stout = (y: number): number => mix(10.2, 10.2 * b.stout, ease(0.2, 0.8, y / high)), turn = (y: number): number => place + turns * ((y - 1.5 * shut) / 200);
    for (let y = shut + 50 * c; y < leave - 18 * v; y += shape === 'twist' ? 22 : 32) put(turn(y), ring(y), y, stout(y));
    put(turn(leave), ring(leave), leave, stout(leave)); const leaves = knots.length - 1;
    const a = turn(leave), r0 = stout(leave), y1 = leave, out0 = ring(leave);
    if (stump || (shape === 'broken' && rest > 0.42)) {
      // Snapped: it goes on for a little, torn to a point.
      dead.add(i); const t = 8 + 22 * rng(); put(a, out0 * 0.96, y1 + t * 0.6, r0 * 0.7); put(a + 0.05, out0 * 0.9, y1 + t, r0 * 0.12); return { foot, place, knots, closes, leaves };
    }
    const reach = mix(b.reach[0], b.reach[1], tier) * v / k * (0.86 + rng() * 0.28), rise = mix(b.rise[0], b.rise[1], tier) * v, sinks = mix(b.sink, 0, tier) * v, sway = (rng() - 0.5) * 0.9, b_ = apart ? split + (half > 0 ? 0 : Math.PI) : a, away = apart ? a + between(a, b_) * 0.35 : a;
    put(a + 0.02, out0 + 9 * reach, y1 + 17 * rise, r0 * 0.84); put(away + sway * 0.25, out0 + 30 * reach, y1 + 35 * rise, r0 * 0.62); put(away + sway * 0.55, out0 + 58 * reach, y1 + 49 * rise, r0 * 0.44);
    put(away + sway * 0.8, out0 + 87 * reach, y1 + 57 * rise - sinks * 0.4, r0 * 0.28); put(away + sway, out0 + 112 * reach, y1 + 60 * rise - sinks, r0 * 0.09);
    return { foot, place, knots, closes, leaves };
  });
  return { tree, top: b.top, dead, heads, giant: { id: tree.id, name: '', x: X, z: Z, thick, high, season: tree.season === 'red' ? 'copper' : tree.season, lean: tree.lean }, y: y0, strands, arms: [], runner: null };
}

/** Lower than this over the ground it is in somebody's way, and lower than that one steps over it. */
const HEAD_M = 3, KNEE_M = 0.7;
/** What of a tree one runs into: her legs and roots where they are lower than a head and higher than a knee, and the bark of whoever has no room between her legs. */
export function treeWalls(f: TreeForm, ground: (x: number, z: number) => number): { x: number; z: number; r: number; h: number }[] {
  const out: { x: number; z: number; r: number; h: number }[] = [], p: Knot = { x: 0, y: 0, z: 0, r: 0 };
  for (const s of f.strands) for (let t = 0, step = 0.05; t <= s.closes; t += step) {
    along(s, t, p); const up = p.y - ground(p.x, p.z); step = p.r > 4 ? 0.16 : 0.07; if (up - p.r > HEAD_M || up + p.r < KNEE_M) continue;
    const off = up < 0 ? -up : up > HEAD_M ? up - HEAD_M : 0, r = Math.sqrt(Math.max(0, p.r * p.r - off * off)) * 0.98; if (r >= 0.35) out.push({ x: p.x, z: p.z, r, h: Math.max(2, Math.min(40, up + p.r)) });
  }
  // What is left of a felled one is solid: nobody goes in between her legs any more.
  if (f.tree.shape === 'stump') out.push({ x: f.tree.x, z: f.tree.z, r: stumpOut(f.tree, 0) - 1, h: CUT_M });
  return out;
}
/** How far out the bark of a stump is, so many metres below the cut: she spreads towards the ground. */
export const stumpOut = (t: Tree, down: number): number => (t.thick / 57) * (30 + 10 * Math.min(1, down / 20) ** 2);
/** How far from her middle her bark is at a height, where it is thickest. */
export const treeReach = (f: TreeForm): number => Math.max(...f.strands.flatMap((s) => s.knots.map((q) => hypot(q.x - f.giant.x, q.z - f.giant.z))));
