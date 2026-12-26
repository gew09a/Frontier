import { cos, hypot, pow, sin, sq } from '../exact.ts';
import { FOOTPRINTS, type ScatterProp, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { lonePieces } from '../sense/clear.ts';
import { belongTogether, isSoft } from '../sense/clips.ts';
import { doorsOf, hasDoor } from '../sense/doors.ts';
import { isRow, leanAt } from '../sense/lean.ts';
import { VERGE } from '../sense/roads.ts';
import { Ground, doorAt, fence, halvesOf, homestead, overgrown, townYard } from '../town/furnish.ts';
import { Grid, Line, clash, cornersOf, evenly, far, from, mix, rounded, seenFrom, toRim, within, type Pt, type Quad } from '../town/shape.ts';
import { CROWNS, spanOf } from '../town/spans.ts';
import { surfaceOf, type Surface } from '../town/surface.ts';
import { furlongs } from '../town/town.ts';
import { plant } from '../town/trees.ts';
import type { Market, Patch, Path, Placed, Plot, Street, Strip, Town, TownInput, TownLand } from '../town/types.ts';
import { brookAt } from './brook.ts';
import { VALE_OPEN, VALE_PLANTED, VALE_STRUCTURES } from './built.ts';
import { ERRANDS, WATCH_ROUNDS } from './day.ts';
import { nookSpots } from './nooks.ts';
import { VALE_GUARDS, VALE_KEEPERS, VALE_PEOPLE, VALE_RESPAWNS, VALE_VILLAGERS } from './people.ts';
import { valeLand } from './relief.ts';
import { VALE_STRAW } from './straw.ts';
import { TOWN, VALE_ROADS, lakeAt, townDistance, valeRoadDistance } from './terrain.ts';

/**
 * The villages of Briarvale stood before there were rules for villages, and their houses stay where they are: people are looked for there. So
 * here the rules (town/) work the other way round. A house is given, and round it grows what belongs to a house: a yard of
 * trodden earth down to the lane, a croft behind it as far as the neighbour allows, hurdles, dung, wood, and the paths that feet have
 * made from every door to the lane and to the well. Nothing is put where somebody stands, walks, wakes up or finds something.
 */
interface Place {
  id: string; x: number; z: number; r: number; stage: 4 | 5; /** Where everybody goes several times a day, and how wide the ground is trodden there. */ well: Pt & { r: number };
  /** Lanes and paths that have to find their way between houses that did not wait for them, and what beasts are driven along: half their width, and where they go. */
  ways?: readonly (readonly [kind: 'lane' | 'path' | 'drive', half: number, ...points: (readonly [x: number, z: number])[]])[];
}
/** The square of Larkwell, half its side, and how far one is from the fountain as squares measure it: this one has corners, and lies a little askew. */
export const SQUARE = 17.5;
export function squareDistance(x: number, z: number): number { const dx = x - TOWN.x, dz = z - TOWN.z, u = Math.abs(dx * 0.985 + dz * 0.174), v = Math.abs(dz * 0.985 - dx * 0.174); return pow(pow(u, 5) + pow(v * 0.94, 5), 0.2); }
/** Where Sowhollow comes from when it comes (server vale/pieces/stampede.ts), as far as the road: a dozen boars side by side. Nobody builds a wall across it twice. */
export const BOAR_TRACK: readonly (readonly [x: number, z: number])[] = [[-236, 262], [-223, 251], [-188, 231], [-161, 216], [-150, 207], [-149, 195], [-146, 182], [-134, 168], [-112, 147], [-98, 128]];
const PLACES: readonly Place[] = [
  {
    id: 'larkwell', x: TOWN.x, z: TOWN.z, r: 92, stage: 5, well: { x: -12.4, z: 124.9, r: 3 },
    // The Close, all the way round behind the guildhall; and on either side of Gate Street where one squeezes through to those who live behind it; and the way the plough goes, round the wall to the open field.
    ways: [['lane', 1.25, [-11.6, 133], [-12.6, 141], [-13, 148], [-8, 154], [2, 155.4], [13, 154.9], [21, 153.9], [27.6, 154.4]], ['path', 0.7, [-9.2, 107.4], [-9.6, 103], [-12.5, 100], [-14.4, 93], [-19.6, 88.4], [-24, 90.4]], ['path', 0.7, [10, 107.6], [12.8, 102], [13.1, 96.4], [16.8, 94.4], [22.6, 92.8]], ['path', 0.75, [53, 119.6], [52.6, 127], [53.4, 134], [57.4, 146], [57.6, 153], [51.4, 168], [41.6, 181]]],
  },
  { id: 'goldmeadow', stage: 4, x: -138, z: 168, r: 98, well: { x: -157, z: 188, r: 8 }, ways: [['drive', 3.4, ...BOAR_TRACK]] },
  { id: 'stillmere', stage: 4, x: 170, z: 66, r: 66, well: { x: 170, z: 70, r: 5 } },
];
/** Where people live and have a garden, and where they only work and leave everything lying about. */
const HOME: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'longhouse', 'townhouse', 'fine_house']), WORK: ReadonlySet<StructureKind> = new Set<StructureKind>(['barn', 'stables', 'storehouse', 'warehouse', 'harbour_house', 'windmill', 'inn', 'store', 'smithy', 'armory', 'watch_house', 'guildhall']);
/** Tall, narrow, shoulder to shoulder: no hurdle before the door, and behind it forty paces of somebody's life. */
const TOWNLY: ReadonlySet<StructureKind> = new Set<StructureKind>(['townhouse', 'fine_house']);
/** What a yard may close round, and what gives way to it: a fence laid by hand, and a bed for show. */
const LOOSE: ReadonlySet<StructureKind> = new Set<StructureKind>(['barrels', 'crates', 'log_pile', 'haystack', 'hay_cover', 'bench', 'lamp_post', 'cart', 'tavern_table', 'signpost', 'campfire', 'harvest_wagon', 'horse_line', 'well', 'fish_rack', 'net_rack']), YIELDS: ReadonlySet<StructureKind> = new Set<StructureKind>(['garden', 'fence']);

