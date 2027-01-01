import { hypot } from '../../../exact.ts';
import { between } from '../../dice.ts';
import type { NodeDef, NodeId } from '../../types.ts';
import { setOut, type Round } from '../men.ts';
import { siteNo } from '../net.ts';
import { curve } from '../pace.ts';
import { PUSH } from '../push/tuning.ts';
import { warAt, type Band, type OutpostsWar, type Party, type TownWar } from '../state.ts';
import type { OutpostsAround } from '../step.ts';
import { MESH, PACE, PRESS } from '../tuning.ts';
import type { Net, OutpostId } from '../types.ts';
import { backingOf } from './mesh.ts';
import { canGive, nextOf } from './send.ts';
import { chainTo, spread } from './spread.ts';

/**
 * Against a ring of ours that has closed round a place. The owner, 31 December: "encircling means that the node points are taken and held against defensive pushbacks from the city itself trying to retain
 * connection". So it is the town that strikes, and every third time somebody from outside: one blow after the other, each of them large, heard of some minutes before, and paid for. What a town sends out
 * is missing in it when it is stormed, for nobody gets in any more. Everybody else leaves the ring alone (`inRing`).
 */
export const inRing = (net: Net, o: Pick<OutpostsWar, 'towns'>): ((site: number) => boolean) => { const all = new Set<number>(); for (const t of Object.values(o.towns ?? {})) if (t.cut !== undefined) for (const id of t.ring ?? []) all.add(siteNo(net, id)); return (i) => all.has(i); };
/** Of ours right round the ground that a place which is shut in still has; and whatever of ours looks outward behind these, for a ring has two sides. */
export function ringOfTown(s: Pick<Round, 'net' | 'o' | 'l'>, id: NodeId): OutpostId[] { const { net, o, l } = s, { part } = backingOf(net, o, l), at = net.sites[siteNo(net, id)]!, me = part[siteNo(net, id)]!; return net.sites.flatMap((q, i) => (q.post && l.side[i] === 'ours' && (net.near[i]!.some((j) => part[j] === me) || (l.front[i] && hypot(q.x - at.x, q.z - at.z) < MESH.ring.belt)) ? [q.post.id] : [])); }

