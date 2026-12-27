import type { Collider } from '@frontier/shared';

/**
 * Where the lens goes when there is rock, wall or roof round somebody: in a house, in the abbey, in a cave. Numbers only, no
 * scene: camera.ts turns them into a picture, and the measuring walk (test/closed.test.ts) counts what comes out.
 *
 * He is the middle everything turns round. The lens hangs behind him on a rod that points exactly where the hand on the mouse
 * points it: `h` metres back (level), `s` metres up for each of them. Nothing ever pushes it to the side, and the picture never turns
 * of itself: what stands in the way only makes the rod shorter. So he stands at the same place of the picture whatever is round him.
 *  - It gets shorter BEFORE the wall is there: what it could be left with if one walked or looked on for a moment counts already.
 *  - What is in the way counts at once, room behind one only after a while, and slower: uneven walls do not pump.
 *  - Only where the roof is so low that there would be no room at all does the rod lie flatter than the hand holds it, gently.
 */

/** How low and how high the lens may be over a place, its own thickness taken off. low > high: there is no room at all. */
export interface Gap { lo: number; hi: number }
export type Room = (x: number, z: number, out: Gap) => void;

/** Walls and shut doors of the abbey and whatever is built like it. */
export const SOLID_INSIDE = /^(wall|gate:(great_door|door|secret|rubble))$/;

/** Is (x, z) inside a collider grown by `margin`? */
export function touches(c: Collider, x: number, z: number, margin: number): boolean {
  if (c.k === 'circle') return (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + margin) ** 2;
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
  return Math.abs((x - c.x) * co - (z - c.z) * s) < c.hx + margin && Math.abs((x - c.x) * s + (z - c.z) * co) < c.hz + margin;
}

/** Out of the rock into the open the lens goes no faster than this, metres per second. */
export const LENS_SPEED = 9;

/** Looked at to both sides, radians. Closer together where it matters most. */
const FAN = [0, -0.07, 0.07, -0.16, 0.16, -0.27, 0.27, -0.41, 0.41, -0.58, 0.58, -0.8, 0.8];
/** A wall this many radians beside the line already draws it in, by so many metres less for each: the first number at rest, the second for a wall towards which one turns as fast as this (radians per second). */
const SOFT = [5.5, 2.4, 2.5] as const;
/** What stands in the way draws it in half of the way in so many seconds. */
const IN_S = 0.035;
/** Seconds ahead that count, at the pace one walks and turns with; and so many metres less for each of them. */
const AHEAD = [0.14, 0.3, 0.5], SOON = 5.4;
/** So long there has to be room before it goes back, and so fast it does: at once and briskly from right behind one's neck, the lazier the further back it is. */
const REST_S = [0.12, 0.85] as const, BACK_SPEED = [4.4, 2.2] as const, LAZY = [1.5, 3.2] as const;
const STRIDE = 0.4;
/** Under a low roof the line of sight begins so much lower at most. */
const DUCK_M = 0.7;
/** So far back there should be room for the rod. Only if the roof (not a wall behind him) leaves less does it lie flatter, never under level, just as much as it takes; and it stands steeper again only as slowly as this (half of the way, seconds). */
const ROOMY_M = 2.7, FLATTER_S = 0.14, STEEPER_S = 0.4;
/** Beside a wall there is less than that whichever way it lies: so much of what there is will do. */
const WILL_DO = 0.8;
/** Asked to these sides as well, so that it does not begin to nod only when the low place is right behind him; a radian beside the line counts so much less (metres up per metre back). */
const SIDES = [0, -0.2, 0.2, -0.5, 0.5], BESIDE = 0.3;

/** Metres from one known point to the next, points to a side (a power of two), and seconds they are believed: doors open. */
const SHEET_M = 0.25, SHEET_N = 256, BELIEVED = 1.5;
/** More than this over or under one is rock to the sheet: it has to have a value one can go halfway to. */
const ROCK_M = 24;
/**
 * A room asked for once at every point and remembered: two dozen looks round in every picture go over the same few square metres. Between the points it is as they
 * are, which at the edge of a vault can be a foot out: good for looking round, not for standing there. `clock` in seconds.
 * `restless`: a floor that goes up or down at the moment. What was true of it a second ago is a metre and a half out, so it is asked every time.
 */