/** Nobody has less room than before: whoever stands somewhere, goes on an errand, wakes up or searches there. */
export const keptSpots = (): readonly (Pt & { r: number })[] => [
  ...Object.values(VALE_PEOPLE).map((p) => ({ x: p.x, z: p.z, r: 1.7 })), ...VALE_KEEPERS.map((p) => ({ x: p.x, z: p.z, r: 1.7 })), ...[...VALE_GUARDS, ...VALE_VILLAGERS, ...ERRANDS].map((p) => ({ x: p.x, z: p.z, r: 1.3 })), ...VALE_RESPAWNS.map((p) => ({ x: p.x, z: p.z, r: 2.4 })), ...VALE_STRAW.map((p) => ({ x: p.x, z: p.z, r: 4 })),
  ...WATCH_ROUNDS.flatMap((l) => l.flatMap(([x, z], i) => { const n = l[(i + 1) % l.length]!; return evenly([{ x, z }, { x: n[0], z: n[1] }], 1.5).map((p) => ({ ...p, r: 1.1 })); })), /* what one finds by going into a house lies inside it */ ...nookSpots().filter((n) => n.r < 10).map((n) => ({ x: n.x, z: n.z, r: n.r + 0.6 })),
];

/** Two that were dug last week, beside the field where they fell. The picture alone knows them (client vale/dressing), so it has to be said here. */
const GRAVES: readonly (Pt & { r: number })[] = [{ x: -126.2, z: 135.7, r: 2.9 }];
const wet = (x: number, z: number): boolean => lakeAt(x, z) < 1.05 || brookAt(x, z).d < 4.2;
const LAND: TownLand = { height: valeLand, wet, roads: [] };
const boxOf = (s: Structure, grow = 0): Quad => cornersOf({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) }, grow);

/** Nobody digs there, and nothing lies there for long: a bank or the foot of a rock. */
const steep = (q: Pt): boolean => Math.max(Math.abs(valeLand(q.x + 1, q.z) - valeLand(q.x - 1, q.z)), Math.abs(valeLand(q.x, q.z + 1) - valeLand(q.x, q.z - 1))) > 2;
/** Whose ground it is: that of the place it is nearest to, for its size. */
const placeOf = (q: Pt): Place | undefined => PLACES.map((p) => ({ p, d: far(p, q) / p.r })).filter((o) => o.d < 1).sort((a, b) => a.d - b.d)[0]?.p;
const lineOf = (points: readonly (readonly [number, number])[]): Pt[] => evenly(rounded(points.map(([x, z]) => ({ x, z })), 2), 1.5);
/** How far from everything one walks and drives on there: the land's roads, and the ways between the houses. */
function wayTo(p: Place): (q: Pt) => number { const ways = (p.ways ?? []).map(([, half, ...pts]) => ({ half, line: new Line(lineOf(pts)) })); return (q) => ways.reduce((d, w) => Math.min(d, w.line.near(q).d - w.half), p.stage >= 5 ? Math.min(valeRoadDistance(q.x, q.z), squareDistance(q.x, q.z) - SQUARE) : valeRoadDistance(q.x, q.z)); }

