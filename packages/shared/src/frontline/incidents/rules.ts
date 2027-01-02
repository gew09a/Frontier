import { between, roll } from '../dice.ts';
import type { Deed } from '../rules.ts';
import { givenUp } from '../outposts/given.ts';
import { frontOf } from '../outposts/war.ts';
import { isOurs, type War } from '../state.ts';
import { landAt, nodeOf } from '../theatre.ts';
import { FRESH_DICE } from '../dice.ts';
import type { FrontPlan, NodeId, WildDef } from '../types.ts';
import { TROUBLE_PACE, TROUBLES, stageNow } from './kinds.ts';
import type { Trouble, TroubleKind, TroubleNews, Troubles } from './types.ts';

/**
 * Trouble by rules alone, as the war has them (rules.ts): time goes in, what has happened comes out, and nothing else is touched. What it means for the war
 * is given back as deeds, and whoever runs the war does them. The clock of trouble stands still while nobody plays.
 */
export interface TroubleAround { now: number; online: number; /** People at each of them, by its number. */ there?: Readonly<Record<number, number>> }
export interface TroubleAfter { q: Troubles; news: TroubleNews[]; deeds: Deed[] }

export const noTrouble = (now: number, seed = 1): Troubles => ({ now, played: 0, nextAt: TROUBLE_PACE.first, list: [], rest: {}, ids: 1, dice: FRESH_DICE ^ (seed * 7919) });
const copy = (q: Troubles): Troubles => ({ ...q, list: q.list.map((t) => ({ ...t, parts: [...t.parts] })), rest: { ...q.rest } });
export const wildOf = (plan: FrontPlan, place: string): WildDef | undefined => plan.wilds.find((w) => w.id === place);
const paceFor = (online: number): (typeof TROUBLE_PACE.by)[number] => TROUBLE_PACE.by.filter((p) => online >= p.people).at(-1) ?? TROUBLE_PACE.by[0];

/** Whom it would trouble: the place beside it, as long as we have it and nobody is fighting over it. */
const suits = (w: War, node: NodeId, kind: TroubleKind): boolean => { const n = w.nodes[node]; return n !== undefined && TROUBLES[kind].when.includes(n.phase); };
/** A gate of the Vhar stands on no ground of ours (haunts/theirs.ts). Beasts and the dead ask nobody. */
const mayStand = (plan: FrontPlan, w: War, kind: TroubleKind, p: WildDef): boolean => { const f = kind === 'rift' ? frontOf(plan, w) : null; return !f || !givenUp(f, p); };
export interface Opening { kind: TroubleKind; place: WildDef }
/** Where something could begin now. */
export function openings(plan: FrontPlan, w: War, q: Troubles): Opening[] {
  return (Object.keys(TROUBLES) as TroubleKind[]).flatMap((kind) => plan.wilds.filter((p) => p.kind === TROUBLES[kind].where && suits(w, p.near, kind) && mayStand(plan, w, kind, p) && !q.list.some((t) => t.place === p.id) && (q.rest[p.id] ?? 0) <= q.played).map((place) => ({ kind, place })));
}
/** Writes to `q`. */
export function openTrouble(q: Troubles, o: Opening, by: Trouble['by'], news: TroubleNews[], stage = 0): Trouble {
  const t: Trouble = { id: q.ids++, kind: o.kind, place: o.place.id, node: o.place.near, stage: Math.min(stage, TROUBLES[o.kind].stages.length - 1), alone: 0, parts: [], keeper: 'none', touchedAt: null, doesAt: 0, turn: 0, by };
  whole(t); t.doesAt = q.played + (stageNow(t).does?.every ?? 0) / 2;
  q.list.push(t);
  news.push({ t: 'begun', id: t.id });
  return t;
}
/** Everything there is as on its first day. */
function whole(t: Trouble): void { const s = stageNow(t); t.parts = s.parts.at.map(() => 1); t.keeper = 'none'; t.touchedAt = null; t.turn++; }
function end(q: Troubles, t: Trouble, how: 'done' | 'gone' | 'over', news: TroubleNews[], online: number): void {
  q.list = q.list.filter((o) => o !== t);
  q.rest[t.place] = q.played + TROUBLES[t.kind].rest;
  // One has just had some of it: the next one takes its time.
  const [a, b] = paceFor(online).gap; q.nextAt = Math.max(q.nextAt, q.played + between(q, a, b));
  news.push({ t: 'ended', id: t.id, how, was: t });
}

