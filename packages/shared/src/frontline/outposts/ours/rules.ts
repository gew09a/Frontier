import { hypot } from '../../../exact.ts';
import type { Lay } from '../front.ts';
import type { Round } from '../men.ts';
import { siteNo } from '../net.ts';
import { standing } from '../ring.ts';
import { warAt, type OutpostsWar, type OutpostWar } from '../state.ts';
import { POST, type Stage } from '../tuning.ts';
import type { Net, OutpostId, Side } from '../types.ts';
import { facesOf, readEnd, runsOf, wallLength, wallMen, wallPlan, wallsOn, type Run, type WallId, type WallPlan } from './ring.ts';
import { OURS } from './tuning.ts';

/**
 * Our own line as time passes: where it runs follows from who has what; it is put up by those who stand there, with timber that comes on wagons, and an old stretch is pulled down only when
 * the new ones before it stand. Every stretch hangs on outposts, every outpost belongs to one strong point (`under`), every strong point to the portal or a place of ours: men and timber
 * come from the level above, and with a strong point gone nobody is relieved at those that belonged to it until another one has taken them over.
 */
export interface WallWar { /** 0 to 1. */ built: number; /** Since when it lies in ruins: they have broken through there. */ ruin?: number }

const plans = new WeakMap<Net, Map<WallId, WallPlan | null>>();
export function planOfWall(net: Net, id: WallId): WallPlan | null { let m = plans.get(net); if (!m) plans.set(net, m = new Map()); let p = m.get(id); if (p === undefined) { if (m.size > 600) m.clear(); m.set(id, p = wallPlan(net, (s) => siteNo(net, s), id)); } return p; }
/** Who belongs to it, as sites, and how many loads it takes: asked for every stretch in every step. */
const staff = new WeakMap<WallPlan, { readonly men: readonly { readonly i: number; readonly men: number }[]; readonly loads: number }>();
function staffOf(net: Net, p: WallPlan): { readonly men: readonly { readonly i: number; readonly men: number }[]; readonly loads: number } { let t = staff.get(p); if (!t) staff.set(p, t = { men: wallMen(p).map((q) => ({ i: siteNo(net, q.id), men: q.men })), loads: (wallLength(p) / 100) * OURS.loads }); return t; }
/** What a stretch hangs on, read off its name. */
const names = new Map<WallId, readonly (readonly [string, number])[]>();
function endsOf(k: WallId): readonly (readonly [string, number])[] { let e = names.get(k); if (!e) { if (names.size > 4000) names.clear(); names.set(k, e = k.split('~').filter((q) => !q.startsWith('@')).map((q) => { const r = readEnd(q); return [r.id, r.face] as const; })); } return e; }
/** Where the border runs is only looked for again when something has changed hands. */
const traced = new WeakMap<Net, { key: string; runs: Run[]; faces: Map<number, number>; /** Where it runs with outposts that look this way. */ look: string; ids: WallId[] }>();
function trace(net: Net, side: readonly (Side | null)[]): { runs: Run[]; faces: Map<number, number>; look: string; ids: WallId[] } {
  let key = ''; for (const s of side) key += s === 'ours' ? '1' : '0'; const had = traced.get(net); if (had?.key === key) return had;
  const runs = runsOf(net, (i) => side[i] === 'ours'), t = { key, runs, faces: facesOf(net, runs), look: '-', ids: [] }; traced.set(net, t); return t;
}
/** So many sixteenths of a turn between two ways to look. */
const apart = (a: number, b: number): number => { const d = Math.abs(a - b) % 16; return Math.min(d, 16 - d); };
/** Where it has to run now. An outpost keeps looking where it has looked as long as a stretch hangs on it, and after that until it is plainly the wrong way: nobody carries his tents round for every camp that is taken. */
export function lineWanted(net: Net, o: OutpostsWar, side: readonly (Side | null)[]): readonly WallId[] {
  const t = trace(net, side), hangs = new Map<string, number>(); for (const k in o.line) for (const [id, face] of endsOf(k)) hangs.set(id, face); for (const [i, f] of t.faces) { const w = warAt(net, o, i); if (w && (w.face === undefined || (apart(w.face, f) > 3 && !hangs.has(net.sites[i]!.id)))) w.face = f; }
  const face = (i: number): number => warAt(net, o, i)?.face ?? hangs.get(net.sites[i]!.id) ?? t.faces.get(i) ?? 0, look = [...t.faces.keys()].map(face).join(); if (look !== t.look) { t.look = look; t.ids = wallsOn(net, t.runs, face); } return t.ids;
}

