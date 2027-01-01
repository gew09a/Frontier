import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance, contSites, contSlope } from '../../continent/index.ts';
import type { Structure, StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { depthAt } from '../../realm/ground.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan } from '../types.ts';
import { barricadeOf } from './barricade.ts';
import { wallsOf } from './fort.ts';
import { CAMP, CAMP_FIRES, CAMP_POSTS, CAMP_R, CAMP_RANKS, CAMP_WALLS, isCampGround } from './mesh/yard.ts';
import { DECK_M, HANDS, TOWER_M, SMALL, STRONG, type Hand } from './ours/camp.ts';
import { yawOf } from './ours/ring.ts';
import { floorOf } from './ours/works.ts';
import type { OutpostDef, Side } from './types.ts';

/**
 * What stands at an outpost, and where who of them stands. Laid out once for each side with everything it can ever have; how far it has grown says what of that is there, piece by piece, so one
 * sees it come and go again. The same on both sides of the wire. Theirs and ours are not each other's mirror: they sit beside what they know and look towards the portal, ours is the camp of
 * somebody who wants to go on.
 */
export type Thing = readonly [kind: StructureKind, right: number, ahead: number, yaw?: number, size?: number];
export interface YardItem { readonly it: Structure; /** There from this much of its growth on (tuning.ts, `Stage`), and until that. */ readonly from: number; readonly to: number; /** What the gate is shut with: only there while it is. */ readonly bar?: true }
/** Where somebody of the garrison belongs, the most needed first. `pack`: who comes together when one of them is struck. */
export interface Post { readonly x: number; readonly z: number; readonly yaw: number; readonly doing: 'sit' | 'watch' | 'walk' | 'bow'; /** Metres above the ground, on a platform; before that stands he is on the ground. */ readonly up?: number; readonly pack: number; /** Only for a party that gathers there. */ readonly rank?: true; readonly route?: readonly { readonly x: number; readonly z: number }[] }
export interface Yard {
  readonly items: readonly YardItem[]; readonly posts: readonly Post[]; readonly clears: readonly { x: number; z: number; r: number }[]; /** Whoever works there and is no soldier; `from`: with the thing he works at. */ readonly hands: readonly { readonly look: Hand['look']; readonly doing: Hand['doing']; readonly x: number; readonly z: number; readonly yaw: number; readonly from: number }[];
  /** Where the banner goes up, and which way the whole of it looks. */ readonly fire: { readonly x: number; readonly z: number; readonly yaw: number }; /** How far the farthest of it lies from there. */ readonly r: number;
}
/** What of it stands there. `gone`: what somebody has left behind (`trace`); `held`: his banner is up at once, whoever has taken it; `ruin`: what still stands there of the others', and how much of it. */
export interface YardView { readonly side: Side | null; /** In quarters of a stage, 0 to 16. */ readonly level: number; readonly gone: boolean; readonly held?: boolean; /** Of ours on the line (ours/): which way it looks, and whether it is a strong point. */ readonly face?: number; readonly strong?: boolean; readonly ruin?: { readonly of: Side; readonly level: number }; /** The gate of a fort is shut. */ readonly shut?: boolean }
export const viewKeyOf = (v: YardView): string => `${v.side ?? '-'}${v.level}${v.gone ? 'g' : ''}${v.held ? 'h' : ''}${v.face !== undefined ? `.${v.face}${v.strong ? 's' : ''}` : ''}${v.ruin ? `${v.ruin.of[0]}${v.ruin.level}` : ''}${v.shut ? '!' : ''}`;

const THEIRS: readonly (readonly Thing[])[] = [
  [['campfire', 0, 0], ['vhar_post', -2.9, -3.3, 0.4], ['log_pile', 3.9, -2.6, 0.5], ['sack_heap', -3.6, 1.6]],
  [['war_tent', -6.6, -4.4, 0.9], ['war_tent', 1.4, -7.8, -0.1], ['vhar_banner', -2.6, 4.6], ['pelt_rack', -7.8, 1.8, 1.1], ['war_tent', 7.6, -4.4, -1.1], ['vhar_torch', 4.2, 6.4]],
  [['field_stakes', -7.4, 13.2, 0.4], ['field_half_palisade', -1.2, 14.8, 0.06], ['field_stumps', -12, -7], ['field_half_palisade', 5.4, 13.6, -0.22], ['field_lookout', 10.4, -9.2, -0.6], ['field_stakes', 12, 9.8, -0.75], ['field_stumps', -13.4, -9, 1], ['vhar_mask', 5, 9, -0.2], ['bone_pile', -9.4, -9.6]],
  [['vhar_cages', -10.6, -1.8, 1.4], ['war_tent', -4, -12.4, 0.3], ['vhar_mast', 3.2, -12.6], ['weapon_rack', 6, 2.4, -1.2], ['vhar_firetower', -7.4, 6.6]],
];
/** What is left of one that has been taken down. */
const LEFT: readonly Thing[] = [['char_ring', 0, 0], ['field_stumps', -5.8, -4, 0.3], ['field_stumps', 6.4, -6, 1.2], ['field_stakes', -6.8, 12.6, 0.6], ['rubble', 3, -7.4, 0.4, 0.7], ['field_stumps', 9.8, 1.6, 2]];
export const YARD_R = 34;
const SENTRY = [15, 9] as const;

let land: unknown = null; const made = new Map<string, Yard>();
export type Lies = Pick<YardView, 'face' | 'strong'>;
export function yardOf(plan: FrontPlan, p: OutpostDef, side: Side, how: Lies = {}): Yard {
  if (land !== contSites()) { land = contSites(); made.clear(); } const key = `${p.id}:${p.x}:${p.z}:${side}:${side === 'ours' ? `${how.face ?? ''}${how.strong ? 's' : ''}` : ''}`; let y = made.get(key); if (!y) { if (made.size > 160) made.delete(made.keys().next().value!); made.set(key, y = work(plan, p, side, side === 'ours' ? how : {})); } return y;
}
interface Pt { readonly x: number; readonly z: number }
function work(plan: FrontPlan, p: OutpostDef, side: Side, how: Lies): Yard {
  const home = homeOf(plan), rng = mulberry32(hashString(`yard ${p.x} ${p.z} ${side}`)), dice = (a: number, b: number): number => a + (b - a) * rng(), to = atan2(home.x - p.x, home.z - p.z), onLine = how.face !== undefined, yaw = onLine ? yawOf(how.face!) : (side === 'theirs' ? to : to + Math.PI) + dice(-0.35, 0.35), flip = rng() < 0.5 ? -1 : 1;
  const items: YardItem[] = [], solid: Box[] = [], cm = (v: number): number => Math.round(v * 100) / 100, s = sin(yaw), c = cos(yaw);
  const at = (right: number, ahead: number): Pt => ({ x: p.x + right * flip * c + ahead * s, z: p.z - right * flip * s + ahead * c });
  const lies = (q: Pt, r: number): boolean => depthAt(q.x, q.z) < 0.25 && contSlope(q.x, q.z, 2) < 0.62 && !solid.some((b) => beyondBox(b, q.x, q.z) < r);
  const set = (kind: StructureKind, q: Pt, turn: number, size: number, from: number, until: number): void => { items.push({ it: { kind, x: cm(q.x), z: cm(q.z), yaw: turn, s: size, seed: Math.floor(rng() * 1e9) }, from, to: until }); solid.push({ x: q.x, z: q.z, yaw: turn, ...sizeOf(kind, size) }); };
  /** Where it is meant to be, or a step or two beside it: never in the road, in the water, or in something else. */
  const put = (kind: StructureKind, right: number, ahead: number, turn: number, size: number, from: number, until: number): void => {
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4, d = k * 0.8, q = at(right + dice(-0.7, 0.7) + sin(a) * d, ahead + dice(-0.7, 0.7) + cos(a) * d), t = yaw + turn * flip + dice(-0.14, 0.14), b: Box = { x: q.x, z: q.z, yaw: t, ...sizeOf(kind, size) };
      if (depthAt(q.x, q.z) > 0.25 || contSlope(q.x, q.z, 2) > 0.58 || contRoadDistance(q.x, q.z) < Math.min(b.hx, b.hz) + 1 || solid.some((o) => touch(o, b, 0.35))) continue; set(kind, q, t, size, from, until); return;
    }
  };
  const camp = side === 'theirs' && isCampGround(plan, p), list = side === 'theirs' ? (camp ? CAMP : THEIRS) : how.strong ? STRONG : SMALL;
  list.forEach((things, k) => things.forEach(([kind, right, ahead, turn = 0, size = 1], i) => put(kind, right, ahead, turn, size, FLAGS.has(kind) && side === 'ours' ? 0.3 : k + (i + 1) / things.length, k === 2 && ahead > 7 && side === 'theirs' ? 3.99 : 9)));
  // ── What it blocks: two halves of a barricade, one behind the other, so that one gets through on foot and with a wagon, but not at a run ──
  const bar = onLine ? null : barricadeOf(p), wood: StructureKind = side === 'theirs' ? 'field_barricade' : 'barricade', half = sizeOf(wood, 1).hx;
  if (bar) {
    const bs = sin(bar.yaw), bc = cos(bar.yaw), over = (right: number, along: number): Pt => ({ x: bar.x + bc * right + bs * along, z: bar.z - bs * right + bc * along }), n = Math.max(1, Math.round(bar.wide / 2 / (half * 2)));
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const q = over(k * (half * (2 * i + 1) - 0.4), k * 3.3); if (depthAt(q.x, q.z) < 1.2 || bar.what === 'bridge') set(wood, q, bar.yaw + dice(-0.08, 0.08), 1, 1 + (k > 0 ? 0.35 : 0.7), 9); }
    for (const k of [-1, 1]) { const q = over(k * (bar.wide / 2 + 3.4), k * 1.4); if (lies(q, 2.4) && contRoadDistance(q.x, q.z) > 1.5) set('field_stakes', q, bar.yaw + k * 0.3, 0.9, 2.3, 9); }
  }
  // ── A fort: walls round the tents as the ground allows it ──
  if (side === 'theirs') for (const w of wallsOf(side, { x: p.x, z: p.z, yaw }, rng, camp ? CAMP_WALLS : 1)) { const steep = contSlope(w.x, w.z, 2), wet = depthAt(w.x, w.z), road = contRoadDistance(w.x, w.z); /* The wall goes on down the bank and through the shallows: past a gap in it one would walk in beside the shut gate. */ if (w.tower && (steep > 0.85 || wet > 0.6)) continue; /* Where the road goes through them they stand open, and are shut with the gate. */ if (w.kind === 'wall' && road < 1.4) { set(w.is, w, w.yaw, w.s, 3 + w.when, 9); items[items.length - 1] = { ...items.at(-1)!, bar: true }; solid.pop(); continue; } if (w.tower && !lies(w, 1.4)) continue; if (w.is === 'field_palisade') { set('field_half_palisade', w, w.yaw, w.s, 3 + Math.max(0.02, w.when - 0.2), 3 + w.when); solid.pop(); } set(w.is, w, w.yaw, w.s, 3 + w.when, 9); if (w.kind === 'gate') { set('field_palisade', w, w.yaw, 1.02, 3 + w.when, 9); items[items.length - 1] = { ...items.at(-1)!, bar: true }; solid.pop(); } }
  // Nothing stands in the gateway: what had its place there goes when the gate comes.
  const door = items.find((q) => q.it.kind === 'field_gate'); if (door) { const g = door.it, lane: Box = { x: g.x - sin(g.yaw) * 2.6, z: g.z - cos(g.yaw) * 2.6, yaw: g.yaw, hx: 1.9, hz: 4.6 }; items.forEach((q, i) => { if (q.it.kind !== 'field_gate' && q.it.kind !== 'field_palisade' && q.from >= 0 && touch({ x: q.it.x, z: q.it.z, yaw: q.it.yaw, ...sizeOf(q.it.kind, q.it.s) }, lane, 0)) items[i] = { ...q, to: Math.min(q.to, door.from) }; }); }
  // ── And what one finds there when they have gone ──
  const marks: YardItem[] = LEFT.flatMap(([kind, right, ahead, turn = 0, size = 1]): YardItem[] => { const q = at(right, ahead); return depthAt(q.x, q.z) > 0.25 || contSlope(q.x, q.z, 2) > 0.7 || contRoadDistance(q.x, q.z) < 1.5 ? [] : [{ it: { kind, x: cm(q.x), z: cm(q.z), yaw: yaw + turn, s: size, seed: Math.floor(rng() * 1e9) }, from: -1, to: 0 }]; });

  // ── Who is there ──
  const near = (q: Pt, r = 0.6, most = 6): Pt | null => { for (let i = 0; i < 40; i++) { const a = i * 2.399963, d = most * Math.sqrt(i / 40), o = i ? { x: q.x + cos(a) * d, z: q.z + sin(a) * d } : q; if (lies(o, r)) return o; } return null; };
  const posts: Post[] = [], fire = at(0, 0), man = (q: Pt | null, look: number, doing: Post['doing'], pack: number, route?: readonly Pt[]): void => { if (q) posts.push({ x: cm(q.x), z: cm(q.z), yaw: look, doing, pack, ...(route ? { route } : {}) }); };
  const sits = (k: number): void => { const a = yaw + 0.7 + k * 2.1, q = near({ x: fire.x + sin(a) * 2.6, z: fire.z + cos(a) * 2.6 }, 0.5, 3); man(q, a + Math.PI, 'sit', 0); };
  const guard = (k: number): void => { if (bar) { const bs = sin(bar.yaw), bc = cos(bar.yaw), q = near({ x: bar.x + bc * k * 3.2 - bs * 6.4, z: bar.z - bs * k * 3.2 - bc * 6.4 }, 0.6, 5); man(q, bar.yaw, 'watch', 2); } else man(near(at(k * 7.5, 10.5)), yaw, 'watch', 2 + (k > 0 ? 1 : 0)); };
  const round = [at(-13, 5), at(-6, 11), at(6, 11.4), at(13, 4.6)].map((q) => near(q, 0.7, 5)).filter((q): q is Pt => q !== null);
  const hands: Yard['hands'] = side === 'theirs' ? [] : HANDS.flatMap((h) => { const t = !h.strong || how.strong ? items.find((q) => q.it.kind === h.at[0]) : undefined; if (!t) return []; const { x, z, yaw: a } = t.it, q = near({ x: x + h.at[1] * cos(a) + h.at[2] * sin(a), z: z - h.at[1] * sin(a) + h.at[2] * cos(a) }, 0.45, 2); return q ? [{ look: h.look, doing: h.doing, x: cm(q.x), z: cm(q.z), yaw: atan2(x - q.x, z - q.z), from: t.from }] : []; });
  // Ours: up on the platform first, two at the fire, one on his round, and as many again at a strong point, who go wherever one is missing.
  const high = side === 'ours' ? items.find((q) => q.it.kind === 'ours_deck')?.it : undefined; if (high) posts.push({ x: high.x, z: high.z, yaw: high.yaw, doing: 'bow', up: floorOf(high, DECK_M), pack: 1 });
  const top = side === 'ours' && how.strong ? items.find((q) => q.it.kind === 'ours_tower')?.it : undefined; if (top) posts.push({ x: top.x, z: top.z, yaw: top.yaw, doing: 'bow', up: floorOf(top, TOWER_M), pack: 1 });
  const face = (look: number): number => yaw + look * flip, seats = [0, 0];
  if (camp) for (const q of CAMP_POSTS) {
    if ('fire' in q) { const [r, a] = CAMP_FIRES[q.fire], o = at(r, a), t = yaw + 0.7 + seats[q.fire]++ * 1.6; man(near({ x: o.x + sin(t) * 2.7, z: o.z + cos(t) * 2.7 }, 0.5, 3), t + Math.PI, 'sit', q.pack); }
    else if ('gate' in q) { if (bar) guard(q.gate); else man(near(at(q.gate * 7.5, 16.5)), yaw, 'watch', q.pack); }
    else if ('round' in q) { const way = q.round.map(([r, a]) => near(at(r, a), 0.7, 5)).filter((v): v is Pt => v !== null); if (way.length > 1) man(way[0]!, yaw, 'walk', q.pack, way); }
    else man(near(at(...q.at)), face(q.look), 'watch', q.pack);
  }
  if (camp) CAMP_RANKS.forEach(([right, ahead], k) => { const q = near(at(right, ahead), 0.5, 2.5); if (q) posts.push({ x: cm(q.x), z: cm(q.z), yaw, doing: 'watch', pack: 8 + Math.floor(k / 5), rank: true }); });
  /* The one on watch stands so far to one side that whoever takes him on does not have the two at the fire on him as well; and not further ahead, or he would stand before our barricade. */ else { sits(0); sits(1); man(near(at(...SENTRY)), yaw, 'watch', 1); guard(-1); if (round.length > 1) man(round[0]!, yaw, 'walk', 4, round); else guard(1); sits(2); guard(1); man(near(at(-10.5, -4)), yaw - 1.2 * flip, 'watch', 5); man(near(at(10.5, -5)), yaw + 1.2 * flip, 'watch', 5); man(near(at(-3, -10.4)), yaw + Math.PI, 'watch', 6); }
  const all = [...items, ...marks], clears = [{ x: p.x, z: p.z, r: camp ? CAMP_R : 15 }, ...(bar ? [{ x: bar.x, z: bar.z, r: 9 }] : [])];
  return { items: all, posts, clears, hands, fire: { ...fire, yaw }, r: Math.max(YARD_R, ...all.map((q) => hypot(q.it.x - p.x, q.it.z - p.z) + 4)) };
}
const FLAGS: ReadonlySet<StructureKind> = new Set(['banner', 'vhar_banner', 'ours_banner']);
/** What of it stands there now, of one side. */
export function standsAt(y: Yard, v: YardView): Structure[] {
  const at = v.level / 4;
  return y.items.flatMap(({ it, from, to, bar }) => (bar && !v.shut ? [] : from < 0 ? (v.gone && at < 1.5 && !v.ruin ? [it] : []) : v.side && ((from <= at + 1e-6 && at < to) || (v.held && FLAGS.has(it.kind))) ? [it] : []));
}
/** All that stands at a spot, whoever has put it there; and the ground that is trodden bare. */
export function thingsAt(plan: FrontPlan, p: OutpostDef, v: YardView): { structures: Structure[]; clears: Yard['clears'] } {
  if (!v.side && !v.gone && !v.ruin) return { structures: [], clears: [] };
  const y = yardOf(plan, p, v.side ?? 'theirs', v), old = v.ruin && v.ruin.of !== v.side ? yardOf(plan, p, v.ruin.of).items.filter((q) => !q.bar && q.from > 1 && q.from <= v.ruin!.level / 4 && v.ruin!.level / 4 < q.to).map((q) => q.it) : [], own = standsAt(y, v);
  return { structures: [...own.filter((q) => !old.some((o) => hypot(o.x - q.x, o.z - q.z) < 1.6)), ...old], clears: y.clears };
}
