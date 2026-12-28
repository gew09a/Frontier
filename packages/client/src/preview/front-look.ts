import { LAID, LAID_WAYS } from '../../../shared/src/frontline/laid.ts';
import { layout, type FrontPlan, type Good, type Growth, type LayoutMore, type NodeDef, type NodeState, type Phase, type PlotKind, type Spot } from '@frontier/shared/frontline';
import { ENEMIES } from '@frontier/shared';
import { showFront, type FrontFeed } from '../render/frontline/feed.ts';

/**
 * A node of the second world as it is in a state: ?mode=continent&world=frontline&node=n1,front,2[&plots=1|0.5|palisade:1,shrine:0.4][&weak=0.5][&captain=dead][&load=0.6][&alert=2]
 * [&of=banner|yard|captain|camp0|portal][&right=0&ahead=30&yaw=0][&men=0]. Every other node is still theirs. Stands so many metres right of and before what `of` names, looking at it.
 */
const PLOTS: readonly PlotKind[] = ['palisade', 'barracks', 'workshop', 'shrine', 'board'], GOODS: readonly Good[] = ['grain', 'horn', 'hides', 'iron', 'timber', 'salt', 'stone', 'herbs', 'iron'], RINGS = [0, 1, 1, 2, 2, 2, 3, 3, 4] as const, SIZES: Readonly<Record<PlotKind, readonly [number, number]>> = { palisade: [8, 8], barracks: [13, 9], workshop: [10, 9], shrine: [8, 7], board: [9, 7] };
const at = ([x, z, yaw]: readonly [number, number, number]): Spot => ({ x, z, yaw });
/** Out of what the land's own script has laid, until frontline/plan.ts is there. */
function drafted(): FrontPlan {
  const keys = Object.keys(LAID) as (keyof typeof LAID)[], id = (k: string): NodeDef['id'] => `n${keys.indexOf(k as keyof typeof LAID)}` as NodeDef['id'], portal: Spot = { x: LAID.threshold.x - 34, z: LAID.threshold.z - 8, yaw: LAID.threshold.yaw };
  const nodes = keys.map((k, i): NodeDef => { const l = LAID[k]; return { id: id(k), name: k, blurb: '', x: l.x, z: l.z, r: l.r, ring: RINGS[i]!, good: GOODS[i]!, banner: { x: l.x, z: l.z, yaw: l.yaw }, captain: at(l.captain), camps: l.camps.map((c) => ({ ...at(c), r: 14 })), yard: at(l.yard), plots: PLOTS.map((kind, j) => ({ kind, ...at(l.plots[j]!), w: SIZES[kind][0], d: SIZES[kind][1] })), landmark: i ? { x: l.x, z: l.z, yaw: 0, kind: 'none' } : { ...portal, kind: 'portal' } }; });
  return { nodes, ways: LAID_WAYS.map((w) => ({ a: id(w.a), b: id(w.b), points: w.points })), wilds: [], start: nodes[0]!.banner, portal };
}
let plan: FrontPlan | null = null, feed: FrontFeed | null = null, now: { id: string; state: NodeState; more: LayoutMore } | null = null;
const enemy: NodeState = { phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 0, garrison: 0, growth: 0, goods: {}, plots: {} };
const FOES: Readonly<Record<string, string>> = { foot: 'host:levy', shot: 'host:crossbow', heavy: 'host:ganger', caster: 'host:stoker', beast: 'host:hound', captain: 'host:camp_sergeant' };
export function placeFront(s: URLSearchParams): { view(s: URLSearchParams): { x: number; z: number; yaw: number }; men(): { unit: string; x: number; z: number; yaw: number }[] } | null {
  const want = s.get('node'); if (!want) return null; plan ??= drafted();
  const [id = 'n0', phase = 'front', growth = '1'] = want.split(','), node = plan.nodes.find((n) => n.id === id)!, said = s.get('plots') ?? '', all = Number(said), plots = Object.fromEntries(Number.isFinite(all) && said ? PLOTS.map((k) => [k, all]) : said.split(',').filter(Boolean).map((p) => p.split(':')).map(([k, v]) => [k!, Number(v)]));
  now = { id, state: { ...enemy, phase: phase as Phase, growth: Number(growth) as Growth, weak: Number(s.get('weak') ?? 0), captain: (s.get('captain') ?? 'out') as 'out', until: s.has('waves') ? 1 : null, plots }, more: s.has('load') ? { loading: Number(s.get('load')) } : {} };
  feed ??= showFront(plan, (n) => (n === now!.id ? now! : { state: enemy })); feed.changed();
  const l = layout(node, now.state, now.more), of = s.get('of') ?? 'banner', about: Spot = of === 'portal' ? plan.portal : of === 'yard' ? node.yard : of === 'captain' ? node.captain : of.startsWith('camp') ? node.camps[Number(of.slice(4))]! : of.startsWith('plot') ? node.plots[Number(of.slice(4))]! : node.banner;
  return {
    view(q) { const c = Math.cos(about.yaw), n = Math.sin(about.yaw), right = Number(q.get('right') ?? 0), ahead = Number(q.get('ahead') ?? 30); return { x: about.x + c * right + n * ahead, z: about.z - n * right + c * ahead, yaw: about.yaw + Math.PI + (Number(q.get('yaw') ?? 0) * Math.PI) / 180 }; },
    men: () => [...l.people.map((p) => ({ unit: p.look, x: p.x, z: p.z, yaw: p.yaw })), ...l.posts.slice(0, 8).map((p) => ({ unit: 'guard', x: p.x, z: p.z, yaw: p.yaw })), ...l.foes.filter((f) => f.from <= Number(s.get('alert') ?? 0)).map((f) => { const e = (ENEMIES as Readonly<Record<string, { id: string; body?: string }>>)[FOES[f.role]!]!; return { unit: e.body ?? e.id, x: f.x, z: f.z, yaw: f.yaw }; })],
  };
}