/** As much land as there is round a house, taken a step at a time by all of them in turn, so that nobody gets everything. */
interface Claim { s: Structure; home: boolean; yaw: number; hx: number; hz: number; left: number; right: number; front: number; back: number; most: { side: number; front: number; back: number }; shut: Set<string> }
const quadOf = (c: Claim): Quad => [from(c.s, -c.left, c.front), from(c.s, c.right, c.front), from(c.s, c.right, -c.back), from(c.s, -c.left, -c.back)].map(({ x, z }) => ({ x, z })) as unknown as Quad;
function claims(p: Place): Claim[] {
  const near = VALE_STRUCTURES.filter((s) => far(s, p) < p.r + 24), houses = near.filter((s) => (HOME.has(s.kind) || WORK.has(s.kind)) && placeOf(s) === p), edge = wayTo(p), solid = near.filter((s) => !LOOSE.has(s.kind) && !YIELDS.has(s.kind) && FOOTPRINTS[s.kind].k !== 'none' || s.kind === 'field').map((s) => ({ s, q: boxOf(s) }));
  const all = houses.map((s): Claim => { const { hx, hz } = halvesOf(s.kind, s.s), home = HOME.has(s.kind); return { s, home, yaw: s.yaw, hx, hz, left: hx + 0.25, right: hx + 0.25, front: hz + 0.5, back: hz + 0.4, most: TOWNLY.has(s.kind) ? { side: hx + 1, front: hz + 5, back: hz + 24 } : home ? { side: hx + 5.4, front: hz + 9, back: hz + 21 } : { side: hx + (p.stage >= 5 ? 1.6 : 3.4), front: hz + 7, back: hz + 2.2 }, shut: new Set() }; });
  const free = (c: Claim, q: Pt): boolean => edge(q) > 0.25 && !wet(q.x, q.z) && !steep(q) && !solid.some((o) => o.s !== c.s && Math.abs(o.s.x - q.x) < 14 && Math.abs(o.s.z - q.z) < 14 && toRim(o.q, q) < 0.55) && !all.some((o) => o !== c && far(o.s, q) < 40 && (() => { const [u, v] = seenFrom(o.s, q); return u > -o.left - 0.3 && u < o.right + 0.3 && v > -o.back - 0.3 && v < o.front + 0.3; })());
  const STEP = 0.8;
  for (let go = true; go;) {
    go = false;
    for (const c of all) for (const way of ['front', 'left', 'right', 'back'] as const) {
      if (c.shut.has(way)) continue; const next = { ...c, [way]: c[way] + STEP }, most = way === 'left' || way === 'right' ? c.most.side : c.most[way];
      if (next[way] > most) { c.shut.add(way); continue; }
      const q = quadOf(next), [a, b] = way === 'front' ? [q[0], q[1]] : way === 'right' ? [q[1], q[2]] : way === 'back' ? [q[2], q[3]] : [q[3], q[0]], n = Math.max(2, Math.ceil(far(a, b) / 0.9));
      if (Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)).every((o) => free(c, o))) { c[way] = next[way]; go = true; } else c.shut.add(way);
    }
  }
  return all;
}

/** Nobody has drawn a street with a string: a step to one side of the line, a step to the other, and at its ends where it was. */
function strayed(points: readonly Pt[], r: () => number): Pt[] { const line = new Line(points), a = r() * 6.28; return points.map((q, i) => { const s = line.at[i]!, d = line.dir(s, 4), k = 0.75 * sin(s * 0.13 + a) * Math.min(1, s / 8, (line.length - s) / 8); return { x: q.x + d.uz * k, z: q.z - d.ux * k }; }); }

/** What it fills as it is drawn, and as one bumps into it. */
/** One goes in at their door, however small it is: the yard before it has to be as level as the floor. */
const FLOORED = /house|hut|tent/;
const drawnBox = (s: Structure): Quad => { const b = spanOf(s.kind), k = FOOTPRINTS[s.kind].k === 'box' ? 1 : s.s, c = from(s, ((b[0] + b[1]) / 2) * s.s, ((b[2] + b[3]) / 2) * k); return cornersOf({ ...c, yaw: s.yaw, hx: ((b[1] - b[0]) / 2) * s.s, hz: ((b[3] - b[2]) / 2) * k }); };
const highOf = (s: Structure): number => { const f = FOOTPRINTS[s.kind]; return f.k === 'none' ? 0.8 : f.h * (f.k === 'circle' ? s.s : 1); };
/** Under the eaves there is room for a barrel. */
const EAVES = 1.9, BUSH = 1.66, TOLD = 0.2, TOUCH = 0.05;
/** Boards, slabs, seats: nothing grows up through them. */
const BOARDS = /table|market|well$|fountain|bench|cart|crates|barrels|boat|campfire|step|tent|cover|dock/;
/**
 * The last look round, with the questions the checks ask of everything (sense/). A bush is cut back until it touches neither wall nor road; what runs
 * into something, stands in the way or would hang in the air on this slope is taken away again; and of a wall no single piece is left over.
 */