export function sheetOf(room: Room, clock: () => number, restless?: (x: number, z: number) => boolean): Room {
  const n = SHEET_N, lo = new Float32Array(n * n), hi = new Float32Array(n * n), at = new Int32Array(n * n).fill(0x7fffffff), when = new Float32Array(n * n), got: Gap = { lo: 0, hi: 0 };
  let level = NaN;
  const know = (i: number, j: number): number => {
    const k = (j & (n - 1)) * n + (i & (n - 1)), key = (i >> 8) * 65536 + (j >> 8), now = clock();
    // Not all at once: each point has its own moment.
    if (at[k] === key && now - when[k]! < BELIEVED + (k % 61) * 0.02 && now >= when[k]!) return k;
    room(i * SHEET_M, j * SHEET_M, got);
    if (Number.isNaN(level)) level = Number.isFinite(got.lo) ? got.lo : 0;
    at[k] = key; when[k] = now;
    if (got.lo > got.hi) { const mid = Math.max(level - ROCK_M, Math.min(level + ROCK_M, Number.isFinite(got.hi) ? got.hi : got.lo)); lo[k] = mid + ROCK_M; hi[k] = mid - ROCK_M; }
    else { lo[k] = got.lo; hi[k] = Math.min(got.hi, got.lo + ROCK_M * 2); }
    return k;
  };
  return (x, z, out) => {
    if (restless?.(x, z)) { room(x, z, out); return; }
    const u = x / SHEET_M, v = z / SHEET_M, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, a = know(i, j), b = know(i + 1, j), c = know(i, j + 1), d = know(i + 1, j + 1), wa = (1 - p) * (1 - q), wb = p * (1 - q), wc = (1 - p) * q, wd = p * q;
    out.lo = lo[a]! * wa + lo[b]! * wb + lo[c]! * wc + lo[d]! * wd; out.hi = hi[a]! * wa + hi[b]! * wb + hi[c]! * wc + hi[d]! * wd;
  };
}

export interface ClosedLens {
  /** Metres back, level. */
  readonly h: number;
  /** Metres up for every metre back. */
  readonly s: number;
  /** Whoever leans on a wall is nearer to it than the lens may be: this is where the line of sight begins then, a little off it and under the roof. Eased; the same object every time. */
  anchor(room: Room, dt: number, x: number, y: number, z: number): { x: number; y: number; z: number };
  /** From where it hangs now, whoever put it there. `leans`: in a passage that climbs and sinks the rod may lie that much under level or steeper than the hand holds it (metres up per metre back). */
  begin(h: number, s: number, leans?: number): void;
  /** How far one sees from here towards `yaw` + half a turn, metres level, up to `reach`. */
  sight(room: Room, x: number, y: number, z: number, yaw: number, reach: number): number;
  /** One picture further. (x, y, z): the pivot. `wish`: metres back it would like to be, `rise`: metres up for each of them. */
  step(room: Room, /** The same, not remembered but asked: for the place it goes to in the end. */ exact: Room, dt: number, x: number, y: number, z: number, yaw: number, wish: number, rise: number): void;
}

