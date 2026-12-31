import { contHeight } from '../../continent/index.ts';
import { contSites } from '../../continent/index.ts';
import type { Built } from '../../continent/collision.ts';
import { FOOTPRINTS, structureColliders, type Structure, type StructureKind } from '../../frontier/layout.ts';
import type { Collider } from '../../world.ts';
import { restOf } from '../../sense/lean.ts';
import { decksOf } from '../stepped.ts';
import type { NodeDef, NodeState, PlotKind } from '../types.ts';
import { inside } from '../../war/layoutGround.ts';
import { far, ringOf, type Desk, type Ring, type SquadGround, type View, type When } from './desk.ts';
import { mainGate } from './streets.ts';
import { ours } from './ours.ts';
import { theirs } from './theirs.ts';
import type { LayoutMore, NodeLayout } from './types.ts';
import { homesAt } from '../refuge/homes.ts';
import { lobesOf, sizesOf, type Squad } from '../places/grounds.ts';
import { placeOf } from '../places/types.ts';
import { PLACE_SIZE } from '../size.ts';
import { STREET, streetsOf } from '../places/streets.ts';

export { mainGate, postOf } from './streets.ts';
export { keepAt } from './desk.ts';
export { beforeLight, inTheLight, portalFeet } from './refuge.ts';

export type { FrontExtra, FrontFoe, FrontPerson, FrontPost, FrontThing, FrontThingKind, LayoutMore, NodeLayout } from './types.ts';

/**
 * What stands at a node, and who, in the state it is in. Pure, and the same on the server and in every browser: what one sees is what one bumps
 * into. A node is laid out once with everything it can ever have; a state only says what of that is there, so nothing ever jumps.
 *
 *   const l = layout(node, state);                      // again only when layoutKey(node, state) has changed
 *   buildOn(zone, `front:${node.id}`, layoutBuilt(l));  // server; the browser does the same (render/frontline/feed.ts draws it)
 */
const step = (v: number | undefined): 0 | 1 | 2 | 3 => (!v || v <= 0 ? 0 : v < 0.35 ? 1 : v < 1 ? 2 : 3);
function viewOf(n: NodeDef, s: NodeState, more: LayoutMore): View {
  const ours_ = s.phase === 'staging' || s.phase === 'front' || s.phase === 'pacified', p = (k: PlotKind): number | undefined => s.plots[k], fallen = new Set(more.fallen ?? n.camps.map((_, i) => i).filter((i) => i < Math.floor(s.weak * n.camps.length + 1e-6)));
  return { homes: n.ring === 0 ? homesAt(more.age ?? 0) : [], ours: ours_, growth: ours_ ? s.growth : 0, peace: s.phase === 'pacified', flag: ours_ || (s.phase === 'contested' && s.until !== null) ? 'us' : s.phase === 'enemy' ? 'them' : 'none', plots: { palisade: step(p('palisade')), barracks: step(p('barracks')), workshop: step(p('workshop')), shrine: step(p('shrine')), board: step(p('board')) }, fire: ours_ ? 3 : s.phase === 'contested' ? (s.until !== null ? 2 : 1) : 0, parts: ours_ && s.growth >= 1 ? 0 : more.parts ?? 0, ready: ours_ && s.growth >= 1 ? 0 : s.ready ?? 0, won: ours_ ? 0 : more.street?.won ?? 0, done: new Set(ours_ ? [] : more.street?.done ?? []), wall: Math.floor(Math.max(0, Math.min(1, p('palisade') ?? 0)) * 8 + 1e-6), fallen, dead: s.captain === 'dead' || s.phase !== 'enemy', load: more.loading == null ? null : Math.floor(Math.max(0, Math.min(1, more.loading)) * 4 + 1e-6) };
}
const nameOf = (n: NodeDef, v: View): string => `${n.id}|${v.ours ? 1 : 0}${v.growth}${v.peace ? 1 : 0}${v.flag}|${Object.values(v.plots).join('')}|${v.wall}|${[...v.fallen].sort().join('.')}|${v.dead ? 1 : 0}|${v.load ?? '-'}|${v.ready}|${v.parts}|${v.fire}|${v.won}${[...v.done].sort().join('.')}${v.homes.length ? `|${v.homes.join('')}` : ''}`;
/** Another word when, and only when, something stands there that did not, or has gone. Cheap: ask it whenever the state changes. */
export const layoutKey = (node: NodeDef, state: NodeState, more: LayoutMore = {}): string => nameOf(node, viewOf(node, state, more));