function lookRound(here: readonly Structure[], mine: readonly Placed[], trees: readonly ScatterProp[]): { small: Placed[]; trees: ScatterProp[] } {
  const near = new Grid<Structure>(12), kept: Placed[] = [], file = (s: Structure): void => near.round(s, s, Math.max(...spanOf(s.kind).map(Math.abs)) * 1.5 + 1), foot = (s: Structure): Quad => boxOf(s); for (const s of here) file(s);
  const fits = (s: Placed): Placed | null => {
    const about = near.at(s.x, s.z).filter((o) => o !== s);
    if (s.kind === 'garden_bush') { const d = about.reduce((m, o) => (highOf(o) > EAVES || BOARDS.test(o.kind) ? Math.min(m, toRim(foot(o), s)) : m), 99), most = Math.min((d + TOLD) / BUSH, (valeRoadDistance(s.x, s.z) - VERGE - 0.05) / BUSH); return most < 0.36 ? null : most < s.s ? { ...s, s: most } : s; }
    const box = drawnBox(s), tall = highOf(s) > EAVES;
    if (steep(s)) return null;
    if (isSoft(s.kind)) return about.some((o) => highOf(o) > EAVES && clash(box, foot(o), -TOLD)) ? null : s;
    for (let i = 0; i < 4; i++) for (const t of [0, 0.5]) { const q = mix(box[i]!, box[(i + 1) % 4]!, t); if (valeRoadDistance(q.x, q.z) < VERGE) return null; }
    if (about.some((o) => !isSoft(o.kind) && !belongTogether(s.kind, o.kind) && clash(box, tall || highOf(o) <= EAVES || /* its thatch comes down to one's knees */ o.kind === 'byre' ? drawnBox(o) : foot(o), -TOUCH))) return null;
    // How uneven is the ground under it, against the plane that fits it best? What is level by itself takes up the fall with its base.
    const [u0, u1, v0, v1] = spanOf(s.kind), w = s.s * 0.85, d = FOOTPRINTS[s.kind].k === 'box' ? 0.85 : w, seat = leanAt(s.x, s.z, s.yaw, u0 * w, u1 * w, v0 * d, v1 * d, isRow(s.kind) ? 0.9 : FLOORED.test(s.kind) ? 0 : 0.4, valeLand, FLOORED.test(s.kind) ? 0 : 0.28), hs = [...box, mix(box[0], box[1], 0.5), mix(box[2], box[3], 0.5)].map((q) => { const [u, v] = seenFrom(s, q); return seat.y + u * seat.right + v * seat.front - valeLand(q.x, q.z); });
    return Math.max(...hs) > 0.13 ? null : s;
  };
  for (const s of mine) { const t = fits(s); if (t) { kept.push(t); file(t); } }
  // One piece gone may leave another alone.
  for (let again = true; again;) { const alone = new Set<Structure>(lonePieces([...here, ...kept])), n = kept.length; for (let i = kept.length - 1; i >= 0; i--) if (alone.has(kept[i]!)) kept.splice(i, 1); again = kept.length < n; }
  const grown = trees.flatMap((t): ScatterProp[] => { const r = CROWNS[t.kind]; if (r === undefined) return [t]; const d = near.at(t.x, t.z).reduce((m, o) => (highOf(o) > EAVES ? Math.min(m, toRim(drawnBox(o), t)) : m), 99), most = (d - TOUCH) / r; return most >= t.s ? [t] : most < t.s * 0.6 ? [] : [{ ...t, r: (t.r * most) / t.s, h: (t.h * most) / t.s, s: most }]; });
  return { small: kept, trees: grown };
}

