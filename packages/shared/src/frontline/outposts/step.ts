import { hypot } from '../../exact.ts';
import { goneBy } from '../haunts/theirs.ts';
import { homeOf, nodeOf } from '../theatre.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';
import { aloneAt, fightFor } from './ask.ts';
import { layOf, wantOf, yields, type Lay } from './front.ts';
import { grow, leaves, stir } from './grow.ts';
import { hold, OTHER, tendHeld } from './held.ts';
import { blows, etaMs, fallen, following, haul, look, walk, type Round } from './men.ts';
import { forget, holdsOut, tendCut, tendDry, tendShut } from './mesh/cut.ts';
import { tendEmpire } from './mesh/empire.ts';
import { helpTowns } from './mesh/help.ts';
import { inRing } from './mesh/ring.ts';
import { pushTheirs } from './mesh/push.ts';
import { patrolTheirs, sendTheirs } from './mesh/send.ts';
import { netOf, siteNo } from './net.ts';
import { isKey } from './mesh/keys.ts';
import { beginLine, breakLine, tendLine } from './ours/rules.ts';
import { OURS } from './ours/tuning.ts';
import { isHomely, isSettled, newOutposts } from './first.ts';
import { seePushes } from './push/see.ts';
import { PUSH } from './push/tuning.ts';
import { copyOutposts, warAt, type Band, type OutpostsWar, type OutpostWar, type Places, type Push } from './state.ts';
import { answersFor, atFloor, ebb, sizeOfZone } from './pace.ts';
import { CLASH, HEAT, MEN, MESH, PACE, POST, PRESS, STARVES, TAKE } from './tuning.ts';
import type { Net, OutpostId, Side, SiteId } from './types.ts';

/**
 * The front by rules alone: `tendOutposts` lets time pass, `outpostDeed` is what people have done. Both write to what they are given (a copy, `copyOutposts`) and say what has happened.
 * Where somebody looks on men of flesh fight it out and report; everywhere else it goes by numbers. With nobody on nobody marches and nothing falls: only hammers go on.
 */
export type OutpostNews =
  /** Somebody has thrown the others out of it, and has to hold it now. `alone`: nobody can come and join it as things stand (ask.ts, `whyAlone`). */
  | { t: 'outpostTaken'; id: OutpostId; by: Side; was: Side | null; alone?: 'far' | 'between'; /** The place of ours over which there is fighting, and that is why. */ fight?: NodeId }
  /** It is somebody's from now on. `why`: men have come and it is joined to their ground; whoever held it was gone; its men have run off; the ground round it has fallen to them; they have taken it apart and gone; by order. */
  | { t: 'outpost'; id: OutpostId; by: Side | null; was: Side | null; why: 'joined' | 'back' | 'starved' | 'swept' | 'manned' | 'left' | 'order' }
  /** A town of theirs that is being stormed gets help, by whatever way is open. */ | { t: 'helpComes'; node: NodeId }
  /** Shut in, and at the end of their time: one of the enslaved among them walks off. A place of theirs is shut in, or not any more. */
  | { t: 'outpostGoes'; id: OutpostId } | { t: 'shutIn'; node: NodeId; shut: boolean }
  /** Where we push so many of them gather at a camp or a place of theirs, to go for one of ours in so long; and it has come to nothing. */ | { t: 'gathers'; from: SiteId; aim: OutpostId; men: number; ms: number } | { t: 'gathersOff'; from: SiteId; aim: OutpostId }
  | { t: 'outpostAsked'; id: OutpostId; men: number } | { t: 'outpostHeld'; id: OutpostId; by: Side } /** It has grown into its next stage; or so much of it has been taken down again. */ | { t: 'outpostGrown' | 'outpostStripped'; id: OutpostId; by: Side; stage: number } | { t: 'bandOut'; band: number; side: Side; job: Band['job']; why?: Band['why']; men: number; load: number; from: string; to: string; /** How long they will need, if nobody stops them. */ ms: number };
