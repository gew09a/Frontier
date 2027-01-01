import { createSearch, type Ground, type Point, type Search } from './search.ts';

/** Where the arrow points now, and how far it is by the way it leads. */
export interface Lead { x: number; z: number; away: number }
interface Way { /** Where a wall, a house or deep water is right beside it: there one keeps to the middle. */ tight: Uint8Array; /** How high each of its points lies, where the land says so. */ high: Float32Array | null; readonly to: Point; /** Where I was when it was looked for. */ readonly from: Point; level: number; /** Null: nobody has found out yet; empty: there is none, straight on. */ line: Point[] | null; /** Metres from each of its points to the end. */ left: Float32Array; at: number; asked: number; used: number; stale: boolean; later: boolean; readonly lead: Lead; led: number }

/** Closer than this one sees where one is going; with a wall in between only when one stands before it. */
const SEEN_M = 28, THERE_M = 6;
/** Somebody who is so far beside his way has thought of another one. */
const LOST_M = 42;
/** Where nobody found a way, one looks again after so many metres. */
const ELSEWHERE_M = 80;
/** A goal that has moved less than this is still the same. */
const SAME_M = 12;
/** The arrow points at the farthest spot of the way that one can walk straight to without leaving it by more than so much, and not beyond the farthest one. */
const BESIDE_M = 6, AHEAD_M = 150, LEAST_M = 18;
/** The same where it is tight: a gate is five metres wide, and whoever runs past the middle of it by three runs into its post. `TIGHT`: what costs as much as this beside the way (search.ts) is meant. */
const TIGHT_M = 1.1, TIGHT = 50;
/** Not more often than this is a way looked for again, a lead worked out again; and one that nobody asks for is forgotten. */
const AGAIN_MS = 1500, LEAD_MS = 90, FORGET_MS = 20_000;
/** So long after somebody has asked for it a way is still wanted: longer than the longest frame of a slow machine. */
const WANTED_MS = 4000;

/** So near to a bend one has got to it; and so near where feet do not get straight on from here: in a hairpin the scarp begins two metres before the middle of the bend. */
const BEND_M = 2.5, HAIRPIN_M = 1;
/** Beside a scarp the ground is looked at so far ahead before one is sent straight on. */
const NEXT_M = 6;
/** Of `Ground.sheer`: a wall to one of the squares beside it. */
const WALLS = 15;

export interface Guide {
  /** From here to there, for somebody of this level. `key`: whose way it is. The answer is used again for the next question of the same key. `later`: nobody looks at it, somebody only wants to know how far it is. */
  lead(key: string, me: Point, level: number, to: Point, now: number, later?: boolean): Lead;
  /** Metres it was when somebody last asked for it, or null while nobody knows. */
  far(key: string): number | null;
  /** Looks for ways for so many milliseconds, if anybody waits for one. Once a frame. */
  work(ms: number, now: number): void;
  /** The country is another one now: every way is looked for again, and until then the old one holds. */
  forget(): void;
  /** For a map: the way there from here on, if there is one. */
  way(key: string): { readonly line: readonly Point[]; readonly at: number } | null;
}