/** Theirs first: what stood there before us is in the way of what we put up, not the other way round. */
function* desksOf(n: NodeDef, ring: Ring): Generator<void, readonly Desk[]> { const t = yield* theirs(n, ring); yield; return [yield* ours(n, ring, t.stands), t.desk]; }
/** By the land that is installed: with another one everything is laid out anew. */
type Plan = { ring: Ring; desks: readonly Desk[] };
let land: unknown = null; const plans = new Map<NodeDef, Plan>(), begun = new Map<NodeDef, Generator<void, Plan>>(), made = new Map<string, NodeLayout>();
function* planning(n: NodeDef): Generator<void, Plan> { const ring = ringOf(n); yield; return { ring, desks: yield* desksOf(n, ring) }; }
const sameLand = (): void => { if (land !== contSites()) { land = contSites(); plans.clear(); begun.clear(); made.clear(); } };
function planOf(n: NodeDef): Plan {
  sameLand(); let p = plans.get(n); if (p) return p;
  const g = begun.get(n) ?? planning(n); for (;;) { const r = g.next(); if (r.done) { p = r.value; break; } } plans.set(n, p); begun.delete(n); return p;
}
/**
 * The next piece of laying a place out: a town is a tenth of a second and more, and nobody who plays may have to wait for that. Whoever has a picture to draw, or a
 * step of the world to take, calls it ahead of time until it says true; from then on `layout`, `ringAt` and `squadsOf` have their answer at once. Whoever asks earlier waits.
 */
export function layAhead(n: NodeDef): boolean {
  sameLand(); if (plans.has(n)) return true; let g = begun.get(n); if (!g) begun.set(n, (g = planning(n))); const r = g.next(); if (!r.done) return false; plans.set(n, r.value); begun.delete(n); return true;
}
export const isLaid = (n: NodeDef): boolean => land === contSites() && plans.has(n);
/** The line of the wall and the gates in it, whether anything of it stands or not: where enemies come in, where soldiers look. */
export const ringAt = (node: NodeDef): Ring => planOf(node).ring;
/** Behind the wall of a place, and not merely near it. */
export const behindWall = (node: NodeDef, p: { x: number; z: number }): boolean => inside(ringAt(node).line, p.x, p.z);

/** Which grounds are one stage of a place with streets: in the order in which one comes to them from the gate the road goes through, as many as the stage has men for. So each lies round what decides it (streets.ts); the ground of whoever commands, behind a wall of its own, comes last wherever it lies. */
const staged = new WeakMap<readonly Desk[], readonly (readonly SquadGround[])[]>();
function stagesOf(node: NodeDef): readonly (readonly SquadGround[])[] {
  const { ring, desks } = planOf(node); let out = staged.get(desks); if (out) return out;
  const g = ring.gates[mainGate(node, ring.gates)] ?? node.banner, lobes = lobesOf(node), all = desks.flatMap((d) => d.squads).filter((q) => q.quarter >= 0).map((q) => ({ q, d: far(q, g) + (lobes[q.quarter]!.last ? 1000 : 0) })).sort((a, b) => a.d - b.d).map(({ q }) => q), whole = STREET.share.reduce((m, v) => m + v, 0); let from = 0, sum = 0;
  staged.set(desks, out = STREET.share.map((v) => { sum += v; const to = Math.round((sum / whole) * all.length), mine = all.slice(from, to); from = to; return mine; })); return out;
}
/**
 * Where the `men` of a quarter stand, squad by squad: exactly so many, always in the same order, whatever burns down round them. `key`: `q0`, `q1` … the quarters in
 * the order in which one comes to them, the middle last; `st0` to `st2` the stages of a place with streets; `c0` … its camps outside. With an `officer` he is the first of all, on the ground
 * that lies deepest. Empty: nobody has drawn ground for this place.
 */