export interface OutpostsAround {
  /** World time; how many are playing; how seriously the land takes us, 0 to 3. */ now: number; online: number; alarm: number; dice: { dice: number };
  /** How many of us are within reach of an outpost, if anybody is. */ near?: Readonly<Partial<Record<OutpostId, number>>>; /** The same, but each of us only once, at the nearest of them: whoever adds them up takes these. */ heads?: Readonly<Partial<Record<OutpostId, number>>>;
  /** Outposts, and bands as `band:<id>`, where men of flesh fight just now: numbers keep out of it. */ seen?: ReadonlySet<string>;
  news: OutpostNews[];
}
const HOUR = 3_600_000, /** How many of us are on counts evened out over some minutes. */ EVENS = 15 * 60_000, /** So long they have sat there already, by how awake the land is. */ STOOD = [0, 1 * HOUR, 24 * HOUR, 96 * HOUR] as const;
/** The first morning, or a war that is older than this front: everybody is where he has always been. */
export function beginOutposts(plan: FrontPlan, p: Places, now: number, alarm = 0): OutpostsWar {
  const net = netOf(plan), home = siteNo(net, homeOf(plan).id), o = newOutposts(plan, p, now); beginLine(net, o, layOf(net, o, p, home).side, now); const lay = layOf(net, o, p, home), l: Lay = { ...lay, ours: { ...lay.ours, thin: 1 } };
  net.sites.forEach((_, i) => {
    const w = warAt(net, o, i); if (!w || !l.fed[i]) return; const long = STOOD[Math.max(0, Math.min(3, alarm)) as 0]; if (l.front[i]) w.front = now - Math.max(long, l.side[i] === 'theirs' && isSettled(net, i) ? MESH.node.after : /* Ours have dug in since the night they came. */ l.side[i] === 'ours' ? OURS.after[3] : 0); else w.rear = now;
    const of = net.sites[i]!.post?.of, old = of && l.side[i] === 'theirs' && !l.camp[i] && !l.front[i] && isKey(net, i) ? MESH.camp.old[Math.min(4, nodeOf(plan, of).ring) as 0] : 0; if (old) { w.built = old; w.men = POST.fort; w.rear = now; return; }
    if (l.camp[i]) { w.camp = now - Math.max(long, MESH.camp.stood); w.built = 2; } const want = wantOf(net, o, l, i, alarm, now); w.men = want.men; w.built = want.stage;
  }); return o;
}

export function tendOutposts(plan: FrontPlan, o: OutpostsWar, p: Places, dt: number, a: OutpostsAround): void {
  const net = netOf(plan), home = siteNo(net, homeOf(plan).id), now = a.now, l = layOf(net, o, p, home); o.crowd = (o.crowd ?? a.online) + (a.online - (o.crowd ?? a.online)) * (1 - 0.5 ** (dt / EVENS)); let own = 0, about = 0; net.sites.forEach((q, i) => { if (l.side[i] !== 'ours' || !q.post) return; own++; if (o.posts[q.post.id]!.fight) about++; }); for (const b of o.bands) if (b.side === 'theirs' && b.job === 'take') about++; ebb(o, now, own); const low = atFloor(o, own, about);
  const ans = answersFor(net, l.side, o.crowd, o), s: Round = { plan, net, o, p, l, now, dt, alarm: a.alarm, ans, low };
  grow(s, (id, what, stage) => a.news.push({ t: what === 'grown' ? 'outpostGrown' : 'outpostStripped', id, by: o.posts[id]!.by!, stage }));
  tendLine(s); walk(s, a.seen ?? NOBODY, (b, i) => arrive(s, a, b, i));
  net.sites.forEach((q, i) => { const w = warAt(net, o, i); if (w && !(w.by === 'theirs' && w.men === 0 && w.built === 0 && !w.fight && !l.front[i] && l.fed[i] && w.dry === undefined)) tend(s, a, q.id as OutpostId, i, w); });
  if (now >= o.lookAt) giveUp(plan, o, p, l);
  // They look round in four rounds, one after the other, each in a step of its own: ours; theirs, who sends whom; their wagons and patrols; and what they do against us.
  for (let k = 0; k < 4 && now >= o.lookAt; k++) {
    o.lookAt = Math.max(o.lookAt, now - MEN.look) + MEN.look / 4; const what = (o.phase = ((o.phase ?? 3) + 1) % 4), was = o.ids, fresh: Round = { ...s, l: layOf(net, o, p, home), urgent: brokenIn(net, o) }; o.turn = what === 0 ? 'ours' : 'theirs';
    if (what === 0) { haul(fresh, 'ours'); look(fresh, 'ours'); } else if (what === 1) { seePushes(fresh, a.heads ?? a.near, now - (o.sawAt ?? now)); o.sawAt = now; sendTheirs({ ...fresh, l: layOf(net, o, p, home) }, a.online); } else if (what === 2) { haul(fresh, 'theirs'); patrolTheirs(fresh); }
    else { const ms = Math.min(5 * 60_000, now - (o.shutAt ?? now)); o.shutAt = now; tendShut(fresh, ms, (node, shut) => a.news.push({ t: 'shutIn', node, shut })); tendEmpire(fresh, ms, a.online); pushTheirs(fresh, a); helpTowns(fresh, a); }
    for (const b of o.bands) if (b.id >= was) a.news.push(outOf(s.plan, b));
  }
}
/** Places of theirs that our line has come to are given up for good. */
export function giveUp(plan: FrontPlan, o: OutpostsWar, p: Places, l: Lay = layOf(netOf(plan), o, p, siteNo(netOf(plan), homeOf(plan).id))): void { const gone = goneBy({ plan, o, p }, l); if (gone.length !== (o.gone?.length ?? 0)) o.gone = gone; }
/** On whose ground there is fighting now: the place behind it gives what it has kept back. */
function brokenIn(net: Net, o: OutpostsWar): ReadonlySet<NodeId> { const out = new Set<NodeId>(); for (const s of net.sites) if (s.post?.of && (o.posts[s.post.id]?.heat ?? 0) >= HEAT.hot) out.add(s.post.of); return out; }
/** So long after the last blow they are still at it. */
const MET_MS = 5 * 60_000;
const NOBODY: ReadonlySet<string> = new Set();
const outOf = (plan: FrontPlan, b: Band): OutpostNews => ({ t: 'bandOut', ms: etaMs(plan, b), band: b.id, side: b.side, job: b.job, ...(b.why ? { why: b.why } : {}), men: b.men, load: b.load, from: b.home, to: b.via.at(-1)! });