/** How many of us are about the ring: at its posts, or between them and the walls; the most there have been in the last minutes (`evens`), for somebody is always on his way from one to the next. */
function usAt(s: Round, a: OutpostsAround, d: NodeDef, t: TownWar): number {
  const heads = a.heads ?? a.near, now = Math.max((t.ring ?? []).reduce((m, id) => m + (heads?.[id] ?? 0), 0), s.p.about?.(d.id) ?? 0); if (now >= (t.us ?? 0) || s.now - (t.sawAt ?? 0) > MESH.ring.evens) { t.us = now; t.sawAt = s.now; } return t.us!;
}
/** Once a round, for a place that is shut in, or was until a moment ago. */
export function strikes(s: Round, a: OutpostsAround, d: NodeDef, t: TownWar): void {
  const q = MESH.ring, { now } = s, us = usAt(s, a, d, t), off = (): void => { if (t.blow?.told) a.news.push({ t: 'gathersOff', from: t.blow.at, aim: t.blow.aim }); delete t.blow; t.sallyAt = now + q.again; };
  if (t.blow) {
    if (now < t.blow.until) return; const way = wayOf(s, d, t.blow.at, siteNo(s.net, t.blow.aim)), from = siteNo(s.net, t.blow.at), town = t.blow.at === d.id, men = Math.min(t.blow.men, /* Those they wanted to meet have gone home. */ us < 1 || a.online <= 0 ? q.few[1] : Infinity, town ? liesReady(s, d) : canGive(s, from, true));
    // What they wanted is not ours any more, or is being fought over: another one, from where they stand.
    if (!way || !open(s, a, siteNo(s.net, t.blow.aim)) || (us < 1 && tired(s, siteNo(s.net, t.blow.aim)))) { const next = aimFor(s, a, d, t, from); if (next === null || t.blow.turned) { off(); return; } t.blow = { ...t.blow, aim: s.net.sites[next]!.id as OutpostId, turned: true }; return; } if (men < q.least) { off(); return; }
    leave(s, d, t.blow, way, men); delete t.blow; t.blows = (t.blows ?? 0) + 1; t.sallyAt = now + between(a.dice, q.every[0], q.every[1]) * (a.online <= 0 ? PACE.night.asleep : us < 1 ? q.alone : 1) - q.gathers; return;
  }
  if (now < t.sallyAt) return; const storm = (s.p.stormed?.(d.id) ?? 0) > 0, size = storm || us < 1 || a.online <= 0 ? between(a.dice, q.few[0], q.few[1]) : curve(Math.max(us, PUSH.back.us[0]), PUSH.back.us, PUSH.back.men) * between(a.dice, 0.92, 1.05), outside = ((t.blows ?? 0) + 1) % q.outside === 0;
  // While it is being stormed nobody marches out of it.
  const next = outside ? fromOutside(s, a, d, t, size) ?? (storm ? null : fromTown(s, a, d, t, size)) : storm ? fromOutside(s, a, d, t, size) : fromTown(s, a, d, t, size);
  // The town has nobody to spare this time: its turn goes by. Nobody at all: they look again soon.
  if (!next) { const spent = !outside && !storm; if (spent) t.blows = (t.blows ?? 0) + 1; t.sallyAt = now + (spent ? between(a.dice, q.every[0], q.every[1]) : q.again); return; }
  const told = us >= 1 && a.online > 0; t.blow = { ...next, since: now, until: now + q.gathers, ...(told ? { told: true as const } : {}) }; if (told) a.news.push({ t: 'gathers', from: next.at, aim: next.aim, men: next.men, ms: q.gathers });
}
type Blow = Pick<Party, 'at' | 'aim' | 'men'>;
/** One of ours they may come at just now. */
const open = (s: Round, a: OutpostsAround, i: number): boolean => { const w = warAt(s.net, s.o, i); return w !== null && s.l.side[i] === 'ours' && !w.fight && s.now - w.at >= PRESS.grace && !(s.low && !(a.near?.[s.net.sites[i]!.id as OutpostId] ?? 0)); };
/**
 * With nobody of us about the ring holds by itself, as far as it has been dug in: whoever comes then tries every one of its posts, and not the one that has just been weakened again and again; that one they leave alone until it has its
 * men back. What has not been dug in yet they take.
 */
