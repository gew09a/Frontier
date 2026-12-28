import { onSheet, sheetOf, trueDx, trueX } from '../caves/under.ts';
import { NOWHERE, cellAt, growField, startField, straightWay, wayPoint, type NavGrid } from './nav.ts';
import type { Doing } from '../data/pastimes.ts';
import type { FolkDef, Pt, RoundDef } from './types.ts';

/**
 * The way of a round, worked out once: where somebody is follows from how far he has gone. Nobody on it has to find his way, get past
 * anything or be looked after, so it may be a thousand metres long, and goes on where nobody is near.
 *
 * It is always gone round: whoever walks back and forth has a round of twice the length. `u`: metres from the first corner.
 */
export interface Track {
  readonly pts: readonly Pt[];
  /** Metres from the first point to each. */
  readonly at: readonly number[];
  readonly length: number;
  readonly whole: number;
  readonly ring: boolean;
  /** In the order in which one comes to them, both ways of a line. */
  readonly stops: readonly { u: number; stop: NonNullable<RoundDef['stops']>[number] }[];
  /** Between these two corners there is no way on foot. */
  readonly broken: readonly [Pt, Pt] | null;
}
/** Where one is on it, and which way one looks. */
export interface OnTrack { x: number; z: number; yaw: number }

/** From here to there on foot, `b` last. False: there is none, and it goes straight through whatever is in between. */
function wayOver(nav: NavGrid, a: Pt, b: Pt, out: Pt[]): boolean {
  const from = cellAt(nav, a[0], a[1]), to = cellAt(nav, b[0], b[1]);
  if (from < 0 || to < 0) { out.push(b); return false; }
  if (from !== to && !straightWay(nav, from, to)) {
    const f = growField(startField(nav, b[0], b[1], FARTHEST_M), from); if (f.dist[from] === NOWHERE) { out.push(b); return false; }
    let [x, z] = a; for (let n = 0; n < 2000; n++) { const w = wayPoint(f, x, z, LOOK, true); if (!w) break; ({ x, z } = w); out.push([x, z]); }
    // The last cell of the way is the one he wants to: his own place in it, and not its middle.
    if (out.length > 0 && cellAt(nav, x, z) === to) out.pop();
  }
  out.push(b); return true;
}
const FARTHEST_M = 1200, /** Cells one looks ahead for a straight line. */ LOOK = 40;

/** `nav`: left out, and it goes straight from corner to corner. */
export function layTrack(round: Pick<RoundDef, 'line' | 'ring' | 'stops'>, nav: NavGrid | null = null): Track {
  const line = round.line.map(([x, z]): Pt => [x, z]), pts: Pt[] = [line[0]!], corner = [0]; let broken: Track['broken'] = null;
  const legs = round.ring ? [...line.slice(1), line[0]!] : line.slice(1);
  legs.forEach((b, i) => { const a = line[i]!; if (nav) { if (!wayOver(nav, a, b, pts)) broken ??= [a, b]; } else pts.push(b); corner.push(pts.length - 1); });
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1]! + Math.hypot(trueDx(pts[i - 1]![0], pts[i]![0]), pts[i]![1] - pts[i - 1]![1]));
  const length = at.at(-1)!, ring = round.ring === true, whole = ring ? length : length * 2;
  const stops = (round.stops ?? []).flatMap((stop) => { const s = at[corner[stop.at]!]!; return ring || s === 0 || s === length ? [{ u: s % (whole || 1), stop }] : [{ u: s, stop }, { u: whole - s, stop }]; }).sort((a, b) => a.u - b.u);
  return { pts, at, length, whole, ring, stops, broken };
}
/** `out` is overwritten. `aside`: so far beside the way, as `dx` of somebody in a pack that looks along it. */
export function onTrack(t: Track, u: number, out: OnTrack, aside = 0): OnTrack {
  const w = t.whole > 0 ? ((u % t.whole) + t.whole) % t.whole : 0, back = !t.ring && w > t.length, s = back ? t.whole - w : w;
  let lo = 0, hi = t.at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t.at[m]! <= s) lo = m; else hi = m; }
  const p = t.pts[lo]!, q = t.pts[hi]!, d = t.at[hi]! - t.at[lo]!, f = d > 0 ? Math.min(1, (s - t.at[lo]!) / d) : 0, dx = trueDx(p[0], q[0]), dz = q[1] - p[1], k = back ? -1 : 1;
  const nx = d > 0 ? (dx / d) * k : 0, nz = d > 0 ? (dz / d) * k : 1;
  // Between two floors: on the one he comes from as far as half way.
  out.x = onSheet(trueX(p[0]) + dx * f + nz * aside, sheetOf((f < 0.5 ? p : q)[0])); out.z = p[1] + dz * f - nx * aside; out.yaw = Math.atan2(nx, nz);
  return out;
}

