import { HALLS } from '../halls/list.ts';
import { newHalls } from '../halls/rules.ts';
import { wireHalls, type WireHall } from '../halls/wire.ts';
import { placeBefore } from '../outposts/ask.ts';
import { hasNet, netOf, postOf } from '../outposts/net.ts';
import { FRONT_ON } from '../outposts/switch.ts';
import type { OutpostDef } from '../outposts/types.ts';
import type { WireOurs, WireOutpost } from '../outposts/wire.ts';
import { FRONT_PLAN } from '../plan.ts';
import { linkBetween, linksOf } from '../paths.ts';
import type { WireTrouble } from '../incidents/wire.ts';
import { newWar } from '../state.ts';
import { WAR } from '../tuning.ts';
import type { WireLine } from '../line/types.ts';
import { picketsRound } from '../pickets.ts';
import { wireNode, type WireConvoy, type WireNode, type WirePicket } from '../wire.ts';
import type { FrontPlan, NodeId, PicketDef } from '../types.ts';
import type { Stand } from './terms.ts';

/**
 * How the land stands, as quests and people see it. The server and the page both have it in the words of the wire (wire.ts), so both
 * come to the same answer about who is there and what he has to say. A process plays one land, so there is one of these; the rules
 * (told.ts) are handed it and never ask for it themselves.
 */
/** `of`: the place it stands before. */
export interface PostNow { readonly id: string; readonly x: number; readonly z: number; readonly of: NodeId; /** In the ring round us, and not behind it. */ readonly front: boolean; /** How many sit there, about: one or two, a small post, a camp. */ readonly size: PostSize }
export type PostSize = 'watch' | 'post' | 'camp';
const sizeOf = (men: number): PostSize => (men < 3 ? 'watch' : men < 7 ? 'post' : 'camp');
export interface FrontNow { readonly nodes: Readonly<Record<NodeId, WireNode>>; readonly convoys: readonly WireConvoy[]; /** The halls (halls/). */ readonly halls: readonly WireHall[]; /** Trouble behind the lines (incidents/). */ readonly trouble: readonly WireTrouble[]; /** Whose each picket is; one nobody has said anything about is theirs. */ readonly pickets: Readonly<Record<string, WirePicket['by']>>; /** Lines that stand (line/). */ readonly lines: readonly WireLine[]; /** Outposts of theirs with somebody in them, where the front moves (outposts/); null: it does not, or nobody has said anything yet. */ readonly posts: readonly PostNow[] | null; /** Places of theirs, and jobs they come for, that our line has come to: nobody of theirs is there any more (haunts/theirs.ts). */ readonly gone?: readonly string[]; /** Stretches of our own line that stand (`WallId`); left out: nobody has said anything of it. */ readonly works?: readonly string[]; /** Of the real clock: boards change with it. */ readonly hour: number }

/** Until somebody has said something it is the first morning. */
const dawn = (): FrontNow => { const w = newWar(FRONT_PLAN, 0, 1); return { nodes: Object.fromEntries(FRONT_PLAN.nodes.map(({ id }) => [id, wireNode(FRONT_PLAN, w, id)])) as Record<NodeId, WireNode>, convoys: [], halls: wireHalls(newHalls(HALLS), 1, 0), trouble: [], pickets: {}, lines: [], posts: null, hour: hourNow() }; };
const hourNow = (): number => Math.floor(Date.now() / 3_600_000);
let now: FrontNow | null = null;
export const frontNow = (): FrontNow => (now ??= dawn());
/** The same of the halls. */
export function tellOfHalls(halls: readonly WireHall[]): void { now = { ...frontNow(), halls }; }
/** And of whatever has begun behind the lines. */
export function tellOfTrouble(trouble: readonly WireTrouble[]): void { now = { ...frontNow(), trouble }; }
/** Pickets that have changed hands; and all lines there are. */
export function tellPickets(list: readonly WirePicket[]): void { if (list.length) now = { ...frontNow(), pickets: { ...frontNow().pickets, ...Object.fromEntries(list.map((p) => [p.id, p.by])) } }; }
/** Of the front that moves: whoever of theirs sits somewhere. Told anew only when that has changed. */
export function tellPosts(plan: FrontPlan, posts: Iterable<{ readonly d: OutpostDef; readonly w: WireOutpost }>): void {
  const list: PostNow[] = []; for (const { d, w } of posts) if (w.by === 'theirs' && w.men >= 1) list.push({ id: d.id, x: d.x, z: d.z, of: placeBefore(plan, d), front: w.front === true, size: sizeOf(w.men) }); const was = frontNow().posts;
  if (!was || was.length !== list.length || list.some((p, i) => was[i]!.id !== p.id || was[i]!.front !== p.front || was[i]!.size !== p.size)) now = { ...frontNow(), posts: list };
}
/** Of our own line round our ground (outposts/ours): the stretches of it that stand. */
export function tellWorks(line: WireOurs): void { const works = line.flatMap(([id, level]) => (level >= WORKS_STAND ? [id] : [])).sort(), was = frontNow().works; if (!was || was.join() !== works.join()) now = { ...frontNow(), works }; }
/** What they have given up because our line has come to it. */
export function tellGone(gone: readonly string[]): void { if (frontNow().gone?.join() !== gone.join()) now = { ...frontNow(), gone }; }
export const isGone = (v: FrontNow, id: string): boolean => v.gone?.includes(id) ?? false;
/** In eighths of the whole: from here on nobody walks straight across it. */
const WORKS_STAND = 4;
export function tellLines(lines: readonly WireLine[]): void { now = { ...frontNow(), lines }; }
export function tellFront(nodes: Iterable<WireNode>, convoys: readonly WireConvoy[] = frontNow().convoys): void { now = { ...frontNow(), nodes: { ...frontNow().nodes, ...Object.fromEntries([...nodes].map((n) => [n.id, n])) }, convoys, hour: hourNow() }; }

