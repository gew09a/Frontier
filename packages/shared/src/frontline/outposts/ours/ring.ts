import { atan2, cos, hypot, sin } from '../../../exact.ts';
import type { Net, SiteId } from '../types.ts';
import { OURS } from './tuning.ts';

/**
 * Where our own line runs: from one outpost of ours at the front to the next, all the way round our ground, and at both ends down to the sea, the river or the cliff that does it for us
 * (the owner, 31 December). Read off the border of the net.
 */
/**
 * What a stretch is called says all there is to know of where it lies, so that both sides of the wire lay it out alike: `o12.3~o40.5` from the one outpost to the other, with the enemy on the
 * left hand; the number behind the dot is which way the outpost looks, in sixteenths of a turn. `o12.3~@310,-540`: to where nobody gets round any more, `@310,-540~o12.3` from there;
 * `@1,2~@3,4~o12.3`: across a gap in the ground of one, from end to end.
 */
export type WallId = string;
export interface Spot { readonly x: number; readonly z: number }
export interface WallPlan { readonly id: WallId; readonly from: Spot; readonly to: Spot; /** The outposts it hangs on, and which end is theirs. */ readonly on: readonly { readonly id: SiteId; readonly end: 0 | 1 }[]; /** An end that runs out into water or rock. */ readonly open: readonly [boolean, boolean] }
/** A run of the border: our outposts one after the other; `a` and `b` where it begins and ends, if it is not closed. */
export interface Run { readonly sites: readonly number[]; readonly ring: boolean; readonly a: Spot; readonly b: Spot }
/** Shorter than this nobody notices it. */
const LEAST_M = 13;
const far = (p: Spot, q: Spot): number => hypot(p.x - q.x, p.z - q.z);
export function runsOf(net: Net, mine: (site: number) => boolean): Run[] {
  const [n, x0, z0, step] = net.grid, N = n + 1, own = net.sites.map((_, i) => mine(i)), whose = (c: number, r: number): number => (c < 0 || r < 0 || c >= n || r >= n ? -1 : net.owner[r * n + c]!), other = (q: number): boolean => q >= 0 && !own[q];
  // Edges of squares with ours on the right and somebody else's on the left, by the corner they set out from.
  const on = new Map<number, { to: number; site: number }[]>(), into = new Map<number, number>(), add = (a: number, b: number, site: number): void => { const l = on.get(a), e = { to: b, site }; if (l) l.push(e); else on.set(a, [e]); into.set(b, (into.get(b) ?? 0) + 1); };
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const s = net.owner[r * n + c]!; if (s < 0 || !own[s]) continue; const at = (i: number, j: number): number => j * N + i;
    if (other(whose(c, r - 1))) add(at(c, r), at(c + 1, r), s); if (other(whose(c + 1, r))) add(at(c + 1, r), at(c + 1, r + 1), s);
    if (other(whose(c, r + 1))) add(at(c + 1, r + 1), at(c, r + 1), s); if (other(whose(c - 1, r))) add(at(c, r + 1), at(c, r), s);
  }
  const spot = (c: number): Spot => ({ x: x0 + ((c % N) - 0.5) * step, z: z0 + (Math.floor(c / N) - 0.5) * step }), out: Run[] = [], at = (s: number): Spot => net.sites[s]!;
  const walk = (from: number): void => {
    let list: number[] = [], end = from; for (;;) { const e = on.get(end)?.pop(); if (!e) break; if (list.at(-1) !== e.site) list.push(e.site); end = e.to; }
    const ring = end === from, a = spot(from), b = spot(end), tidy = (): void => { list = list.filter((s, k) => k === 0 || s !== list[k - 1]); if (ring && list.length > 1 && list[0] === list.at(-1)) list.pop(); }; tidy();
    // One that only sticks out from another is an outwork: the line goes past behind it, until it is joined to a second one.
    for (let again = true; again && list.length > 2;) { again = false; for (let i = 0; i < list.length; i++) { const p = list[i - 1] ?? (ring ? list.at(-1) : undefined), q = list[i + 1] ?? (ring ? list[0] : undefined); if (p === undefined || p !== q) continue; list.splice(i, 1); tidy(); again = true; break; } }
    // The first and the last may lie so that one would go back past them: then the next one goes to the end itself.
    if (!ring) { while (list.length > 1 && far(a, at(list[1]!)) < far(at(list[0]!), at(list[1]!)) * 0.8) list.shift(); while (list.length > 1 && far(b, at(list.at(-2)!)) < far(at(list.at(-1)!), at(list.at(-2)!)) * 0.8) list.pop(); }
    // One that lies far back between two others who can see each other: straight across before it, instead of in to it and out again.
    for (let i = ring ? 0 : 1; i < list.length - (ring ? 0 : 1) && list.length > 3; i++) { const p = at(list[(i || list.length) - 1]!), q = at(list[(i + 1) % list.length]!), c = at(list[i]!), l = far(p, q), back = ((c.x - p.x) * (q.z - p.z) - (c.z - p.z) * (q.x - p.x)) / (l || 1); if (l < 250 && back < 0 && far(p, c) + far(c, q) > l * 1.45) { list.splice(i, 1); i--; } }
    if (list.length) out.push({ sites: list, ring, a, b });
  };
  const starts = [...on.keys()].filter((c) => on.get(c)!.length > (into.get(c) ?? 0)); for (const c of starts) while (on.get(c)!.length > 0) walk(c); for (const [c, l] of on) while (l.length) walk(c);
  return out;
}
/** Across a gap: its outpost lies away from it. */
const gapOf = (net: Net, r: Run): boolean => { if (r.ring || r.sites.length !== 1) return false; const s = net.sites[r.sites[0]!]!; return far(r.a, r.b) < (far(r.a, s) + far(s, r.b)) * 0.72; };
/** Which way each of them looks: out over the line, in sixteenths of a turn. */
export function facesOf(net: Net, runs: readonly Run[]): Map<number, number> {
  const sum = new Map<number, { x: number; z: number }>(), add = (s: number, p: Spot, q: Spot): void => { const d = far(p, q) || 1, v = sum.get(s) ?? { x: 0, z: 0 }; v.x += (q.z - p.z) / d; v.z -= (q.x - p.x) / d; sum.set(s, v); };
  for (const r of runs) { if (gapOf(net, r)) continue; const l: Spot[] = r.sites.map((s) => net.sites[s]!), n = l.length; r.sites.forEach((s, i) => { const p = l[i - 1] ?? (r.ring ? l[n - 1]! : r.a), q = l[i + 1] ?? (r.ring ? l[0]! : r.b); if (far(p, l[i]!) > 1) add(s, p, l[i]!); if (far(q, l[i]!) > 1) add(s, l[i]!, q); }); }
  return new Map([...sum].map(([s, v]) => [s, Math.round((atan2(v.x, v.z) / (Math.PI * 2)) * 16 + 32) % 16]));
}
export const yawOf = (face: number): number => (face / 16) * Math.PI * 2;
/** Where the line passes an outpost. */
export const before = (s: Spot & { readonly room?: number }, face: number, m: number = OURS.ahead + (s.room ? s.room * 0.9 : 0)): Spot => ({ x: s.x + sin(yawOf(face)) * m, z: s.z + cos(yawOf(face)) * m });
/** The name of an outpost, or of a place (which has a dot of its own), and which way it looks. */
export const readEnd = (t: string): { id: string; face: number } => { const i = t.lastIndexOf('.'); return { id: t.slice(0, i), face: Number(t.slice(i + 1)) }; };
/** All stretches, by their names. */
export function wallsOn(net: Net, runs: readonly Run[], face: (site: number) => number): WallId[] {
  const out = new Map<string, WallId>(), at = (p: Spot): string => `@${Math.round(p.x)},${Math.round(p.z)}`, name = (s: number): string => `${net.sites[s]!.id}.${face(s)}`, put = (a: string, b: string): void => { const k = a < b ? `${a}~${b}` : `${b}~${a}`; if (!out.has(k)) out.set(k, `${a}~${b}`); };
  for (const r of runs) {
    const l = r.sites; if (gapOf(net, r)) { if (far(r.a, r.b) >= LEAST_M) out.set(at(r.a), `${at(r.a)}~${at(r.b)}~${name(l[0]!)}`); continue; }
    if (!r.ring) { const s = l[0]!, e = l.at(-1)!; if (far(r.a, before(net.sites[s]!, face(s))) >= LEAST_M) put(at(r.a), name(s)); if (far(r.b, before(net.sites[e]!, face(e))) >= LEAST_M) put(name(e), at(r.b)); }
    for (let i = 0; i + 1 < l.length; i++) put(name(l[i]!), name(l[i + 1]!)); if (r.ring && l.length > 2) put(name(l.at(-1)!), name(l[0]!));
  }
  return [...out.values()].sort();
}
/** What a name says; null: it is of another land. */
export function wallPlan(net: Net, site: (id: string) => number, id: WallId): WallPlan | null {
  const w = id.split('~'), on: { id: SiteId; end: 0 | 1 }[] = [], ends: Spot[] = [], open: boolean[] = [];
  for (const [k, t] of w.slice(0, 2).entries()) {
    if (t.startsWith('@')) { const [x, z] = t.slice(1).split(',').map(Number); if (!Number.isFinite(x) || !Number.isFinite(z)) return null; ends.push({ x: x!, z: z! }); open.push(true); continue; }
    const { id: name, face } = readEnd(t), s = net.sites[site(name)]; if (!s) return null; ends.push(before(s, face)); open.push(false); on.push({ id: s.id, end: k as 0 | 1 });
  }
  if (ends.length < 2) return null; if (w[2]) { const s = net.sites[site(readEnd(w[2]).id)]; if (!s) return null; on.push({ id: s.id, end: 0 }); } return { id, from: ends[0]!, to: ends[1]!, on, open: [open[0]!, open[1]!] };
}
/** As the crow flies: how long it is, and so how many belong to it. */
export const wallLength = (p: WallPlan): number => far(p.from, p.to);
/** Men at the barricade, from each of its ends; a place has its own garrison, and the outpost at the other end sends all of them. */
export function wallMen(p: WallPlan): { id: SiteId; men: number }[] { const l = p.on.filter((q) => /^o\d+$/.test(q.id)), n = Math.max(1, Math.round(wallLength(p) / OURS.each)), first = l.length > 1 ? Math.ceil(n / 2) : n; return l.map((q, i) => ({ id: q.id, men: i ? n - first : first })); }
