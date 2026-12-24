import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString, mulberry32 } from '../rng.ts';
import { doorsOf, hasDoor } from '../sense/doors.ts';
import { Ground, doorAt, fence, halvesOf, homestead, overgrown } from '../town/furnish.ts';
import { Grid, Line, cornersOf, evenly, far, from, mix, seenFrom, toRim, within, type Pt, type Quad } from '../town/shape.ts';
import { plant } from '../town/trees.ts';
import type { Patch, Path, Placed, Plot, Street, Town, TownInput, TownLand } from '../town/types.ts';
import { brookAt } from './brook.ts';
import { VALE_STRUCTURES } from './built.ts';
import { ERRANDS, WATCH_ROUNDS } from './day.ts';
import { nookSpots } from './nooks.ts';
import { VALE_GUARDS, VALE_KEEPERS, VALE_PEOPLE, VALE_RESPAWNS, VALE_VILLAGERS } from './people.ts';
import { valeLand } from './relief.ts';
import { VALE_ROADS, lakeAt, valeRoadDistance } from './terrain.ts';

/**
 * The villages of Briarvale stood before there were rules for villages, and their houses stay where they are: people are looked for there. So
 * here the rules (town/) work the other way round. A house is given, and round it grows what belongs to a house: a yard of
 * trodden earth down to the lane, a croft behind it as far as the neighbour allows, hurdles, dung, wood, and the paths that feet have
 * made from every door to the lane and to the well. Nothing is put where somebody stands, walks, wakes up or finds something.
 */
interface Place { id: string; x: number; z: number; r: number; /** Where everybody goes several times a day. */ well: Pt }
const PLACES: readonly Place[] = [
  { id: 'goldmeadow', x: -138, z: 168, r: 98, well: { x: -156, z: 187 } },
  { id: 'stillmere', x: 170, z: 66, r: 66, well: { x: 171, z: 70 } },
];
/** Where people live and have a garden, and where they only work and leave everything lying about. */
const HOME: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'longhouse']), WORK: ReadonlySet<StructureKind> = new Set<StructureKind>(['barn', 'stables', 'storehouse', 'warehouse', 'harbour_house', 'windmill']);
/** What a yard may close round, and what gives way to it: a fence laid by hand, and a bed for show. */
const LOOSE: ReadonlySet<StructureKind> = new Set<StructureKind>(['barrels', 'crates', 'log_pile', 'haystack', 'hay_cover', 'bench', 'lamp_post', 'cart', 'tavern_table', 'signpost', 'campfire', 'harvest_wagon', 'horse_line', 'well', 'fish_rack', 'net_rack']), YIELDS: ReadonlySet<StructureKind> = new Set<StructureKind>(['garden', 'fence']);

/** Nobody has less room than before: whoever stands somewhere, goes on an errand, wakes up or searches there. */
export const keptSpots = (): readonly (Pt & { r: number })[] => [
  ...Object.values(VALE_PEOPLE).map((p) => ({ x: p.x, z: p.z, r: 1.7 })), ...VALE_KEEPERS.map((p) => ({ x: p.x, z: p.z, r: 1.7 })), ...[...VALE_GUARDS, ...VALE_VILLAGERS, ...ERRANDS].map((p) => ({ x: p.x, z: p.z, r: 1.3 })), ...VALE_RESPAWNS.map((p) => ({ x: p.x, z: p.z, r: 2.4 })),
  ...WATCH_ROUNDS.flatMap((l) => l.flatMap(([x, z], i) => { const n = l[(i + 1) % l.length]!; return evenly([{ x, z }, { x: n[0], z: n[1] }], 1.5).map((p) => ({ ...p, r: 1.1 })); })), ...nookSpots().map((n) => ({ x: n.x, z: n.z, r: n.r + 0.6 })),
];

const wet = (x: number, z: number): boolean => lakeAt(x, z) < 1.05 || brookAt(x, z).d < 4.2;
const LAND: TownLand = { height: valeLand, wet, roads: [] };
const boxOf = (s: Structure, grow = 0): Quad => cornersOf({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) }, grow);