export interface Village { readonly town: Town; /** What was laid by hand and has made way. */ readonly gone: readonly Structure[] }
function dress(p: Place): Village {
  const input: TownInput = { id: `vale:${p.id}`, x: p.x, z: p.z, yaw: 0, stage: p.stage, most: p.stage, style: { front: 'low_wall', side: 'wattle' }, wanted: [], wall: null };
  const edge = wayTo(p), g = new Ground(LAND, edge, false), all = claims(p), quads = all.map(quadOf), here = VALE_STRUCTURES.filter((s) => far(s, p) < p.r + 40), gone = here.filter((s) => YIELDS.has(s.kind) && quads.some((q, i) => all[i]!.home && toRim(q, s) < 0.8));
  for (const s of here) if (!gone.includes(s)) g.block({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) });
  for (const t of VALE_PLANTED) if (far(t, p) < p.r + 40) { const h = isSoft(t.kind) ? 1.5 : 0.6; g.block({ x: t.x, z: t.z, yaw: 0, hx: h, hz: h }); }
  for (const k of [...keptSpots(), ...GRAVES]) if (far(k, p) < p.r + 40) g.keep(k.x, k.z, k.r);
  const { open } = doorsOf(here.filter((s) => hasDoor(s.kind)), VALE_KEEPERS), plots: Plot[] = [], stood = all.map((c, i) => {
    const q = quads[i]!, m = mix(q[0], q[1], 0.5), plot: Plot = { id: i, quad: q, address: 'lane', x: m.x, z: m.z, yaw: c.yaw, w: c.left + c.right, d: c.front + c.back, from: 3, seed: hashString(`${p.id} ${c.s.kind} ${Math.round(c.s.x)} ${Math.round(c.s.z)}`), use: c.home ? 'house' : 'yard', kind: null, street: 0 };
    plots.push(plot); const [u, out] = seenFrom(plot, c.s), door = from(c.s, doorAt(c.s.kind, c.s.seed, c.s.s), c.hz + 1.05), [du, dout] = seenFrom(plot, door);
    g.keep(door.x, door.z, open.has(c.s) ? 1.6 : 1.1); return { c, plot, h: { u, v: -out, turn: 0, hx: c.hx, hz: c.hz, door, du, dv: -dout } };
  });
  // ── From every door to the lane, and to where the water is ──
  const lanes = [...VALE_ROADS.map((r) => new Line(evenly(r.points.map((q) => ({ x: q.x, z: q.z })), 2))), ...(p.ways ?? []).map(([, , ...pts]) => new Line(lineOf(pts)))], trodden: Path[] = [], r = mulberry32(hashString(`${p.id} feet`));
  const tread = (a: Pt, b: Pt, half: number): void => { const l = far(a, b); if (l < 2.2) return; const k = (r() - 0.5) * 0.24, c = mix(a, b, 0.5); trodden.push({ points: [a, mix(a, { x: c.x + (b.z - a.z) * k, z: c.z - (b.x - a.x) * k }, 0.62), { x: c.x + (b.z - a.z) * k, z: c.z - (b.x - a.x) * k }, b], half, laid: false }); for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) { const q = mix(a, b, t), o = { x: q.x + (b.z - a.z) * k * 4 * t * (1 - t), z: q.z - (b.x - a.x) * k * 4 * t * (1 - t) }; g.keep(o.x, o.z, half + 0.25); } };
  const clearWay = (a: Pt, b: Pt): boolean => !here.some((s) => FOOTPRINTS[s.kind].k !== 'none' && !gone.includes(s) && Array.from({ length: 12 }, (_, i) => mix(a, b, (i + 1) / 13)).some((q) => Math.abs(q.x - s.x) < 14 && Math.abs(q.z - s.z) < 14 && toRim(boxOf(s), q) < 0.4));
  for (const { c, h } of stood) {
    const to = lanes.map((l) => { const n = l.near(h.door), q = l.on(n.s); return { q: { x: q.x, z: q.z }, d: n.d }; }).sort((a, b) => a.d - b.d)[0]!, over = edge(h.door), end = mix(h.door, to.q, Math.min(1, (over + 0.5) / Math.max(1, to.d)));
    // As far as the edge of the lane; in town a few slabs, but not where the street with its stones comes up to the door anyway.
    if (over < 30 && clearWay(h.door, end)) { if (p.stage < 5 || over >= 7) tread(h.door, end, 0.62); else if (!TOWNLY.has(c.s.kind) && over > 1.6) trodden.push({ points: [h.door, end], half: 0.6, laid: true }); }
    if (p.stage < 5 && far(h.door, p.well) < 32 && clearWay(h.door, p.well)) tread(h.door, mix(p.well, h.door, Math.min(0.5, 2 / Math.max(2, far(h.door, p.well)))), 0.5);
  }
  if (p.stage < 5) g.patches.push({ x: p.well.x, z: p.well.z, yaw: 0.4, hx: p.well.r, hz: p.well.r * 0.8, of: 'mud' });
  // ── What is done round each of them ──
  for (const { c, plot, h } of stood) {
    const back = c.front + c.hz, end = Math.min(plot.d - 1, back + 1.6), q = mulberry32(plot.seed + 5);
    // One comes in where the door is; if the house has its front on the lane, right before it.
    if (TOWNLY.has(c.s.kind)) {
      g.patches.push({ ...from(plot, 0, -(c.front - c.hz) / 2), yaw: plot.yaw, hx: plot.w / 2, hz: (c.front - c.hz) / 2 + 0.3, of: 'yard' });
      townYard(g, plot, back); continue;
    }
    if (c.home) {
      // The cow stands beside the house, where there is room for her and the ground is level enough.
      const flat = (u: number, v: number): boolean => { const hs = [[-2, -3], [2, -3], [2, 3], [-2, 3]].map(([a, b]) => { const q = from(plot, u + a!, -(v + b!)); return valeLand(q.x, q.z); }); return Math.max(...hs) - Math.min(...hs) < 0.9; }, eaves = spanOf(c.s.kind), barn = spanOf('byre');
      const byre = ([[1, 0], [-1, 0], [1, 1], [-1, 1]] as const).map(([k, behind]): [number, number, number] => [k * (plot.w / 2 - 3), h.v + behind * (c.hz + barn[1] + 1.4), (-k * Math.PI) / 2]).find(([u, v]) => (Math.abs(u - h.u) > eaves[1] * c.s.s + barn[3] - 0.1 || v - h.v > -eaves[2] + barn[1] - 0.1) && v + barn[1] < plot.d && flat(u, v)) ?? null;
      homestead(g, plot, input, h, end, Math.max(-plot.w / 2 + 1.7, Math.min(plot.w / 2 - 1.7, h.du)), byre); continue;
    }
    g.patches.push({ ...from(plot, 0, -(c.front - c.hz) / 2), yaw: plot.yaw, hx: plot.w / 2 - 0.2, hz: Math.max(1, (c.front - c.hz) / 2) + 0.4, of: p.stage >= 5 ? 'yard' : 'mud' });
    const strew = (kinds: readonly StructureKind[], n: number): void => { for (let i = 0; i < 26 && n > 0; i++) { const b = from(plot, (q() - 0.5) * (plot.w - 1.6), -(0.9 + q() * (plot.d - 1.8))); if (g.put(kinds[Math.floor(q() * kinds.length)]!, b.x, b.z, plot.yaw + (q() < 0.6 ? 0 : q() * 6.28), { seed: Math.floor(q() * 1e6), gap: 0.2 })) n--; } };
    strew(({ barn: ['haystack', 'cart', 'sack_heap', 'dung_heap', 'trough'], stables: ['dung_heap', 'trough', 'haystack', 'horse_line'], windmill: ['sack_heap', 'hand_cart', 'sack_heap'], harbour_house: ['net_rack', 'barrels', 'crates', 'rain_barrel'], warehouse: ['crates', 'barrels', 'sack_heap', 'hand_cart'] } as Partial<Record<StructureKind, readonly StructureKind[]>>)[c.s.kind] ?? ['sack_heap', 'barrels', 'rain_barrel', 'hand_cart'], 3);
  }
  // ── Nobody shows a lane a bare wall ──
  // Wood under the eaves, a barrel at the corner, what the shop has no room for: whatever people lean against the back of a house where others go by.
  const walls = [...stood.map(({ c, plot }) => ({ ...c, seed: plot.seed })), ...here.filter((s) => s.kind === 'gable_house').map((s) => ({ s, home: true, yaw: s.yaw, ...halvesOf(s.kind, s.s), seed: hashString(`${Math.round(s.x)} ${Math.round(s.z)}`) }))];
  /** Between two houses that stand close, nothing: whoever goes in there has to come out again. */
  const past = (wall: Pt & { yaw: number }, u: number, h: { hx: number; hz: number }): boolean => g.free({ ...from(wall, u, h.hz * 2 + 0.75), yaw: wall.yaw, hx: h.hx + 0.3, hz: 0.6 }, 0, true);
  for (const c of walls) {
    const q = mulberry32(c.seed + 31), things: readonly StructureKind[] = c.home ? ['log_pile', 'rain_barrel', 'garden_bush', 'planter_box', 'bench'] : ['crates', 'log_pile', 'barrels', 'rain_barrel', 'garden_bush', 'sack_heap'];
    for (const [w, d, half, turn] of [[0, -c.hz, c.hx, Math.PI], [c.hx, 0, c.hz, Math.PI / 2], [-c.hx, 0, c.hz, -Math.PI / 2]] as const) {
      if (edge(from(c.s, w, d)) > 6.2) continue; const wall = { ...from(c.s, w, d), yaw: c.yaw + turn };
      // Where it is long, somebody has built a shed against it.
      const su = (q() - 0.5) * half, shed = half > 4 && past(wall, su, halvesOf('shed')) ? from(wall, su, halvesOf('shed').hz + 0.1) : null; if (shed) g.put('shed', shed.x, shed.z, wall.yaw, { seed: Math.floor(q() * 1e6), gap: 0.01 });
      for (let u = -half + 0.7 + q() * 0.5, i = Math.floor(q() * 9); u < half - 0.5; i++) { const kind = things[i % things.length]!, bush = kind === 'garden_bush', h = bush ? { hx: 0.8, hz: 0.62 } : halvesOf(kind, 1), at = from(wall, u + h.hx, h.hz + 0.07); u += h.hx * 2 + (past(wall, u + h.hx, h) && g.put(kind, at.x, at.z, wall.yaw, { seed: Math.floor(q() * 1e6), gap: 0.01, ...(bush ? { s: 0.5 } : {}) }) ? 0.35 + q() * 1.9 : 0.4); }
    }
  }
  for (const { c, plot } of stood) if (c.home) { fence(g, plot, input, TOWNLY.has(c.s.kind) ? c.front + c.hz : Math.min(plot.d * 0.5, c.front * 0.6), !plots.some((o) => o !== plot && far(o.quad[0], plot.quad[1]) < 1.2)); overgrown(g, plot, mulberry32(plot.seed + 77)); }
  // ── What nobody has asked for ──
  // Bushes in the corners between two gardens, and inside a wall a tree wherever one has been let stand.
  const bush = mulberry32(hashString(`${p.id} corners`)), STEP = 4.4, n = Math.ceil(p.r / STEP);
  for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) {
    const q = { x: p.x + (i + (k % 2) * 0.5) * STEP + (bush() - 0.5) * 1.8, z: p.z + k * STEP + (bush() - 0.5) * 1.8 }, roll = bush(), near = plots.reduce((d, o) => Math.min(d, toRim(o.quad, q)), 99), walled = p.stage >= 5 && townDistance(q.x, q.z) < -2.4;
    if (near < 0.8 || (!walled && near > 5.5) || edge(q) < 1.2 || wet(q.x, q.z) || steep(q) || VALE_OPEN.some((o) => far(o, q) < o.r * 0.8)) continue;
    if (walled && roll < 0.34 && edge(q) > 3) g.tree(q.x, q.z, 'about', roll / 0.34, 1.6); else if (roll < 0.72 && g.room(q.x, q.z, 0.8)) g.put('garden_bush', q.x, q.z, roll * 40, { s: 0.75 + roll * 0.5, seed: Math.floor(roll * 1e6), gap: 0.05 });
  }
  const doors = new Map(stood.map(({ c, h }, i) => [`${c.s.kind}#${i + 1}`, { ...h.door, yaw: c.yaw }]));
  const streets: Street[] = VALE_ROADS.flatMap((road): Street[] => {
    const pts = evenly(road.points.map((q) => ({ x: q.x, z: q.z })), 2).filter((q) => (p.stage >= 5 ? townDistance(q.x, q.z) < 1 : placeOf(q) === p) && !wet(q.x, q.z)); if (pts.length < 5) return [];
    // In the town it runs on to the fountain, a little crooked, and is as wide as the houses leave it.
    const line = p.stage >= 5 ? strayed(pts, r) : pts; return [{ id: 0, kind: 'main', line: new Line(line), half: p.stage >= 5 ? 2.9 : road.half - 0.45, more: p.stage >= 5 ? 1.5 : 0.7, from: 3, out: [true, true] }];
  }).concat((p.ways ?? []).filter((w) => w[0] === 'lane').map(([, half, ...pts]): Street => ({ id: 0, kind: 'lane', line: new Line(lineOf(pts)), half: half - 0.15, more: 0.4, from: 3, out: [false, false] }))).map((q, id) => ({ ...q, id }));
  for (const [kind, half, ...pts] of p.ways ?? []) if (kind === 'path') trodden.push({ points: lineOf(pts), half, laid: false });
  const market: Market | null = p.stage < 5 ? null : (() => { const rim = Array.from({ length: 40 }, (_, i): Pt => { const a = (i / 40) * Math.PI * 2, at = SQUARE - 1.2 + 0.7 * sin(a * 3 + 1) + 0.5 * sin(a * 5 + 2.2); let d = at; for (let k = 0; k < 5; k++) d *= at / squareDistance(p.x + sin(a) * d, p.z + cos(a) * d); return { x: p.x + sin(a) * d, z: p.z + cos(a) * d }; }); return { rim, sides: [], corners: [], x: p.x, z: p.z, yaw: 0, hx: SQUARE, hz: SQUARE, wide: 1, wedge: false, green: false }; })();
  // ── What the town eats ──
  // Its people plough outside the wall, near enough to be back before the gate is shut; the villages have fields of their own.
  const strips: Strip[] = [], corn: Placed[] = [];
  if (p.stage >= 5) {
    const others = PLACES.filter((o) => o !== p), out = new Ground({ ...LAND, roads: VALE_ROADS.map((w) => ({ half: w.half, paved: false, points: w.points })), taken: (x, z) => /* nobody ploughs beyond the brook, in the wood */ z < p.z || townDistance(x, z) < 7 || VALE_OPEN.some((o) => far(o, { x, z }) < o.r) || others.some((o) => far(o, { x, z }) < o.r * 0.8) || Math.max(...[[3, 0], [-3, 0], [0, 3], [0, -3]].map(([i, k]) => Math.abs(valeLand(x + i!, z + k!) - valeLand(x, z)))) > 1.1 }, () => 9, false);
    for (const s of VALE_STRUCTURES) if (far(s, p) < 230 && far(s, p) > 30) out.block({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) });
    for (const k of keptSpots()) if (far(k, p) < 230) out.keep(k.x, k.z, k.r + 1.5);
    for (const [, half, ...pts] of p.ways ?? []) for (const q of lineOf(pts)) out.keep(q.x, q.z, half + 0.9);
    const steps = furlongs(out, { ...input, stage: 4 }, [], plots.filter((q) => townDistance(q.x, q.z) < 0), null, mulberry32(hashString(`${p.id} furlongs`)));
    for (let q = steps.next(); ; q = steps.next()) if (q.done) { strips.push(...q.value); break; }
    corn.push(...out.structures, ...out.small);
  }
  const none = { x: p.x, z: p.z, yaw: 0 }, seen = lookRound(VALE_STRUCTURES.filter((s) => far(s, p) < p.r + 90 && !gone.includes(s)), [...g.structures, ...g.small, ...corn], g.trees.map((t) => plant('vale', null, t)));
  return { gone, town: { input, x: p.x, z: p.z, streets, market, plots, structures: here.filter((q) => p.stage >= 5 && (q.kind === 'fountain' || q.kind === 'well') && far(q, p) < SQUARE), small: seen.small, trees: seen.trees.filter((t) => !steep(t)), paths: [...trodden, ...g.paths].filter((q) => !q.points.some(steep)), patches: g.patches.filter((q) => !cornersOf(q).some(steep)), strips, doors, gates: [], wake: none, stone: none, chest: null, r: p.r, out: p.r, missing: [] } };
}