export function standOf(n: Pick<WireNode, 'phase' | 'keeping'>): Stand {
  switch (n.phase) { case 'enemy': return 'theirs'; case 'staging': return 'taken'; case 'contested': return n.keeping ? 'front' : 'taken'; case 'front': return 'front'; default: return 'peace'; }
}
export const isHeld = (v: FrontNow, id: NodeId): boolean => { const s = standOf(v.nodes[id]); return s === 'front' || s === 'peace'; };
/** One of ours is next door: there is a road by which somebody can have come here. */
/** Soldiers of theirs on their way to hold a place of theirs. */
export const soldiersFor = (v: FrontNow, id: NodeId): WireConvoy | undefined => v.convoys.find((c) => !c.ours && !c.hostile && c.via.at(-1) === id);
/** One of ours is next door from which wagons would set out for it. */
export function hasYard(v: FrontNow, id: NodeId): boolean { const least = (FRONT_PLAN.nodes.find((n) => n.id === id)?.ring ?? 0) >= WAR.loading.walls ? 2 : 1; return linksOf(FRONT_PLAN, id).some((l) => isHeld(v, l.to) && v.nodes[l.to].gro >= least); }
export const isNear = (v: FrontNow, id: NodeId): boolean => linksOf(FRONT_PLAN, id).some((l) => isHeld(v, l.to));

/** Of theirs before a place: the outposts of their ring there, or else those behind it; pickets on the roads round it where nothing moves. */
export function picketsBy(v: FrontNow, id: NodeId): readonly { readonly id: string; readonly x: number; readonly z: number }[] { if (!FRONT_ON) return roundIt(v, id); const all = v.posts?.filter((p) => p.of === id) ?? [], front = all.filter((p) => p.front); return front.length ? front : all; }
/** Whether that outpost, or that picket, is one of those before this place. */
export const isBefore = (post: string, id: NodeId): boolean => { if (!FRONT_ON) return picketsRound(FRONT_PLAN, id).some((q) => q.id === post); const d = hasNet(FRONT_PLAN) ? postOf(netOf(FRONT_PLAN), post as OutpostDef['id']) : undefined; return d !== undefined && placeBefore(FRONT_PLAN, d) === id; };
const roundIt = (v: FrontNow, id: NodeId): readonly PicketDef[] => picketsRound(FRONT_PLAN, id).filter((p) => (v.pickets[p.id] ?? 'them') === 'them');
/** The line they hold for this place against one of ours: on which side of it we stand, and whether there is a way through just now. */
/** `road`: one leads through it. Two grounds may meet where none does; those come last, for no wagon ever goes that way and no siege camp stands there. */
export const lineBefore = (v: FrontNow, id: NodeId): readonly { from: NodeId; open: boolean; road: boolean }[] => v.lines.flatMap((l) => { const [a, b] = l.id.split('|') as [NodeId, NodeId], from = a === id ? b : a; return l.held === id && !l.ruin && isHeld(v, from) ? [{ from, open: l.open?.some(([, look]) => look !== 'sally') ?? false, road: linkBetween(FRONT_PLAN, from, id) !== null }] : []; }).sort((a, b) => Number(b.road) - Number(a.road));