/** As much land as there is round a house, taken a step at a time by all of them in turn, so that nobody gets everything. */
interface Claim { s: Structure; home: boolean; yaw: number; hx: number; hz: number; left: number; right: number; front: number; back: number; most: { side: number; front: number; back: number }; shut: Set<string> }
const quadOf = (c: Claim): Quad => [from(c.s, -c.left, c.front), from(c.s, c.right, c.front), from(c.s, c.right, -c.back), from(c.s, -c.left, -c.back)].map(({ x, z }) => ({ x, z })) as unknown as Quad;
function claims(p: Place): Claim[] {
  const near = VALE_STRUCTURES.filter((s) => far(s, p) < p.r + 24), houses = near.filter((s) => (HOME.has(s.kind) || WORK.has(s.kind)) && far(s, p) < p.r), solid = near.filter((s) => !LOOSE.has(s.kind) && !YIELDS.has(s.kind) && FOOTPRINTS[s.kind].k !== 'none' || s.kind === 'field').map((s) => ({ s, q: boxOf(s) }));
  const all = houses.map((s): Claim => { const { hx, hz } = halvesOf(s.kind, s.s), home = HOME.has(s.kind); return { s, home, yaw: s.yaw, hx, hz, left: hx + 0.4, right: hx + 0.4, front: hz + 0.5, back: hz + 0.4, most: home ? { side: hx + 5.4, front: hz + 9, back: hz + 21 } : { side: hx + 3.4, front: hz + 7, back: hz + 2.2 }, shut: new Set() }; });
  const free = (c: Claim, q: Pt): boolean => valeRoadDistance(q.x, q.z) > 0.25 && !wet(q.x, q.z) && !solid.some((o) => o.s !== c.s && Math.abs(o.s.x - q.x) < 14 && Math.abs(o.s.z - q.z) < 14 && toRim(o.q, q) < 0.55) && !all.some((o) => o !== c && far(o.s, q) < 40 && (() => { const [u, v] = seenFrom(o.s, q); return u > -o.left - 0.3 && u < o.right + 0.3 && v > -o.back - 0.3 && v < o.front + 0.3; })());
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

export interface Village { readonly town: Town; /** What was laid by hand and has made way. */ readonly gone: readonly Structure[] }
function dress(p: Place): Village {
  const input: TownInput = { id: `vale:${p.id}`, x: p.x, z: p.z, yaw: 0, stage: 4, most: 4, style: { front: 'low_wall', side: 'wattle' }, wanted: [], wall: null };
  const g = new Ground(LAND, (q) => valeRoadDistance(q.x, q.z)), all = claims(p), quads = all.map(quadOf), here = VALE_STRUCTURES.filter((s) => far(s, p) < p.r + 40), gone = here.filter((s) => YIELDS.has(s.kind) && quads.some((q, i) => all[i]!.home && toRim(q, s) < 0.8));
  for (const s of here) if (!gone.includes(s)) g.block({ x: s.x, z: s.z, yaw: s.yaw, ...halvesOf(s.kind, s.s) });
  for (const k of keptSpots()) if (far(k, p) < p.r + 40) g.keep(k.x, k.z, k.r);
  const { open } = doorsOf(here.filter((s) => hasDoor(s.kind)), VALE_KEEPERS), plots: Plot[] = [], stood = all.map((c, i) => {
    const q = quads[i]!, m = mix(q[0], q[1], 0.5), plot: Plot = { id: i, quad: q, address: 'lane', x: m.x, z: m.z, yaw: c.yaw, w: c.left + c.right, d: c.front + c.back, from: 3, seed: hashString(`${p.id} ${c.s.kind} ${Math.round(c.s.x)} ${Math.round(c.s.z)}`), use: c.home ? 'house' : 'yard', kind: null, street: 0 };
    plots.push(plot); const [u, out] = seenFrom(plot, c.s), door = from(c.s, doorAt(c.s.kind, c.s.seed, c.s.s), c.hz + 1.05), [du, dout] = seenFrom(plot, door);
    g.keep(door.x, door.z, open.has(c.s) ? 1.6 : 1.1); return { c, plot, h: { u, v: -out, turn: 0, hx: c.hx, hz: c.hz, door, du, dv: -dout } };
  });
  // ── From every door to the lane, and to where the water is ──
  const lanes = VALE_ROADS.map((r) => new Line(evenly(r.points.map((q) => ({ x: q.x, z: q.z })), 2))), trodden: Path[] = [], r = mulberry32(hashString(`${p.id} feet`));
  const tread = (a: Pt, b: Pt, half: number): void => { const l = far(a, b); if (l < 2.2) return; const k = (r() - 0.5) * 0.24, c = mix(a, b, 0.5); trodden.push({ points: [a, mix(a, { x: c.x + (b.z - a.z) * k, z: c.z - (b.x - a.x) * k }, 0.62), { x: c.x + (b.z - a.z) * k, z: c.z - (b.x - a.x) * k }, b], half, laid: false }); for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) { const q = mix(a, b, t), o = { x: q.x + (b.z - a.z) * k * 4 * t * (1 - t), z: q.z - (b.x - a.x) * k * 4 * t * (1 - t) }; g.keep(o.x, o.z, half + 0.25); } };
  const clearWay = (a: Pt, b: Pt): boolean => !here.some((s) => FOOTPRINTS[s.kind].k !== 'none' && !gone.includes(s) && Array.from({ length: 12 }, (_, i) => mix(a, b, (i + 1) / 13)).some((q) => Math.abs(q.x - s.x) < 14 && Math.abs(q.z - s.z) < 14 && toRim(boxOf(s), q) < 0.4));
  for (const { h } of stood) {
    const to = lanes.map((l) => { const n = l.near(h.door), q = l.on(n.s); return { q: { x: q.x, z: q.z }, d: n.d }; }).sort((a, b) => a.d - b.d)[0]!; if (to.d < 34 && clearWay(h.door, to.q)) tread(h.door, to.q, 0.62);
    if (far(h.door, p.well) < 32 && clearWay(h.door, p.well)) tread(h.door, mix(p.well, h.door, Math.min(0.5, 2 / Math.max(2, far(h.door, p.well)))), 0.5);
  }
  // ── What is done round each of them ──
  for (const { c, plot, h } of stood) {
    const back = c.front + c.hz, end = Math.min(plot.d - 1, back + 1.6), q = mulberry32(plot.seed + 5);
    // One comes in where the door is; if the house has its front on the lane, right before it.
    if (c.home) { homestead(g, plot, input, h, end, Math.max(-plot.w / 2 + 1.7, Math.min(plot.w / 2 - 1.7, h.du))); continue; }
    g.patches.push({ ...from(plot, 0, -(c.front - c.hz) / 2), yaw: plot.yaw, hx: plot.w / 2 - 0.2, hz: Math.max(1, (c.front - c.hz) / 2) + 0.4, of: 'mud' });
    const strew = (kinds: readonly StructureKind[], n: number): void => { for (let i = 0; i < 26 && n > 0; i++) { const b = from(plot, (q() - 0.5) * (plot.w - 1.6), -(0.9 + q() * (plot.d - 1.8))); if (g.put(kinds[Math.floor(q() * kinds.length)]!, b.x, b.z, plot.yaw + (q() < 0.6 ? 0 : q() * 6.28), { seed: Math.floor(q() * 1e6), gap: 0.2 })) n--; } };
    strew(({ barn: ['haystack', 'cart', 'sack_heap', 'dung_heap', 'trough'], stables: ['dung_heap', 'trough', 'haystack', 'horse_line'], windmill: ['sack_heap', 'hand_cart', 'sack_heap'], harbour_house: ['net_rack', 'barrels', 'crates', 'rain_barrel'], warehouse: ['crates', 'barrels', 'sack_heap', 'hand_cart'] } as Partial<Record<StructureKind, readonly StructureKind[]>>)[c.s.kind] ?? ['sack_heap', 'barrels', 'rain_barrel', 'hand_cart'], 3);
  }
  for (const { c, plot } of stood) if (c.home) { fence(g, plot, input, Math.min(plot.d * 0.5, c.front * 0.6), !plots.some((o) => o !== plot && far(o.quad[0], plot.quad[1]) < 1.2)); overgrown(g, plot, mulberry32(plot.seed + 77)); }
  const doors = new Map(stood.map(({ c, h }, i) => [`${c.s.kind}#${i + 1}`, { ...h.door, yaw: c.yaw }]));
  const streets: Street[] = VALE_ROADS.flatMap((road, id): Street[] => { const pts = evenly(road.points.map((q) => ({ x: q.x, z: q.z })), 2).filter((q) => far(q, p) < p.r + 8 && !wet(q.x, q.z)); return pts.length < 5 ? [] : [{ id, kind: 'main', line: new Line(pts), half: road.half - 0.45, more: 0.7, pave: 0, from: 3, out: [true, true] }]; });
  const none = { x: p.x, z: p.z, yaw: 0 };
  return { gone, town: { input, x: p.x, z: p.z, streets, market: null, plots, structures: [], small: g.small, trees: g.trees.map((t) => plant('vale', null, t)), paths: [...trodden, ...g.paths], patches: g.patches, strips: [], doors, gates: [], wake: none, stone: none, chest: null, r: p.r, out: p.r, missing: [] } };
}