const isOurs = (w: OutpostWar): boolean => w.by === 'ours' || w.held?.by === 'ours';
/** It is somebody's from now on. */
function change(s: Round, a: OutpostsAround, id: OutpostId, w: OutpostWar, by: Side | null, why: Extract<OutpostNews, { t: 'outpost' }>['why'], men: number): void {
  if (why !== 'swept') leaves(w, by); const was = w.held ? w.held.was : w.by; Object.assign(w, { by, at: s.now, men, built: why === 'swept' ? w.built : Math.min(w.built, TAKE.left) } satisfies Partial<OutpostWar>); delete w.fight; delete w.idle; delete w.held; delete w.lent; if (by !== 'ours') delete w.won; forget(w); a.news.push({ t: 'outpost', id, by, was, why });
}
/** Thrown out: whoever has lost it hears of it, those behind him as well; and whoever has it now has to hold it. */
function taken(s: Round, a: OutpostsAround, id: OutpostId, i: number, w: OutpostWar, by: Side, men: number): void {
  const was = w.held ? w.held.was : w.by; hold(s, w, by, men); /* Theirs look round at once for who is to close it. */ if (by === 'ours') { s.o.lookAt = s.now; s.o.phase = 0; } stir(s, i, OTHER[by]); stir(s, i, by, 0.5); w.heat = Math.max(w.heat, 1); const alone = by === 'ours' ? aloneAt(s.net, s.l, i) : null; const fight = alone === 'far' ? fightFor(s.plan, s.p, s.net.sites[i]!.post!.of) : null; a.news.push({ t: 'outpostTaken', id, by, was, ...(alone ? { alone } : {}), ...(fight ? { fight } : {}) });
}
function arrive(s: Round, a: OutpostsAround, b: Band, i: number): void {
  const { net, o, p } = s, q = net.sites[i]!, w = warAt(net, o, i), id = q.id as OutpostId;
  if (!w) { if (p.side(q.id as NodeId) === b.side) { if (b.side === 'ours' && o.reserve !== undefined) o.reserve += b.men; else p.move(q.id as NodeId, b.men); o.stock[q.id as NodeId] = (o.stock[q.id as NodeId] ?? 0) + b.load; } return; }
  if (w.by === b.side || w.held?.by === b.side) { /* With men from a town somebody comes who commands. */ if (w.fallen && b.side === 'theirs' && !net.sites[siteNo(net, b.home)]?.post) delete w.fallen; w.men += b.men; w.stuff += b.load; if (w.held && b.job !== 'take') w.held.came = true; return; }
  // Nobody is there who could keep them out.
  if (w.by === null && !w.held) { change(s, a, id, w, b.side, 'manned', b.men); return; }
  // Ours, beside what one of us has just taken: nobody is there any more.
  if (b.side === 'ours' && w.by === 'theirs' && w.men < 0.5 && !w.fight) { change(s, a, id, w, 'ours', 'manned', b.men); return; }
  // Too few to do anything about it, or ours, who go for nobody without us: back to where they have just come from.
  if (b.side === 'ours' || (b.job !== 'take' && b.men < 3)) { sendBack(s, b, b.men, b.load); return; }
  // Those who have gathered for it (push/back.ts) come as one.
  if (b.why === 'back') { w.fight = { left: (w.fight?.left ?? 0) + b.men, came: (w.fight?.came ?? 0) + b.men, from: b.from, at: w.fight?.at ?? s.now }; a.news.push({ t: 'outpostAsked', id, men: Math.round(b.men) }); return; }
  // They were sent for whoever was there. If he is gone, more than are needed go back again: nobody is run over by a crowd that was meant for five of us.
  const here = a.near?.[id] ?? 0, /* Whoever has just fought his way here does not turn round at the door. */ met = b.metAt !== undefined && s.now - b.metAt < MET_MS, most = here > 0 || w.held || met || /* A blow at a closed ring is meant for the ring: it is as large as it has to be for those of us who are about it, and we have heard of it. */ inRing(net, s.o)(i) ? Infinity : Math.max(0, PRESS.alone[Math.max(0, Math.min(3, Math.floor(s.alarm))) as 0] - (w.fight?.left ?? 0)), over = Math.floor(b.men - most);
  if (over >= 1) { sendBack(s, b, over); b.men -= over; if (b.men < 0.5) return; }
  w.fight = { left: (w.fight?.left ?? 0) + b.men, came: (w.fight?.came ?? 0) + b.men, from: b.from, at: w.fight?.at ?? s.now }; a.news.push({ t: 'outpostAsked', id, men: Math.round(b.men) });
}