/** What follows from our line for whoever is sent somewhere (front.ts, `Lay`). */
export interface OurLay { /** Of every site: places at the barricade to its left and right. */ readonly posts: readonly number[]; /** Which share of these can be manned, with as many as there are. */ readonly thin: number; /** So many more men there would be if nobody had fallen and all had come that the front has places for; less than nothing: there are more. */ readonly lacks: number }
export function ourLay(net: Net, o: OutpostsWar, side: readonly (Side | null)[]): OurLay {
  const posts = new Array<number>(net.sites.length).fill(0); let need = 0, have = o.reserve ?? 0;
  for (const id in o.line) { if (o.line[id]!.ruin !== undefined) continue; const p = planOfWall(net, id); if (p) for (const { i, men } of staffOf(net, p).men) if (side[i] === 'ours') { posts[i]! += men; need += men; } }
  net.sites.forEach((s, i) => { if (!s.post || side[i] !== 'ours') return; const w = o.posts[s.post.id]!; have += w.men - (posts[i]! > 0 ? POST.men.ours[3] + (w.under === s.id ? OURS.spare : 0) : w.men); }); for (const b of o.bands) if (b.side === 'ours') have += b.men;
  let waits = OURS.reserve; net.sites.forEach((s, i) => { if (!s.post && side[i] === 'ours') waits += OURS.place; }); return { posts, thin: need > 0 ? Math.max(OURS.thin, Math.min(1, have / need)) : 1, lacks: need + waits - OURS.place - have };
}
export const isStrong = (w: OutpostWar | undefined, id: string): boolean => w?.under === id;
/** How far ours build there, and with how many. */
export function ourWant(l: Lay, i: number, id: OutpostId, w: OutpostWar, worth: number, road: boolean, now: number): { stage: Stage; men: number } {
  const places = l.ours.posts[i]!; if (!l.front[i] && places === 0) return worth < POST.watchWorth || !road ? { stage: 0, men: 0 } : { stage: 1, men: POST.watch };
  let stage = 1; const long = now - (w.front ?? now); while (stage < (worth >= POST.watchWorth ? 4 : 3) && long >= OURS.after[stage + 1]!) stage++; stage = Math.max(stage, Math.floor(w.built + 0.01));
  return { stage: stage as Stage, men: POST.men.ours[stage]! + (places > 0 && isStrong(w, id) ? OURS.spare : 0) + Math.ceil(places * l.ours.thin - 1e-6) };
}
/** Whose men it gets: the strong point it belongs to, as a site; -1: that one is gone, and nobody comes. */
export function backerOf(net: Net, l: Pick<Lay, 'side' | 'fed'>, i: number, w: OutpostWar): number { if (w.under === undefined) return i; const j = siteNo(net, w.under); return j >= 0 && l.side[j] === 'ours' && l.fed[j] ? j : -1; }

/** Who belongs to whom: the best ground first, and whoever is next to it along the line. */
function backed(net: Net, o: OutpostsWar, side: readonly (Side | null)[], runs: readonly Run[], now: number): void {
  const war = (i: number): OutpostWar => warAt(net, o, i)!, id = (i: number): OutpostId => net.sites[i]!.id as OutpostId, ours = (u: OutpostId | undefined): boolean => u !== undefined && side[siteNo(net, u)] === 'ours';
  for (const r of runs) {
    const l = r.sites.filter((i) => net.sites[i]!.post), next = (k: number): number[] => [k - 1, k + 1].map((q) => (r.ring ? (q + l.length) % l.length : q)).filter((q) => q >= 0 && q < l.length && q !== k).map((q) => l[q]!), strong = (i: number): boolean => isStrong(war(i), id(i));
    for (const i of l) { const w = war(i); if (w.under === undefined || ours(w.under)) delete w.lostAt; else w.lostAt ??= now; }
    const free = (i: number): boolean => { const w = war(i); return w.under === undefined || (!ours(w.under) && now - (w.lostAt ?? now) >= OURS.orphan) || (!strong(i) && ours(w.under) && hypot(net.sites[siteNo(net, w.under)]!.x - net.sites[i]!.x, net.sites[siteNo(net, w.under)]!.z - net.sites[i]!.z) > OURS.apart); };
    const open = l.map((i, k) => ({ i, k })).filter(({ i }) => free(i)).sort((a, b) => standing(net.sites[b.i]!.post!) - standing(net.sites[a.i]!.post!) || a.i - b.i);
    for (const { i, k } of open) if (free(i)) { const s = next(k).find(strong), w = war(i); delete w.lostAt; if (s !== undefined) { w.under = id(s); continue; } w.under = id(i); for (const j of next(k)) if (free(j)) { war(j).under = id(i); delete war(j).lostAt; } }
  }
}