let made: readonly Village[] | null = null;
export const valeVillages = (): readonly Village[] => (made ??= PLACES.map(dress));
/** Everything small that has grown round the houses. */
export const valeSmall = (): readonly Placed[] => valeVillages().flatMap((v) => v.town.small);
/** Laid by hand once, and in the way of somebody's yard now. */
export const hasYielded = (s: Structure): boolean => valeVillages().some((v) => v.gone.includes(s));

/** How much the ground is trodden here, 0 to 1: yards, dug beds and paths. Nothing grows there by itself. */
let worn: Grid<{ patch: Patch } | { path: Path }> | null = null;
export function troddenAt(x: number, z: number): number {
  if (!PLACES.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + 12) ** 2)) return 0;
  if (!worn) { worn = new Grid(8); for (const v of valeVillages()) { for (const patch of v.town.patches) worn.round({ patch }, patch, Math.hypot(patch.hx, patch.hz) + 1); for (const path of v.town.paths) for (const q of path.points) worn.round({ path }, q, 9); } }
  let d = 9;
  for (const o of worn.at(x, z)) { if ('patch' in o) { const [u, w] = seenFrom(o.patch, { x, z }); d = Math.min(d, Math.max(Math.abs(u) - o.patch.hx, Math.abs(w) - o.patch.hz)); } else d = Math.min(d, new Line(o.path.points).near({ x, z }).d - o.path.half); }
  return d > 0.5 ? 0 : d < -0.4 ? 1 : (0.5 - d) / 0.9;
}
/** Inside somebody's fence nothing large has seeded itself. */
export const inToft = (x: number, z: number): boolean => PLACES.some((p, i) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + 12) ** 2 && valeVillages()[i]!.town.plots.some((q) => within(q.quad, x, z)));