const damp = (halfLife: number, dt: number): number => 1 - 0.5 ** (dt / halfLife);
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export function createClosedLens(): ClosedLens {
  const gap: Gap = { lo: 0, hi: 0 };
  let h = 1, s = 0, held = 0, leans = 0, offX = 0, offZ = 0, rested = 0, lastX = NaN, lastZ = NaN, lastYaw = 0, vx = 0, vz = 0, turning = 0;
  const from = { x: 0, y: 0, z: 0 };

  /** How flat and how steep a line may lie to get as far as `level` got. */
  let least = -Infinity, most = Infinity;
  /** To a centimetre where it ends between `a` (free) and `b` (not), or it would come and go in steps. */
  const edge = (a: number, b: number, clear: (d: number) => boolean): number => { while (b - a > 0.01) { const m = (a + b) / 2; if (clear(m)) a = m; else b = m; } return a; };
  /** How far one sees this way, metres level, if the line may lie as the roof and the floor want it. */
  const level = (room: Room, x: number, y: number, z: number, yaw: number, reach: number): number => {
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw), step = Math.min(STRIDE, Math.max(0.06, reach / 6));
    least = -Infinity; most = Infinity;
    const clear = (d: number): boolean => {
      room(x + dx * d, z + dz * d, gap);
      const lo = Math.max(least, (gap.lo - y) / d), hi = Math.min(most, (gap.hi - y) / d);
      if (lo > hi) return false;
      least = lo; most = hi; return true;
    };
    for (let was = 0; was < reach;) { const d = Math.min(reach, was + step); if (!clear(d)) return edge(was, d, clear); was = d; }
    return reach;
  };
  /** How far a line this steep is in the air, metres level. */
  const along = (room: Room, x: number, y: number, z: number, yaw: number, reach: number, rise: number): number => {
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw), step = Math.min(STRIDE, Math.max(0.06, reach / 6));
    const clear = (d: number): boolean => { room(x + dx * d, z + dz * d, gap); const at = y + rise * d; return at >= gap.lo && at <= gap.hi; };
    for (let was = 0; was < reach;) { const d = Math.min(reach, was + step); if (!clear(d)) return edge(was, d, clear); was = d; }
    return reach;
  };

  return {
    get h() { return h; }, get s() { return s; },
    sight: (room, x, y, z, yaw, reach) => (reach > 0 ? level(room, x, y, z, yaw, reach) : 0),
    anchor(room, dt, x, y, z) {
      const fits = (px: number, pz: number): boolean => { room(px, pz, gap); return gap.lo <= y && gap.hi >= y - DUCK_M && gap.lo < gap.hi; };
      const k = damp(0.1, dt);
      let tx = 0, tz = 0;
      if (!fits(x, z)) search: for (let r = 0.1; r < 0.75; r += 0.1) for (let i = 0; i < 12; i++) { const u = Math.sin(i * 0.5236) * r, v = Math.cos(i * 0.5236) * r; if (fits(x + u, z + v)) { tx = u; tz = v; break search; } }
      const nx = offX + (tx - offX) * k, nz = offZ + (tz - offZ) * k;
      // On its way back it must not come too near again.
      if (fits(x + nx, z + nz)) { offX = nx; offZ = nz; } else if (!fits(x + offX, z + offZ)) { offX = tx; offZ = tz; }
      fits(x + offX, z + offZ);
      from.x = x + offX; from.z = z + offZ; from.y = gap.lo < gap.hi ? Math.min(y, gap.hi) : y;
      return from;
    },
    begin(back, rise, may = 0) { h = back; s = rise; held = NaN; leans = may; offX = offZ = 0; rested = 0; lastX = NaN; vx = vz = turning = 0; },
    step(room, exact, dt, x, y, z, yaw, wish, rise) {
      if (dt <= 0) return;
      if (Number.isNaN(lastX)) { lastX = x; lastZ = z; lastYaw = yaw; }
      let turned = yaw - lastYaw; turned -= Math.round(turned / (Math.PI * 2)) * Math.PI * 2;
      const k = damp(0.06, dt), wx = (x - lastX) / dt, wz = (z - lastZ) / dt;
      // Whoever has been put somewhere else has not walked there.
      if (Math.hypot(wx, wz) < 40) { vx += (wx - vx) * k; vz += (wz - vz) * k; } else vx = vz = 0;
      turning += (clamp(turned / dt, -5, 5) - turning) * k;
      lastX = x; lastZ = z; lastYaw = yaw;

      // As steep as the hand holds it, unless the roof leaves it no room that way: then as flat as it takes to get a few metres off.
      let up = Infinity, down = -Infinity;
      for (const f of SIDES) {
        const will = level(room, x, y, z, yaw + f, Math.min(wish, ROOMY_M)) * WILL_DO, beside = Math.abs(f) * BESIDE;
        if (along(room, x, y, z, yaw + f, will, rise) >= will - 0.02) continue;
        level(room, x, y, z, yaw + f, will);
        if (most < rise) up = Math.min(up, most + beside); else down = Math.max(down, least - beside);
      }
      const low = Math.min(0, rise) - leans, high = Math.max(0, rise) + leans, lies = up < down ? clamp((up + down) / 2, low, high) : clamp(rise, clamp(down, low, high), clamp(up, low, high));
      const more = rise - lies;
      if (Number.isNaN(held)) held = more;
      // What the roof takes from it is eased, what the hand does is not: that must never feel like rubber.
      held += (more - held) * damp(Math.abs(more) > Math.abs(held) ? FLATTER_S : STEEPER_S, dt);
      if (more === 0 && Math.abs(held) < 1e-4) held = 0;
      s = rise - held;

      // How far back: as far as there is room here, beside here and a moment on.
      let to = wish;
      for (const f of FAN) to = Math.min(to, along(room, x, y, z, yaw + f, wish, s) + (SOFT[0] + (SOFT[1] - SOFT[0]) * clamp((turning * Math.sign(f)) / SOFT[2], 0, 1)) * Math.abs(f));
      const pace = Math.hypot(vx, vz);
      if (pace > 0.5 || Math.abs(turning) > 0.3) for (const t of AHEAD) {
        const nx = x + vx * t, nz = z + vz * t;
        room(nx, nz, gap);
        if (gap.lo > gap.hi) break;
        to = Math.min(to, along(room, nx, clamp(y, gap.lo, gap.hi), nz, yaw + turning * t * 0.6, wish, s) + SOON * t);
      }
      to = Math.max(0.05, to);
      if (to < h) { h += (to - h) * damp(IN_S, dt); rested = 0; }
      else {
        const lazy = clamp((h - LAZY[0]) / (LAZY[1] - LAZY[0]), 0, 1), rest = REST_S[0] + (REST_S[1] - REST_S[0]) * lazy;
        rested = to > h + 0.05 ? rested + dt : Math.min(rested, rest * 0.5);
        if (rested > rest) h += Math.min((BACK_SPEED[0] + (BACK_SPEED[1] - BACK_SPEED[0]) * lazy) * dt, (to - h) * damp(0.3, dt));
      }
      // Never further than one sees.
      h = Math.max(0.02, Math.min(h, along(exact, x, y, z, yaw, h, s)));
    },
  };
}