const SLICE = 5000;
export function advanceTrouble(plan: FrontPlan, war: War, was: Troubles, a: TroubleAround): TroubleAfter {
  const q = copy(was), news: TroubleNews[] = [], deeds: Deed[] = [];
  while (q.now < a.now) {
    const dt = Math.min(SLICE, a.now - q.now);
    q.now += dt;
    if (a.online === 0) { q.now = a.now; break; }
    q.played += dt;
    for (const t of [...q.list]) tend(plan, war, q, t, dt, a, news, deeds);
    if (q.played >= q.nextAt) begin(plan, war, q, a.online, news);
  }
  return { q, news, deeds };
}
function begin(plan: FrontPlan, w: War, q: Troubles, online: number, news: TroubleNews[]): void {
  const pace = paceFor(online), all = plan.nodes.filter((n) => n.ring > 0 && isOurs(w.nodes[n.id])).length < TROUBLE_PACE.nodes || q.list.length >= pace.atOnce ? [] : openings(plan, w, q);
  if (!all.length) { q.nextAt = q.played + TROUBLE_PACE.again; return; }
  // By kind first, then by place: a land with many dens has no more of them.
  const kinds = [...new Set(all.map((o) => o.kind))], sum = kinds.reduce((m, k) => m + TROUBLES[k].share, 0);
  let at = roll(q) * sum; const kind = kinds.find((k) => (at -= TROUBLES[k].share) < 0) ?? kinds[0]!, of = all.filter((o) => o.kind === kind);
  openTrouble(q, of[Math.floor(roll(q) * of.length)]!, 'land', news);
  q.nextAt = q.played + between(q, pace.gap[0], pace.gap[1]);
}
/** The place it hurts. Nothing ever comes at the portal itself: there it is the nearest one of ours behind it that is hit. */
export function hurts(plan: FrontPlan, w: War, node: NodeId): NodeId | null {
  if (nodeOf(plan, node).ring > 0) return isOurs(w.nodes[node]) && w.nodes[node].phase !== 'contested' ? node : null;
  const near = plan.ways.filter((o) => o.a === node || o.b === node).map((o) => (o.a === node ? o.b : o.a)).filter((o) => isOurs(w.nodes[o]) && w.nodes[o].phase !== 'contested');
  return near.sort((x, y) => w.nodes[x].garrison - w.nodes[y].garrison || (x < y ? -1 : 1))[0] ?? null;
}
function tend(plan: FrontPlan, w: War, q: Troubles, t: Trouble, dt: number, a: TroubleAround, news: TroubleNews[], deeds: Deed[]): void {
  const people = a.there?.[t.id] ?? 0, stages = TROUBLES[t.kind].stages, s = stageNow(t);
  if (people > 0) return;
  // What it wanted has happened, or the place is not ours any more: whoever has it now may see how he gets on with it.
  const ground = wildOf(plan, t.place); if (ground && !mayStand(plan, w, t.kind, ground)) { end(q, t, 'gone', news, a.online); return; }
  if (!isOurs(w.nodes[t.node])) { end(q, t, 'over', news, a.online); return; }
  if (t.touchedAt !== null && q.played - t.touchedAt > TROUBLE_PACE.mends && (t.parts.includes(0) || t.keeper !== 'none')) { whole(t); news.push({ t: 'mended', id: t.id }); }
  t.alone += dt;
  if (s.until !== null && t.alone >= s.until) {
    if (t.stage + 1 >= stages.length) { end(q, t, 'gone', news, a.online); return; }
    t.stage++; t.alone = 0; whole(t); t.doesAt = q.played + 60_000;
    news.push({ t: 'grown', id: t.id });
    return;
  }
  if (!s.does || q.played < t.doesAt) return;
  t.doesAt = q.played + s.does.every;
  const at = hurts(plan, w, t.node);
  if (!at) return;
  if (s.does.harm === 'breach') deeds.push({ t: 'breach', node: at, men: s.does.n, by: t.place });
  else if (s.does.harm === 'rob') deeds.push({ t: 'robbed', node: at, n: s.does.n });
  // The last two of a place are not taken: they do not sleep any more.
  else if (w.nodes[at].garrison > 2) deeds.push({ t: 'soldier', node: at }); else return;
  news.push({ t: 'does', id: t.id, harm: s.does.harm });
}
/** Places that have a road of theirs at their back: as long as it is open the war is next door to them, whatever the map says. */
export const breached = (plan: FrontPlan, w: War, q: Troubles): NodeId[] => [...new Set(q.list.filter((t) => stageNow(t).does?.harm === 'breach').flatMap((t) => hurts(plan, w, t.node) ?? (nodeOf(plan, t.node).ring > 0 ? t.node : [])))];