/** The way they have come, to where they set out from. */
function sendBack(s: Round, b: Band, men: number, load = 0): void {
  const { net, o, p } = s, j = siteNo(net, b.from), at = warAt(net, o, j); if (at?.by === b.side) { at.men += men; at.stuff += load; } else if (!at && p.side(b.from as NodeId) === b.side) { p.move(b.from as NodeId, men); o.stock[b.from as NodeId] = (o.stock[b.from as NodeId] ?? 0) + load; }
}
function tend(s: Round, a: OutpostsAround, id: OutpostId, i: number, w: OutpostWar): void {
  const { l, now, dt, net } = s, seen = a.seen?.has(id) === true, here = a.near?.[id] ?? 0;
  if (w.fight) {
    const f = w.fight, k = Math.min(l.fed[i] ? 4 : 1, Math.floor(w.built + 0.05));
    if (!seen) { const them = { men: f.left }, had = w.men; blows(w, them, dt, CLASH.gives[k]! * (l.fed[i] ? 1 : CLASH.cut), CLASH.spares[k]!); f.left = them.men; w.hitAt = now; if (isOurs(w)) fallen(s.o, had - w.men); }
    if (f.left < 0.5) { delete w.fight; w.men = Math.round(w.men); if (w.by) stir(s, i, w.by, 0.4); w.heat = Math.min(4, w.heat + 0.5); a.news.push({ t: 'outpostHeld', id, by: w.by ?? w.held?.by ?? 'ours' }); }
    else if (w.men < 0.5 && here === 0) {
      if (seen && now - (w.hitAt ?? f.at) < CLASH.falls) return;
      // Round the portal nothing falls: they have come over the barricade there, and are thrown out again by whoever comes up from behind.
      if (w.by === 'ours' && isHomely(s.plan, net, i)) { delete w.fight; breakLine(net, s.o, id, now); return; } const men = Math.max(1, Math.round(f.left));
      // Back in the hands of those who had it a moment ago, or a place of ours that they have to hold now in their turn.
      if (w.held && w.held.was === 'theirs') change(s, a, id, w, 'theirs', 'back', men); else taken(s, a, id, i, w, 'theirs', men);
    }
    return;
  }
  if (w.held) { const { by, was } = w.held, end = tendHeld(s, i, w, here, (b) => a.news.push(outOf(s.plan, b))); if (end === 'joined') change(s, a, id, w, by, 'joined', w.men); else if (end === 'back') change(s, a, id, w, was, 'back', 0); return; }
  if (w.by === 'ours') tire(s, i, w);
  // Taken apart, with nobody left there: open ground, until somebody comes.
  if (w.by === 'theirs' && w.men < 0.5 && w.built <= 0 && yields(net, s.o, l, i)) { change(s, a, id, w, null, 'left', 0); return; }
  if (w.by === 'theirs' && (!l.fed[i] || w.dry !== undefined)) {
    const was = s.o.ids, fate = l.fed[i] ? tendDry(s, i, w) : tendCut(s, i, w, here); if (fate === 'goes') a.news.push({ t: 'outpostGoes', id }); else if (fate) change(s, a, id, w, null, fate, 0); for (const b of s.o.bands) if (b.id >= was) a.news.push(outOf(s.plan, b)); return;
  }
  if (l.fed[i]) { delete w.cut; delete w.gives; }
  // Ours, cut off: nobody can bring them anything any more.
  if (w.by === 'ours' && !l.fed[i] && !s.low) { w.cut ??= now; const n = now - w.cut < holdsOut(l, i, w) ? 0 : Math.floor(now / STARVES) - Math.floor((now - dt) / STARVES); if (n > 0 && w.men > 0) { const had = w.men; w.men = Math.max(0, w.men - n); fallen(s.o, had - w.men); } if (w.men < 0.5 && here === 0) change(s, a, id, w, null, 'starved', 0); return; }
  const next = w.by === null && now - w.at >= TAKE.swept ? net.near[i]!.map((j) => l.side[j]) : []; if (next.length > 0) { if (!next.includes('theirs') && next.includes('ours') && following(s.o)) change(s, a, id, w, 'ours', 'swept', 0); else if (!next.includes('ours') && net.near[i]!.some((j) => l.side[j] === 'theirs' && l.fed[j])) change(s, a, id, w, 'theirs', 'swept', 0); }
}