export function createGuide(ground: Ground): Guide {
  const ways = new Map<string, Way>(); let search: Search | null = null, on: Way | null = null;
  /** The point of the way next to me. Mostly it is a few steps on from the last one. */
  function nearest(w: Way, me: Point, whole: boolean): number {
    const l = w.line!, a = whole ? 0 : Math.max(0, w.at - 4), b = whole ? l.length : Math.min(l.length, w.at + 24); let best = Infinity;
    const y = w.high ? ground.height!(me.x, me.z) : 0;
    // In a hairpin the other leg is as near as this one, and a wall lies between them: whoever stands five metres above it is not on it.
    for (let i = a; i < b; i++) { const d = (l[i]!.x - me.x) ** 2 + (l[i]!.z - me.z) ** 2 + (w.high ? (w.high[i]! - y) ** 2 : 0); if (d <= best) { best = d; w.at = i; } }
    return Math.sqrt(best);
  }
  const tightAt = (p: Point): number => {
    const i = Math.floor((p.x - ground.x) / ground.cell), k = Math.floor((p.z - ground.z) / ground.cell); if (ground.narrow[k * ground.w + i]) return 1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = i + a, z = k + b; if (x >= 0 && z >= 0 && x < ground.w && z < ground.h && (ground.price[z * ground.w + x]! >= TIGHT || (ground.brinks && ((ground.sheer?.[z * ground.w + x] ?? 0) & WALLS) !== 0))) return 1; } return 0;
  };
  const walks = (me: Point, dx: number, dz: number, d: number): boolean => { const k = Math.min(1, NEXT_M / (d || 1)); return ground.brinks!(me.x, me.z, me.x + dx * k, me.z + dz * k); };
  function point(w: Way, me: Point): void {
    const l = w.line!, o = w.lead, here = l[w.at]!, then = l[w.at + 1]; let to = w.at;
    // Beside a scarp one goes to the bend first, and only then round it.
    const bend = ground.brinks !== undefined && then !== undefined && w.tight[w.at] === 1 && (me.x - here.x) * (then.x - here.x) + (me.z - here.z) * (then.z - here.z) < 0 && ((off) => off > BEND_M || (off > HAIRPIN_M && !ground.brinks!(me.x, me.z, then.x, then.z)))(Math.hypot(me.x - here.x, me.z - here.z));
    if (!bend) for (let j = w.at + 1; j < l.length; j++) {
      const q = l[j]!, dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz), gone = w.left[w.at]! - w.left[j]!; if (gone > AHEAD_M) break;
      let clear = true; if (d > LEAST_M || w.tight[j] || w.tight[j - 1]) for (let k = w.at + 1; k < j && clear; k++) { const p = l[k]!; clear = Math.abs((p.x - me.x) * dz - (p.z - me.z) * dx) <= (w.tight[k] ? TIGHT_M : BESIDE_M) * d; } if (clear && (j === w.at + 1 || (ground.open(me.x, me.z, q.x, q.z) && (!ground.legs || !w.tight[j] || walks(me, dx, dz, d))))) to = j; else if (gone > LEAST_M) break;
    }
    o.x = l[to]!.x; o.z = l[to]!.z; o.away = Math.hypot(o.x - me.x, o.z - me.z) + w.left[to]!;
  }

  return {
    lead(key, me, level, to, now, later = false) {
      let w = ways.get(key); const straight = Math.hypot(to.x - me.x, to.z - me.z);
      if (!w || Math.hypot(w.to.x - to.x, w.to.z - to.z) > SAME_M) ways.set(key, w = { to: { x: to.x, z: to.z }, from: { x: me.x, z: me.z }, level, line: null, tight: new Uint8Array(0), high: null, left: new Float32Array(0), at: 0, asked: -Infinity, used: now, stale: false, later, lead: { x: to.x, z: to.z, away: straight }, led: -Infinity });
      const o = w.lead, { from, line } = w; w.used = now;
      if (line && (straight > SEEN_M || (straight > THERE_M && w.at < line.length - 1 && w.tight.indexOf(1, w.at) >= 0))) {
        if (now - w.led < LEAD_MS) return o;
        if (line.length > 1) {
          let off = nearest(w, me, false); if (off > BESIDE_M) off = nearest(w, me, true); if (off > LOST_M || w.level !== level) w.stale = true;
          if (off <= LOST_M) { w.led = now; point(w, me); return o; }
          // Where there was none there may be one from somewhere else.
        } else if (Math.hypot(me.x - from.x, me.z - from.z) > ELSEWHERE_M) w.stale = true;
      }
      // Somebody without a way begins it where he is by then.
      if (w.line === null || w.stale) { from.x = me.x; from.z = me.z; w.level = level; }
      o.x = to.x; o.z = to.z; o.away = straight; return o;
    },
    work(ms, now) {
      if (!on) {
        for (const [key, w] of ways) if (now - w.used > FORGET_MS) ways.delete(key);
        for (const w of ways.values()) if ((w.line === null || w.stale) && now - w.asked >= AGAIN_MS && now - w.used < WANTED_MS && (!on || (on.later && !w.later))) on = w;
        if (!on) return; on.asked = now; search ??= createSearch(ground); search.begin(on.from, on.to, on.level);
      }
      const found = search!.step(ms); if (!found) return; const line = ground.legs ? ground.legs(found, (p) => tightAt(p) === 1) : found, left = new Float32Array(line.length); for (let i = line.length - 2; i >= 0; i--) left[i] = left[i + 1]! + Math.hypot(line[i + 1]!.x - line[i]!.x, line[i + 1]!.z - line[i]!.z);
      on.line = line; on.tight = Uint8Array.from(line, tightAt); on.high = ground.height ? Float32Array.from(line, (p) => ground.height!(p.x, p.z)) : null; on.left = left; on.stale = false; on.at = 0; on.led = -Infinity; if (line.length > 1) on.lead.away = left[0]!; on = null;
    },
    forget() { for (const w of ways.values()) w.stale = true; },
    far(key) { const w = ways.get(key); return w?.line && w.line.length > 1 && !w.stale ? w.lead.away : null; },
    way(key) { const w = ways.get(key); return w?.line && w.line.length > 1 ? { line: w.line, at: w.at } : null; },
  };
}