/** What is still lacking at each outpost for the stretches on both sides of it, half of each. */
export function lineNeeds(net: Net, o: OutpostsWar): ReadonlyMap<string, number> { const all = new Map<string, number>(); for (const k in o.line) { const w = o.line[k]!; if (w.built >= 1 || w.ruin !== undefined) continue; const p = planOfWall(net, k); if (!p) continue; const each = (staffOf(net, p).loads * (1 - Math.max(OURS.bare, w.built))) / p.on.length; for (const q of p.on) all.set(q.id, (all.get(q.id) ?? 0) + each); } return all; }
/** How much of our line stands at an outpost: the worst of the stretches that hang on it; 1 if none does. */
export function lineAt(net: Net, o: OutpostsWar, id: string): number { let m = 1; for (const k in o.line) { if (!k.includes(id)) continue; const w = o.line[k]!, p = planOfWall(net, k); if (p?.on.some((q) => q.id === id)) m = Math.min(m, w.ruin !== undefined ? 0 : w.built); } return m; }

/** The first morning: they have been digging since the night the portal opened. */
export function beginLine(net: Net, o: OutpostsWar, side: readonly (Side | null)[], now: number): void { o.reserve ??= OURS.reserve; o.line = Object.fromEntries(lineWanted(net, o, side).map((id) => [id, { built: 1 }])); backed(net, o, side, trace(net, side).runs, now); }
/** Once a step. */
export function tendLine(s: Round): void {
  const { net, o, l, now, dt } = s; const fell = o.fell ?? 0, short = l.ours.lacks - fell, had = o.reserve ?? OURS.reserve; if (fell > 0) o.fell = Math.max(0, fell * 0.5 ** (dt / OURS.heals) - dt / OURS.fresh); o.reserve = Math.max(Math.min(had, OURS.reserve), had + short * (1 - 0.5 ** (dt / OURS.calls))); if (!o.line) { beginLine(net, o, l.side, now); return; }
  const line = o.line, want = new Set(lineWanted(net, o, l.side)), war = (id: string): OutpostWar | undefined => o.posts[id as OutpostId], near = (p: WallPlan, q: WallPlan): boolean => hypot((p.from.x + p.to.x - q.from.x - q.to.x) / 2, (p.from.z + p.to.z - q.from.z - q.to.z) / 2) < OURS.near;
  backed(net, o, l.side, trace(net, l.side).runs, now);
  for (const id of want) line[id] ??= { built: 0 };
  for (const id in line) {
    const w = line[id]!, p = planOfWall(net, id); if (!p) { delete line[id]; continue; }
    const held = p.on.every((q) => l.side[siteNo(net, q.id)] === 'ours'), fight = p.on.some((q) => war(q.id)?.fight);
    if (w.ruin !== undefined) { if (want.has(id) && !fight && held && now - w.ruin > OURS.ruin / 8 && p.on.some((q) => (war(q.id)?.men ?? 0) >= 3)) { delete w.ruin; w.built = 0; } else if (now - w.ruin > OURS.ruin) delete line[id]; continue; }
    if (!held) { if (w.built > 0.15) w.ruin = now; else delete line[id]; continue; }
    if (!want.has(id)) {
      // Behind the front: it stays until there is something to stand behind further out, and then its timber goes there.
      if ([...want].some((k) => { const q = planOfWall(net, k); return q && near(p, q) && ((line[k]?.built ?? 0) < OURS.stands || line[k]?.ruin !== undefined); })) continue;
      const much = Math.min(w.built, dt / OURS.strips), at = war(p.on[0]!.id); w.built -= much; if (at) at.stuff += staffOf(net, p).loads * much * OURS.saves; if (w.built <= 1e-6) delete line[id]; continue;
    }
    if (w.built >= 1 || fight) continue; const men = p.on.reduce((m, q) => m + (war(q.id)?.men ?? 0), 0); if (men < 2) continue;
    let more = Math.min(1 - w.built, (dt / OURS.takes) * Math.min(1.3, men / Math.max(4, staffOf(net, p).men.reduce((m, q) => m + q.men, 0)))); const costs = staffOf(net, p).loads;
    // Trees and earth are there; all else has to be brought.
    if (w.built + more > OURS.bare) { const at = p.on.map((q) => war(q.id)).filter((q): q is OutpostWar => q !== undefined).sort((a, b) => b.stuff - a.stuff)[0], paid = Math.min(more, (at?.stuff ?? 0) / costs); if (at) at.stuff -= paid * costs; more = Math.max(paid, Math.min(more, OURS.bare - w.built)); } w.built = Math.min(1, w.built + Math.max(0, more)); if (w.built > 1 - 1e-6) w.built = 1;
  }
}
/** They have come over it where nobody was left. */
export function breakLine(net: Net, o: OutpostsWar, id: OutpostId, now: number): void { for (const k in o.line) if (planOfWall(net, k)?.on.some((q) => q.id === id) && o.line[k]!.ruin === undefined) o.line[k]!.ruin = now; }