/** Nobody sits out there for ever: one after the other goes home, and somebody has to walk there in his stead. The further it is from a place of ours, the more of them are on their way at any time. */
function tire(s: Round, i: number, w: OutpostWar): void {
  const { net, plan, p, now, dt } = s, q = net.sites[i]!; if (w.men < 1 || isHomely(plan, net, i)) return; let far = Infinity; for (const n of plan.nodes) if (p.side(n.id) === 'ours') far = Math.min(far, hypot(n.x - q.x, n.z - q.z));
  const every = PACE.tires.after / (1 + far / PACE.tires.far) / (s.l.reach[i] ? 1 : 5) / (q.post!.of ? sizeOfZone(landOf(q.post!.of)) : 1) / w.men, off = i * 977_000; if (Math.floor((now + off) / every) > Math.floor((now - dt + off) / every)) { w.men--; /* He rests at the portal, and goes out there again. */ if (s.o.reserve !== undefined) s.o.reserve++; }
}

export type OutpostDeed =
  /** So many of whoever holds it have fallen; of those who have come for it; of a band on the road. */ | { t: 'fell'; id: OutpostId; n: number; /** One of them was whoever commands there. */ chief?: true } | { t: 'foe'; id: OutpostId; n: number } | { t: 'band'; band: number; n: number }
  /** Somebody of ours has stood there long enough with none of theirs about: our banner is up, and has to be held. */ | { t: 'raise'; id: OutpostId }
  /** So many of theirs leave to look for people of ours behind their line, and are missing there; so many of them are back. If it is not theirs any more they go on to the place behind it. */ | { t: 'lend'; id: OutpostId; n: number } | { t: 'back'; id: OutpostId; n: number; fell: number }
  /** By hand of whoever tries it out, or of the game master: whose it is; and so many come for one of ours at once. */ | { t: 'give'; id: OutpostId; by: Side | null; men?: number; built?: number } | { t: 'attack'; id: OutpostId; n: number }
  /** As if so many of us had just taken whatever of ours lies round there: they see a push, and gather at once. */ | { t: 'press'; id: OutpostId; people: number };
