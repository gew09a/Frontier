import { FRONT_PLAN as plan, SOLDIER_BODIES, TROUBLES, captainOf, foeFor, orSlave, foesAt, homeOf, layout, linksOf, lobesOf, nodeOf, placeOf, siegeSpot, squadsOf, streetsOf, PLACE_SIZE, type Growth, type LayoutMore, type NodeState, type Phase, type PlotKind, type Spot, type WireNode } from '@frontier/shared/frontline';
import { ENEMIES, type EnemyId } from '@frontier/shared';
import { troubleGround } from '../game/troubleGround.ts';
import { showFront, type FrontFeed } from '../render/frontline/feed.ts';
import { warYards } from '../game/warYards.ts';
import { showHalls } from '../render/frontline/halls.ts';
import { showWargates } from '../render/frontline/wargates.ts';

/**
 * A node of the second world as it is in a state: ?mode=continent&world=frontline&node=shore.1,front,2[&plots=1|0.5|palisade:1,shrine:0.4][&weak=0.5][&captain=dead][&load=0.6][&alert=2][&ready=0..3][&place=warcamp: as if it were of that kind][&parts=0..6: of the war camp before a town][&fallen=0,3: camps by number][&won=0..3&done=pitch,beacon: of the streets of a town]
 * [&of=banner|yard|captain|camp0|portal][&right=0&ahead=30&yaw=0][&men=0][&arms=0..2: what our soldiers have on]. Every other node is still theirs. Stands so many metres right of and before what `of` names, looking at it.
 */
const PLOTS: readonly PlotKind[] = ['palisade', 'barracks', 'workshop', 'shrine', 'board'];
/** Everybody who stands in the quarters, about as the rules will have it (places/quarters.ts): `&nosquads=1` leaves them out. */
function crowd(node: (typeof plan.nodes)[number]): { unit: string; x: number; z: number; yaw: number }[] {
  const lobes = lobesOf(node), town = streetsOf(node) !== null, { stands } = PLACE_SIZE[placeOf(node)], keys = town ? [[0, 0.21], [1, 0.25], [2, 0.3]].map(([k, q]) => [`st${k}`, Math.round(stands * q!)] as const) : lobes.map((o, i) => [`q${i}`, Math.round((stands * 0.68 * (o.last ? 1.35 : 1)) / (lobes.length + 0.35))] as const), kinds = ['front:spear', 'front:axe', 'front:spear', 'front:slinger', 'front:axe', 'front:singer', 'front:spear', 'front:breaker'] as const;
  return keys.flatMap(([key, men]) => squadsOf(node, key, men, key !== 'q0').flatMap((q, k) => q.men.map((m, i) => ({ unit: q.kind === 'hard' && i === 0 ? 'front:caller' : orSlave(kinds[(i * 3 + k) % kinds.length]!, Math.abs(m.x * 7.3) % 1, { land: 'shore', man: i, good: node.good }), x: m.x, z: m.z, yaw: m.yaw }))));
}
let feed: FrontFeed | null = null, now: { id: string; state: NodeState; more: LayoutMore } | null = null;
const enemy: NodeState = { phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: 0, growth: 0, goods: {}, plots: {} };
export function placeFront(s: URLSearchParams): { view(s: URLSearchParams): { x: number; z: number; yaw: number }; men(): { unit: string; x: number; z: number; yaw: number }[] } | null {
  const want = s.get('node'); if (!want) return null;
  const [id = homeOf(plan).id, phase = 'front', growth = '1'] = want.split(','), node = plan.nodes.find((n) => n.id === id)!, said = s.get('plots') ?? '', all = Number(said), plots = Object.fromEntries(Number.isFinite(all) && said ? PLOTS.map((k) => [k, all]) : said.split(',').filter(Boolean).map((p) => p.split(':')).map(([k, v]) => [k!, Number(v)]));
  // As if another kind of place stood there: `&place=warcamp`.
  if (s.has('place')) Object.assign(node, { place: s.get('place') });
  now = { id, state: { ...enemy, phase: phase as Phase, growth: Number(growth) as Growth, weak: Number(s.get('weak') ?? 0), captain: (s.get('captain') ?? 'out') as 'out', ready: Number(s.get('ready') ?? 0) as 0, until: s.has('waves') ? 1 : null, plots }, more: { ...(s.has('load') ? { loading: Number(s.get('load')) } : {}), ...(s.has('parts') ? { parts: Number(s.get('parts')), fallen: (s.get('fallen') ?? '').split(',').filter(Boolean).map(Number) } : {}), ...(s.has('won') || s.has('done') ? { street: { won: Number(s.get('won') ?? 0), done: (s.get('done') ?? '').split(',').filter(Boolean) } } : {}) } };
  feed ??= showFront(plan, (n) => (n === now!.id ? now! : { state: enemy })); feed.changed();
  const l = layout(node, now.state, now.more), of = s.get('of') ?? 'banner', about: Spot = of === 'portal' ? plan.portal : of === 'yard' ? node.yard : of === 'captain' ? node.captain : of.startsWith('camp') ? node.camps[Number(of.slice(4))]! : of.startsWith('plot') ? node.plots[Number(of.slice(4))]! : node.banner;
  return {
    view(q) { const c = Math.cos(about.yaw), n = Math.sin(about.yaw), right = Number(q.get('right') ?? 0), ahead = Number(q.get('ahead') ?? 30); return { x: about.x + c * right + n * ahead, z: about.z - n * right + c * ahead, yaw: about.yaw + Math.PI + (Number(q.get('yaw') ?? 0) * Math.PI) / 180 }; },
    men: () => [...(now!.state.phase === 'enemy' && !s.has('nosquads') ? crowd(node) : []), ...l.people.map((p) => ({ unit: p.look, x: p.x, z: p.z, yaw: p.yaw })), ...l.posts.slice(0, 8).map((p, i) => ({ unit: `${SOLDIER_BODIES[i % SOLDIER_BODIES.length]}(ours/${Number(s.get('arms') ?? i % 3)})`, x: p.x, z: p.z, yaw: p.yaw })), ...l.foes.filter((f) => (f.stage !== undefined ? f.stage >= Number(s.get('won') ?? 0) && Number(f.key.split('.')[2]) < 2 : f.steps ? now!.state.ready! >= f.steps[0] && now!.state.ready! <= f.steps[1] : f.from <= Number(s.get('alert') ?? 0))).map((f) => { const e = ENEMIES[(f.up !== undefined ? 'front:slinger' : f.role === 'captain' ? captainOf(node) : foeFor(f.role, 12, Math.abs(f.x * 7.3) % 1)) as EnemyId]!; return { unit: e.id, x: f.x, z: f.z, yaw: f.yaw }; })],
  };
}