export function squadsOf(node: NodeDef, key: string, men: number, officer = false): Squad[] {
  const all = planOf(node).desks.flatMap((d) => d.squads), stage = key.startsWith('st'), at = Number(key.replace(/^[a-z]+/, '')), camp = key.startsWith('c'), town = streetsOf(node) !== null; if (!/^(q|st|c)\d+$/.test(key) || (!camp && stage !== town)) return [];
  const mine = stage ? stagesOf(node)[at] ?? [] : all.filter((g) => (camp ? g.camp : g.quarter) === at), hard = mine.filter((g) => g.kind === 'hard').at(-1) ?? (stage ? mine.at(-1) : undefined), order = officer && hard ? [hard, ...mine.filter((g) => g !== hard)] : mine; if (!order.length || men < 1) return [];
  const want = sizesOf(men, PLACE_SIZE[placeOf(node)].squad).length, n = Math.min(want, order.length); let left = men;
  return order.slice(0, n).map((g, i): Squad => { const size = Math.ceil(left / (n - i)); left -= size; return { key: `${key}.${i}`, quarter: key, kind: officer && i === 0 ? 'hard' : g.kind, x: g.x, z: g.z, yaw: g.yaw, r: g.r, men: Array.from({ length: size }, (_, k) => g.slots[k % g.slots.length]!), door: g.door, ...(g.way ? { way: g.way } : {}) }; });
}

export function layout(node: NodeDef, state: NodeState, more: LayoutMore = {}): NodeLayout {
  const { desks } = planOf(node), v = viewOf(node, state, more), key = nameOf(node, v), known = made.get(key); if (known && planOf(node)) return known;
  const pick = <T>(of: (d: Desk) => readonly { it: T; when: When }[]): T[] => desks.flatMap((d) => of(d).filter((q) => q.when(v)).map((q) => q.it));
  const structures = desks.flatMap((d) => d.items.flatMap(({ it, when }): Structure[] => { const w = when(v); return w === false ? [] : w === true ? [it] : [{ ...it, kind: w }]; }));
  const out: NodeLayout = { key, structures, scatterCleared: pick((d) => d.clears), yards: pick((d) => d.yards), things: pick((d) => d.things), people: pick((d) => d.people), posts: pick((d) => d.posts), foes: pick((d) => d.foes), extras: pick((d) => d.extras), stages: desks.flatMap((d) => d.stages) };
  if (made.size > 200) made.delete(made.keys().next().value!); made.set(key, out); return out;
}
/** What is lower than that stops nobody's shot (world.ts, lineOfSightBlocked). */
const SIGHT_M = 1.6, LOW_M = 1.5;
/** A pole, a brazier, a post: whatever does not hide anybody at its own size does not hide him because it is drawn half as large again. Their banner did, for whoever stood behind it. */
const seenPast = (c: Collider): Collider => { const f = c.h < SIGHT_M ? undefined : FOOTPRINTS[c.tag as StructureKind]; return f?.k === 'circle' && f.h < SIGHT_M ? { ...c, h: LOW_M } : c; };
/** Walls for feet and cleared ground, the same list on both sides; its name is `front:<id>`. */
export const layoutBuilt = (l: NodeLayout): Built => { const decks = l.structures.flatMap((q) => decksOf(q, contHeight(q.x, q.z))); return { colliders: structureColliders(l.structures, restOf(contHeight)).map(seenPast), clears: l.scatterCleared, ...(decks.length ? { decks } : {}) }; };