export function outpostDeed(plan: FrontPlan, o: OutpostsWar, p: Places, d: OutpostDeed, a: OutpostsAround): void {
  const net = netOf(plan), l: Lay = layOf(net, o, p, siteNo(net, homeOf(plan).id)), s: Round = { plan, net, o, p, l, now: a.now, dt: 0, alarm: a.alarm, ans: answersFor(net, l.side, o.crowd ?? a.online, o) };
  if (d.t === 'band') { const b = o.bands.find((q) => q.id === d.band); if (b) { if (b.side === 'ours') fallen(o, Math.min(b.men, d.n)); /* Whoever falls on his way to a town that is being stormed is missing there for a while: nobody steps into his place at once. */ if (b.why === 'help') { const to = b.via.at(-1) as NodeId; (o.stopped ??= {})[to] = [...(o.stopped[to] ?? []).filter((h) => a.now - h.at < MESH.help.stops), { at: a.now, men: Math.min(b.men, d.n) }]; } b.men = Math.max(0, b.men - d.n); if (b.men < 0.5) o.bands = o.bands.filter((q) => q !== b); } return; }
  const i = siteNo(net, d.id), w = i < 0 ? null : warAt(net, o, i); if (!w) return;
  if (d.t === 'fell') { if (d.chief && w.by === 'theirs') w.fallen = true; if (isOurs(w)) fallen(o, Math.min(w.men, d.n)); w.men = Math.max(0, w.men - d.n); w.hitAt = a.now; if (w.by) stir(s, i, w.by, 0.05 * d.n); }
  else if (d.t === 'foe') { if (w.fight) { w.fight.left = Math.max(0, w.fight.left - d.n); w.hitAt = a.now; } }
  else if (d.t === 'raise') { if (w.by !== 'ours' && w.held?.by !== 'ours' && w.men < 0.5) { if (w.held?.was === 'ours') { change(s, a, d.id, w, 'ours', 'back', 0); w.won = a.now; } else taken(s, a, d.id, i, w, 'ours', 0); } }
  else if (d.t === 'lend') { const n = Math.min(d.n, w.men); w.men -= n; w.lent = (w.lent ?? 0) + n; }
  else if (d.t === 'back') { if (w.lent === undefined) { const of = net.sites[i]!.post!.of; if (of && p.side(of) === 'theirs') p.move(of, d.n); return; } w.men += d.n; w.lent = Math.max(0, w.lent - d.n - d.fell); if (w.lent < 1e-6) delete w.lent; }
  else if (d.t === 'attack') { if (w.by !== 'ours' && w.held?.by !== 'ours') return; const from = net.near[i]!.find((j) => l.side[j] === 'theirs') ?? i; w.fight = { left: (w.fight?.left ?? 0) + d.n, came: (w.fight?.came ?? 0) + d.n, from: net.sites[from]!.id, at: w.fight?.at ?? a.now }; a.news.push({ t: 'outpostAsked', id: d.id, men: Math.round(w.fight.left) }); }
  else if (d.t === 'press') pressed(s, i, d.people);
  else { change(s, a, d.id, w, d.by, 'order', d.men ?? 0); if (d.built !== undefined) w.built = d.built; }
}
/** By hand: everything of ours near there has just been taken by so many, and the large one of theirs is due. */
function pressed(s: Round, i: number, people: number): void {
  const { net, o } = s, at = net.sites[i]!; net.sites.forEach((q, j) => { const w = warAt(net, o, j); if (w && s.l.side[j] === 'ours' && hypot(q.x - at.x, q.z - at.z) < PUSH.together[0]) w.won = s.now; });
  seePushes(s, { [at.id]: people }, 0); o.sawAt = s.now; const near = (p: Push): number => hypot(p.x - at.x, p.z - at.z), next = [...(o.pushes ?? [])].sort((a, b) => near(a) - near(b))[0]; if (next) o.pushes = o.pushes!.map((p) => (p === next && !p.party ? { ...p, nextAt: s.now, rounds: PUSH.back.rounds.length - 1 } : p));
}
/** Read out of a saved game; null: of another land, or nothing one can read. */
export function outpostsFrom(plan: FrontPlan, v: unknown): OutpostsWar | null {
  const o = v as OutpostsWar | null, net = netOf(plan); if (typeof o !== 'object' || o === null || o.key !== net.key || typeof o.posts !== 'object' || !Array.isArray(o.bands)) return null;
  return net.sites.every((q) => !q.post || (o.posts[q.post.id] && Number.isFinite(o.posts[q.post.id]!.men) && Number.isFinite(o.posts[q.post.id]!.stuff))) && typeof o.stock === 'object' ? copyOutposts(o) : null;
}