let made: readonly Village[] | null = null;
export const valeVillages = (): readonly Village[] => (made ??= PLACES.map(dress));
/** One after the other, for whoever has something to do in between. */
export function* dressSteps(): Generator<void, void, void> { if (made) return; const all: Village[] = []; for (const p of PLACES) { all.push(dress(p)); yield; } made ??= all; }
/** Does something small stand here already, with nothing more than `r` between? For whoever scatters ferns. */
let smalls: Grid<Placed> | null = null;
export function besideSmall(x: number, z: number, r: number): boolean { if (!smalls) { smalls = new Grid(8); for (const s of valeSmall()) smalls.round(s, s, 5); } return smalls.at(x, z).some((s) => toRim(drawnBox(s), { x, z }) < r); }
/** Everything small that has grown round the houses. */
export const valeSmall = (): readonly Placed[] => valeVillages().flatMap((v) => v.town.small);
/** The lanes and paths between the houses, which are no roads of the land: for whoever paints the ground. */
export const valeLanes = (): readonly { readonly points: readonly Pt[]; readonly half: number }[] => PLACES.flatMap((p) => (p.ways ?? []).map(([, half, ...pts]) => ({ points: lineOf(pts), half })));
/** Laid by hand once, and in the way of somebody's yard now. */
export const hasYielded = (s: Structure): boolean => valeVillages().some((v) => v.gone.includes(s));