// ── Those who are only there to be looked at ──

export interface FolkNow extends OnTrack { /** Goes, or stands and does this. */ walks: boolean; doing: Doing | null }
const folkTracks = new WeakMap<FolkDef, Track>();
/** m/s of somebody who has all day. */
const STROLL = 1.2;
/**
 * Where somebody who is nobody's enemy is at this moment, and what he is at. Nobody tells: it follows from the time since the copy was made,
 * so everybody sees him in the same place, and he costs the server nothing. Corner to corner in a straight line. `out` is overwritten.
 */
export function folkAt(f: FolkDef, since: number, out: FolkNow): FolkNow {
  out.x = f.x; out.z = f.z; out.yaw = f.yaw ?? 0; out.walks = false; out.doing = f.doing ?? null; if (!f.round) return out;
  let t = folkTracks.get(f); if (!t) folkTracks.set(f, t = layTrack(f.round));
  if (t.whole <= 0) return out;
  if (f.clock) return once(f, t, since, out);
  const pace = f.round.pace ?? STROLL, whole = (t.whole / pace) * 1000 + t.stops.reduce((s, q) => s + (q.stop.ms ?? 0), 0), start = ((f.round.at ?? 0) / pace) * 1000;
  let left = (((since + start) % whole) + whole) % whole, u = 0;
  for (const { u: at, stop } of t.stops) {
    const go = ((at - u) / pace) * 1000; if (left < go) break;
    left -= go; u = at; const ms = stop.ms ?? 0; if (left < ms) { onTrack(t, at, out); out.walks = false; out.doing = stop.doing ?? f.doing ?? null; return out; }
    left -= ms;
  }
  onTrack(t, u + (left / 1000) * pace, out); out.walks = true; out.doing = null; return out;
}
/** From the first corner to the last, and there he stays. */
function once(f: FolkDef, t: Track, since: number, out: FolkNow): FolkNow {
  const pace = f.round!.pace ?? STROLL; let left = Math.max(0, since), u = 0, doing = f.doing ?? null;
  for (const { u: at, stop } of t.stops) {
    if (at > t.length) break; const go = ((at - u) / pace) * 1000; if (left < go) break;
    left -= go; u = at; const ms = stop.ms ?? 0; if (left < ms) { onTrack(t, at, out); out.walks = false; out.doing = stop.doing ?? f.doing ?? null; return out; }
    left -= ms; if (at === t.length) doing = stop.doing ?? doing;
  }
  const s = u + (left / 1000) * pace, there = s >= t.length; onTrack(t, Math.min(s, t.length), out); out.walks = !there; out.doing = there ? doing : null; if (there && f.yaw !== undefined) out.yaw = f.yaw; return out;
}
/** Is he there at all, by what has happened? */
export const folkIsThere = (f: FolkDef, has: (event: string) => boolean): boolean => (!f.waits || f.waits.split('+').every(has)) && !(f.until && f.until.split('+').every(has));