export type TroubleDeed =
  /** One of what holds it is broken; whoever came to see is dead; somebody has done something there. */ | { t: 'part'; id: number; i: number } | { t: 'keeper'; id: number } | { t: 'touch'; id: number }
  /** By hand of whoever tries it out, or of the game master. */ | { t: 'open'; kind: TroubleKind; place: string; stage?: number; by: Trouble['by'] } | { t: 'grow'; id: number } | { t: 'end'; id: number };
export function troubleDeed(plan: FrontPlan, was: Troubles, d: TroubleDeed, online = 1): { q: Troubles; news: TroubleNews[] } {
  const q = copy(was), news: TroubleNews[] = [];
  if (d.t === 'open') { const place = wildOf(plan, d.place); if (place && !q.list.some((t) => t.place === place.id)) openTrouble(q, { kind: d.kind, place }, d.by, news, d.stage); return { q, news }; }
  const t = q.list.find((o) => o.id === d.id), s = t && stageNow(t);
  if (!t || !s) return { q, news };
  if (d.t === 'end') { end(q, t, 'gone', news, online); return { q, news }; }
  if (d.t === 'grow') { if (t.stage + 1 < TROUBLES[t.kind].stages.length) { t.stage++; t.alone = 0; whole(t); t.doesAt = q.played + 60_000; news.push({ t: 'grown', id: t.id }); } return { q, news }; }
  t.touchedAt = q.played;
  if (d.t === 'part' && t.parts[d.i] === 1) { t.parts[d.i] = 0; news.push({ t: 'broken', id: t.id, left: partsLeft(t) }); }
  if (d.t === 'keeper' && t.keeper === 'out') t.keeper = 'dead';
  if (s.keeper && t.keeper === 'none' && partsLeft(t) <= s.keeper.left) { t.keeper = 'out'; news.push({ t: 'keeper', id: t.id }); }
  if (partsLeft(t) === 0 && (!s.keeper || t.keeper === 'dead')) end(q, t, 'done', news, online);
  return { q, news };
}
export const partsLeft = (t: Pick<Trouble, 'parts'>): number => t.parts.filter(Boolean).length;
/** Whatever is missing or came from an older version is left out. */
export function troubleFrom(plan: FrontPlan, now: number, saved: unknown): Troubles {
  const fresh = noTrouble(now), s = saved as Partial<Troubles> | null | undefined;
  if (!s || !Array.isArray(s.list)) return fresh;
  return { now, played: s.played ?? fresh.played, nextAt: s.nextAt ?? fresh.nextAt, rest: s.rest ?? {}, ids: s.ids ?? 1, dice: s.dice ?? fresh.dice, list: s.list.filter((t) => t && Object.hasOwn(TROUBLES, t.kind) && wildOf(plan, t.place) !== undefined && landAt(plan, t.node) !== undefined && t.parts?.length === stageNow(t).parts.at.length) };
}