export const tired = (s: Round, i: number): boolean => { const w = warAt(s.net, s.o, i)!; return w.built >= MESH.ring.dug && w.men < MESH.ring.mans; };
/** Whether anybody of us is about a ring that is closed and to which this post belongs; null: it belongs to none. */
export function watched(s: Pick<Round, 'net' | 'o'>, i: number): boolean | null { const id = s.net.sites[i]!.id; for (const t of Object.values(s.o.towns ?? {})) if (t.cut !== undefined && t.ring?.includes(id as OutpostId)) return (t.us ?? 0) >= 1; return null; }
/** Over their own ground, on their side of the ring. */
function wayOf(s: Round, d: NodeDef, at: Party['at'], aim: number): number[] | null { const { net, l } = s, { part } = backingOf(net, s.o, l), from = siteNo(net, at), me = part[from]!; if (me < 0) return null; const q = spread(net, [from], (j) => j === aim || (l.side[j] === 'theirs' && part[j] === me), at === d.id ? 2000 : MESH.ring.town); const way = chainTo(q, aim); return way.length > 1 ? way : null; }
/** Which of the ring: where few stand and little is built, and not every time the same. */
function aimFor(s: Round, a: OutpostsAround, d: NodeDef, t: TownWar, from: number): number | null {
  const { net, o, l } = s, { part } = backingOf(net, o, l), me = part[from]!; let best: number | null = null, most = -Infinity;
  for (const id of t.ring ?? []) { const i = siteNo(net, id); if (!open(s, a, i) || !net.near[i]!.some((j) => part[j] === me && me >= 0)) continue; const w = warAt(net, o, i)!, alone = (t.us ?? 0) < 1; if (alone && tired(s, i)) continue; const v = between(a.dice, 0, 5) - (alone ? 0 : w.men * 0.35 + w.built * 0.5); if (v > most && wayOf(s, d, net.sites[from]!.id, i)) { most = v; best = i; } } return best;
}
/** So many could leave the town: of those who lie ready in it all but the ones it keeps for its own walls. */
const liesReady = (s: Round, d: NodeDef): number => (s.p.ready ? Math.max(0, Math.floor(s.p.ready(d.id) - MESH.ring.keeps * (s.p.whole?.(d.id) ?? 0))) : canGive(s, siteNo(s.net, d.id), true));
function fromTown(s: Round, a: OutpostsAround, d: NodeDef, t: TownWar, size: number): Blow | null {
  const men = Math.min(Math.round(size), liesReady(s, d)), from = siteNo(s.net, d.id); if (men < Math.max(MESH.ring.least, size * MESH.ring.share)) return null; const aim = aimFor(s, a, d, t, from); return aim === null ? null : { at: d.id, aim: s.net.sites[aim]!.id as OutpostId, men };
}
/** A camp beyond the ring that has enough of them; else the next town that has; else the camp that has most. */
function fromOutside(s: Round, a: OutpostsAround, d: NodeDef, t: TownWar, size: number): Blow | null {
  const { net, o, l } = s, q = MESH.ring, { part } = backingOf(net, o, l), me = part[siteNo(net, d.id)]!, want = Math.round(size), aims = (t.ring ?? []).map((id) => siteNo(net, id)).filter((i) => open(s, a, i) && !((t.us ?? 0) < 1 && tired(s, i)) && net.near[i]!.some((j) => l.side[j] === 'theirs' && l.fed[j] && part[j] !== me)); if (!aims.length) return null;
  const { far, from } = spread(net, aims, (j) => l.side[j] === 'theirs' && l.fed[j]! && part[j] !== me, q.town); let camp = -1, town = -1, last = -1;
  net.sites.forEach((p, k) => { if (!(far[k]! < Infinity) || l.side[k] !== 'theirs' || (p.post && !l.camp[k])) return; const can = canGive(s, k, true), full = can >= want * q.share; if (p.post) { if (far[k]! > q.camp) return; if (full && (camp < 0 || far[k]! < far[camp]!)) camp = k; if (can >= q.least && (last < 0 || can > canGive(s, last, true))) last = k; } else if (full && (town < 0 || far[k]! < far[town]!)) town = k; });
  const k = camp >= 0 ? camp : town >= 0 ? town : last; return k < 0 ? null : { at: net.sites[k]!.id, aim: net.sites[from[k]!]!.id as OutpostId, men: Math.min(want, canGive(s, k, true)) };
}
function leave(s: Round, d: NodeDef, b: Blow, way: readonly number[], men: number): void {
  const { net, o, now } = s, from = way[0]!, w = warAt(net, o, from);
  // Out of the town go those who lie ready in it: whoever keeps its streets stays, and nobody takes the place of those who have gone.
  if (b.at === d.id) { const ids = way.map((i) => net.sites[i]!.id), band: Band = { id: o.ids++, side: 'theirs', job: 'take', why: 'sally', men, came: men, load: 0, home: d.id, from: d.id, via: ids.slice(1), at: 0 }; if (s.p.call) s.p.call(d.id, men); else s.p.move(d.id, -men); o.bands.push(band); return; }
  setOut(s, 'theirs', 'take', from, nextOf(way), way.at(-1)!, men).why = w ? 'retake' : 'relief'; if (w) w.short = now + PUSH.back.short;
}
/** For the map and the board: who gathers against a ring, and when they come. */
export const blowsOf = (o: Pick<OutpostsWar, 'towns'>): Party[] => Object.values(o.towns ?? {}).flatMap((t) => (t.blow?.told ? [t.blow] : []));