/** Metres one stands above the land on the stones of Larkwell. Its villages have none. */
let stones: Surface | null = null;
export function stonesUp(x: number, z: number): number {
  if (sq(x - TOWN.x) + sq(z - TOWN.z) > sq(64)) return 0;
  return (stones ??= surfaceOf(valeVillages()[PLACES.findIndex((p) => p.stage >= 5)]!.town)).lift(x, z);
}

/** From the middle of a place to the end of its last field, at the most. */
const REACH_M = 160;
let worn: Grid<{ patch: Patch } | { path: { readonly points: readonly Pt[]; readonly half: number } }> | null = null;
/** How much the ground is trodden here, 0 to 1: yards, dug beds, lanes and paths. Nothing grows there by itself. */
export function troddenAt(x: number, z: number): number {
  if (!PLACES.some((p) => sq(p.x - x) + sq(p.z - z) < sq(REACH_M))) return 0;
  if (!worn) { worn = new Grid(8); for (const v of valeVillages()) { for (const patch of v.town.patches) worn.round({ patch }, patch, hypot(patch.hx, patch.hz) + 1); for (const path of [...v.town.paths, /* the lanes behind the houses, which the land's own roads know nothing of */ ...v.town.streets.filter((w) => w.kind === 'lane').map((w) => ({ points: w.line.points, half: w.half + w.more * 0.5 })), ...v.town.strips.filter((f) => f.crop !== 'hay')]) for (const q of path.points) worn.round({ path }, q, 9); } }
  let d = 9;
  for (const o of worn.at(x, z)) { if ('patch' in o) { const [u, w] = seenFrom(o.patch, { x, z }); d = Math.min(d, Math.max(Math.abs(u) - o.patch.hx, Math.abs(w) - o.patch.hz)); } else d = Math.min(d, new Line(o.path.points).near({ x, z }).d - o.path.half); }
  return d > 0.5 ? 0 : d < -0.4 ? 1 : (0.5 - d) / 0.9;
}
/** Inside somebody's fence, and where the plough goes, nothing large has seeded itself. */
export const inToft = (x: number, z: number): boolean => PLACES.some((p, i) => { if (sq(p.x - x) + sq(p.z - z) > sq(REACH_M)) return false; const t = valeVillages()[i]!.town; return t.plots.some((q) => within(q.quad, x, z)) || t.strips.some((f) => f.points.some((q) => sq(q.x - x) + sq(q.z - z) < sq(f.half + 2.2))); });