let yards = false;
/** A picket, or our siege camp before a place: ?mode=continent&world=frontline&yard=<its id, or its number>,them|ours|none or &yard=shore.2,0..1[,rams] (how far it is built) [&right=0&ahead=26&yaw=0]. */
export function placeYard(s: URLSearchParams): ReturnType<typeof placeFront> {
  const want = s.get('yard'); if (!want) return null;
  const [which = '0', how = 'them', rams = '0'] = want.split(','), n = plan.nodes.find((q) => q.id === which), p = plan.pickets.find((q) => q.id === which) ?? plan.pickets[Number(which)] ?? plan.pickets[0]!, from = n && linksOf(plan, n.id).map((l) => nodeOf(plan, l.to)).sort((a, b) => a.ring - b.ring)[0]!.id;
  if (!yards) { yards = true; showHalls(warYards, 'front yards'); }
  if (n) warYards.set([{ id: n.id, phase: 'enemy', siege: { goods: 99, need: 99, built: Number(how), rams: Number(rams), of: 4, next: 0, from: from! } } as unknown as WireNode]); else warYards.set([], [{ id: p.id, by: how as 'them', men: 0 }]);
  const at = n ? siegeSpot(plan, n.id, from!)! : p, men = n || how === 'ours' ? [0, 1, 2, 3].map((i) => ({ unit: `${SOLDIER_BODIES[i % SOLDIER_BODIES.length]}(ours/${i % 3})`, x: at.x + Math.sin(at.yaw + (i - 1.5) * 1.1) * 4.2, z: at.z + Math.cos(at.yaw + (i - 1.5) * 1.1) * 4.2, yaw: at.yaw + (i - 1.5) * 1.1 })) : [];
  return { view(q) { const c = Math.cos(at.yaw), k = Math.sin(at.yaw), right = Number(q.get('right') ?? 0), ahead = Number(q.get('ahead') ?? 26); return { x: at.x + c * right + k * ahead, z: at.z - k * right + c * ahead, yaw: at.yaw + Math.PI + (Number(q.get('yaw') ?? 0) * Math.PI) / 180 }; }, men: () => men };
}

let gates = false;
/** A war gate as it stands at one of its places: ?mode=continent&world=frontline&wargate=0,2[,1: one drum left][&right=0&ahead=26&yaw=0][&men=0]. */
export function placeGate(s: URLSearchParams): ReturnType<typeof placeFront> {
  const want = s.get('wargate'); if (!want) return null;
  const [which = '0', stage = '0', left = '3'] = want.split(','), all = plan.wilds.filter((w) => w.kind === 'rift'), p = all.find((w) => w.id === which) ?? all[Number(which)] ?? all[0]!, look = Number(stage), n = Number(left);
  troubleGround.set([{ id: 1, kind: 'rift', place: p.id, node: p.near, stage: look, left: n, of: 3 }]); if (!gates) { gates = true; showWargates(troubleGround, 0); }
  const foes = foesAt(p, { id: 1, kind: 'rift', place: p.id, node: p.near, stage: look, alone: 0, parts: [0, 1, 2].map((i) => (i < n ? 1 : 0)), keeper: TROUBLES.rift.stages[look]!.keeper && n < 2 ? 'out' : 'none', touchedAt: null, doesAt: 0, turn: 0, by: 'land' });
  return {
    view(q) { const c = Math.cos(p.yaw), k = Math.sin(p.yaw), right = Number(q.get('right') ?? 0), ahead = Number(q.get('ahead') ?? 26); return { x: p.x + c * right + k * ahead, z: p.z - k * right + c * ahead, yaw: p.yaw + Math.PI + (Number(q.get('yaw') ?? 0) * Math.PI) / 180 }; },
    men: () => foes.map((f) => ({ unit: f.who, x: f.x, z: f.z, yaw: f.yaw })),
  };
}
