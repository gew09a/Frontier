import type { Collider } from '@frontier/shared';

/**
 * Where the lens goes when there is rock, wall or roof round somebody: in a house, in the abbey, in a cave. Numbers only, no
 * scene: camera.ts turns them into a picture, and the measuring walk (test/closed.test.ts) counts what comes out.
 *
 * The lens hangs behind the shoulder at `h` metres (level), `a` to the side of the line of sight and `s` metres up per metre
 * back. From the pivot one sees a certain way in every direction; within that the lens may go where it likes, and it always
 * sees whom it follows. So nothing ever has to be opened up, and nothing is ever looked at from inside the rock:
 *  - It comes nearer BEFORE the corner: what it could be left with if one walked or looked on for a moment counts already.
 *  - Round a bend it goes to the side with more room instead of coming all the way in.
 *  - Under a low roof it sinks, instead of coming nearer.
 *  - It goes back only after there has been room for a while, slower than it came: uneven walls do not pump.
 *  - Its own speed has a limit. If the two are at odds, it rather sees nothing of one for a few pictures than jumps; and
 *    rather jumps than stands in the rock.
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

/** Metres per second the lens moves of itself, at most: what comes from walking and from turning the head is not counted. */
export const LENS_SPEED = 9;
/** Turning, it has to follow the walls as they come round: so much more for every radian per second. */
export const LENS_TURN = 5;

/** Looked at to both sides, radians. Closer together where it matters most. */
const FAN = [0, -0.07, 0.07, -0.16, 0.16, -0.27, 0.27, -0.41, 0.41, -0.58, 0.58, -0.8, 0.8];
/** What a radian to the side costs in metres of room: it goes there only for more than that. */
const ASIDE = 3.4;
/** More room than this is worth no step to the side. */
const ENOUGH = 5.2;
/** To stay on the side one is on counts for so much. */
const STAY = 0.9;
/** A wall this many radians beside the line already draws it in, by so many metres less for each. */
const SOFT = 5.5;
/** Seconds ahead that count, at the pace one walks and turns with. */
const AHEAD = [0.14, 0.3, 0.5];
/** So long there has to be room before it goes back, and so fast it does: at once and briskly from right behind one's neck, the lazier the further back it is. */
const REST_S = [0.12, 0.85] as const, BACK_SPEED = [4.4, 2.2] as const, LAZY = [1.5, 3.2] as const;
const STRIDE = 0.4;
/** Under a low roof the line of sight begins so much lower at most. */
const DUCK_M = 0.7;
/** So long it may be without sight of the one it follows. Further round than that it would soon look him in the face: there it waits less, and beyond the second not at all. */
const LOST_S = 0.4, ROUND = 1, FACE = 1.3;
/** It climbs over what stands behind one's back only if that is so much steeper than one looks, or so many metres higher; else that is a wall. */
const CLIMB = 0.35, CLIMB_M = 1.1;
/** With one's back to the wall it goes up a little, to look over one's head at what is ahead: so many metres, the nearer it is. */
const OVER_M = 0.45, OVER = [0.35, 1.7] as const;
/** Air it likes to have over and under itself besides its own thickness. */
const EASE = 0.12;
/** It goes nowhere where it would have less than so much to move up and down in: along the foot of a wall the roof comes down like a shutter. */
const PLAY = 0.8, TIGHT = 0.4;
/** It hangs no higher than at this share of what the roof leaves it, so that not every bump of the roof reaches it. */
const UNDER = 0.62;
/** A roof this many radians beside the line already presses it down, by so much less (metres up per metre back) for each; and so much for each second ahead. */
const SOFT_UP = 1.6, SOON_UP = 1.1;

/** Metres from one known point to the next, points to a side (a power of two), and seconds they are believed: doors open. */
const SHEET_M = 0.25, SHEET_N = 256, BELIEVED = 1.5;
/** More than this over or under one is rock to the sheet: it has to have a value one can go halfway to. */
const ROCK_M = 24;
/**
 * A room asked for once at every point and remembered: two dozen looks round in every picture go over the same few square metres. Between the points it is as they
 * are, which at the edge of a vault can be a foot out: good for looking round, not for standing there. `clock` in seconds.
 */
export function sheetOf(room: Room, clock: () => number): Room {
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
    const u = x / SHEET_M, v = z / SHEET_M, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, a = know(i, j), b = know(i + 1, j), c = know(i, j + 1), d = know(i + 1, j + 1), wa = (1 - p) * (1 - q), wb = p * (1 - q), wc = (1 - p) * q, wd = p * q;
    out.lo = lo[a]! * wa + lo[b]! * wb + lo[c]! * wc + lo[d]! * wd; out.hi = hi[a]! * wa + hi[b]! * wb + hi[c]! * wc + hi[d]! * wd;
  };
}

export interface ClosedLens {
  /** Metres back, level. */
  readonly h: number;
  /** Radians beside the line of sight: added to the yaw of the boom. */
  readonly a: number;
  /** Metres up for every metre back. */
  readonly s: number;
  /** Whoever leans on a wall is nearer to it than the lens may be: this is where the line of sight begins then, a little off it and under the roof. Eased; the same object every time. */
  anchor(room: Room, dt: number, x: number, y: number, z: number): { x: number; y: number; z: number };
  /** From the pose it has now, whoever put it there. */
  begin(h: number, a: number, s: number): void;
  /** How far one sees from here towards `yaw` + half a turn, metres level, up to `reach`. */
  sight(room: Room, x: number, y: number, z: number, yaw: number, reach: number): number;
  /** One picture further. (x, y, z): the pivot. `wish`: metres back it would like to be, `rise`: metres up for each of them. */
  step(room: Room, /** The same, not remembered but asked: for the place it goes to in the end. */ exact: Room, dt: number, x: number, y: number, z: number, yaw: number, wish: number, rise: number): void;
}

const damp = (halfLife: number, dt: number): number => 1 - 0.5 ** (dt / halfLife);
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export function createClosedLens(): ClosedLens {
  const gap: Gap = { lo: 0, hi: 0 };
  let h = 1, a = 0, s = 0, side = 0, offX = 0, offZ = 0, rested = 0, lost = 0, lastX = NaN, lastZ = NaN, lastYaw = 0, vx = 0, vz = 0, turning = 0;
  const from = { x: 0, y: 0, z: 0 };
  /** How steep the line may be to get this far: set by `free`. */
  let least = -Infinity, most = Infinity, steepest = Infinity;
  /** Where the pivot was when the lens last saw it. Round a corner the lens may stay behind for a moment, but only as long as it sees this: then nothing but the way he has walked lies between the two, and no wall. */
  const last = { x: 0, y: 0, z: 0 };
  /** The same where the line is as long as it is now. */
  let leastHere = -Infinity, mostHere = Infinity;
  const far = new Float64Array(FAN.length), top = new Float64Array(FAN.length);

  /** How far one sees from the pivot this way, metres level, if the line may tilt as the roof and the floor want it. `play`: metres of height that have to be left there. */
  const free = (room: Room, x: number, y: number, z: number, yaw: number, reach: number, play = 0): number => {
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw), step = Math.min(STRIDE, Math.max(0.06, reach / 6));
    least = leastHere = -Infinity; most = mostHere = Infinity;
    let was = 0;
    while (was < reach) {
      const d = Math.min(reach, was + step);
      room(x + dx * d, z + dz * d, gap);
      const lo = Math.max(least, (gap.lo - y) / d), hi = Math.min(most, (gap.hi - y) / d);
      if (lo + play / d <= hi && lo <= Math.max(steepest, CLIMB_M / d)) { least = lo; most = hi; if (d <= h + STRIDE) { leastHere = lo; mostHere = hi; } was = d; continue; }
      // Somewhere in this stretch it ends: to a centimetre, or it would come and go in steps.
      let a0 = was, b0 = d;
      while (b0 - a0 > 0.01) {
        const m = (a0 + b0) / 2;
        room(x + dx * m, z + dz * m, gap);
        const l = Math.max(least, (gap.lo - y) / m), t = Math.min(most, (gap.hi - y) / m);
        if (l + play / m <= t && l <= Math.max(steepest, CLIMB_M / m)) { a0 = m; least = l; most = t; } else b0 = m;
      }
      return a0;
    }
    return reach;
  };

  const self: ClosedLens = {
    get h() { return h; }, get a() { return a; }, get s() { return s; },
    sight: (room, x, y, z, yaw, reach) => (reach > 0 ? free(room, x, y, z, yaw, reach) : 0),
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
    begin(back, beside, rise) { h = back; s = rise; a = beside; side = 0; last.x = NaN; offX = offZ = 0; rested = lost = 0; lastX = NaN; vx = vz = turning = 0; },
    step(room, exact, dt, x, y, z, yaw, wish, rise) {
      if (dt <= 0) return;
      if (Number.isNaN(lastX)) { lastX = x; lastZ = z; lastYaw = yaw; }
      let turned = yaw - lastYaw; turned -= Math.round(turned / (Math.PI * 2)) * Math.PI * 2;
      const k = damp(0.06, dt), wx = (x - lastX) / dt, wz = (z - lastZ) / dt;
      // Whoever has been put somewhere else has not walked there.
      if (Math.hypot(wx, wz) < 40) { vx += (wx - vx) * k; vz += (wz - vz) * k; } else vx = vz = 0;
      turning += (clamp(turned / dt, -5, 5) - turning) * k;
      lastX = x; lastZ = z; lastYaw = yaw;

      steepest = rise + CLIMB;
      // Which way there is room.
      let best = 0, value = -Infinity;
      for (let i = 0; i < FAN.length; i++) {
        const f = FAN[i]!;
        far[i] = free(room, x, y, z, yaw + f, wish, PLAY); top[i] = mostHere;
        const v = Math.min(far[i]!, ENOUGH) - ASIDE * Math.abs(f) - STAY * Math.min(1, Math.abs(f - side) * 4);
        if (v > value) { value = v; best = i; }
      }
      side = FAN[best]!;
      let a1 = a + (side - a) * damp(0.13, dt);

      // How far back it wants to be: as far as there is room here, beside here and a moment on.
      let to = wish, up = Infinity;
      for (let i = 0; i < FAN.length; i++) { const beside = Math.abs(FAN[i]! - a1); to = Math.min(to, far[i]! + SOFT * beside); up = Math.min(up, top[i]! * (top[i]! > 0 ? UNDER : 1) + SOFT_UP * beside); }
      const pace = Math.hypot(vx, vz);
      if (pace > 0.5 || Math.abs(turning) > 0.3) for (const t of AHEAD) {
        const nx = x + vx * t, nz = z + vz * t;
        room(nx, nz, gap);
        if (gap.lo > gap.hi) break;
        to = Math.min(to, free(room, nx, clamp(y, gap.lo, gap.hi), nz, yaw + turning * t * 0.6 + a1, wish, PLAY) + LENS_SPEED * 0.6 * t);
        up = Math.min(up, mostHere * (mostHere > 0 ? UNDER : 1) + SOON_UP * t);
      }
      to = Math.max(0.05, to);
      let h1 = h;
      if (to < h) { h1 = h + (to - h) * damp(0.07, dt); rested = 0; }
      else {
        const lazy = clamp((h - LAZY[0]) / (LAZY[1] - LAZY[0]), 0, 1), rest = REST_S[0] + (REST_S[1] - REST_S[0]) * lazy;
        rested = to > h + 0.05 ? rested + dt : Math.min(rested, rest * 0.5);
        if (rested > rest) h1 = h + Math.min((BACK_SPEED[0] + (BACK_SPEED[1] - BACK_SPEED[0]) * lazy) * dt, (to - h) * damp(0.3, dt));
      }

      // Never further than one sees: by coming nearer, or past the corner by a step to the side, whichever is shorter.
      let clear = free(exact, x, y, z, yaw + a1, h1, TIGHT);
      if (clear < h1 - 1e-6) {
        let near = Infinity, turn = 0;
        for (const f of FAN) {
          const d = f - a1, cost = Math.abs(d) * h1;
          if (cost < near && cost < h1 - clear && far[FAN.indexOf(f)]! >= h1) { near = cost; turn = d; }
        }
        if (near < Infinity) {
          // As little as is enough.
          let on = 1, off = 0;
          for (let i = 0; i < 6; i++) { const m = (on + off) / 2; if (free(exact, x, y, z, yaw + a1 + turn * m, h1, TIGHT) >= h1 - 1e-6) on = m; else off = m; }
          a1 += turn * on;
          clear = free(exact, x, y, z, yaw + a1, h1, TIGHT);
        }
        h1 = Math.min(h1, clear);
      }
      const over = OVER_M * clamp((OVER[1] - h1) / (OVER[1] - OVER[0]), 0, 1), wants = Math.max(rise, over / Math.max(h1, 0.05));
      const spare = Math.min(EASE / Math.max(h1, 0.3), Math.max(0, (most - least) / 2));
      let s1 = s + (clamp(Math.min(wants, up), least + spare, most - spare) - s) * damp(0.09, dt);
      s1 = clamp(s1, least, most);

      // Its own way there, as one sees it over the shoulder. Carried along with whom it follows it may have come upon rock: then first of all out of that, by the shortest way.
      let px = Math.sin(a) * h, pz = Math.cos(a) * h, py = s * h, may = (LENS_SPEED + LENS_TURN * Math.abs(turned / dt)) * dt;
      const tx = Math.sin(a1) * h1, tz = Math.cos(a1) * h1, ty = s1 * h1, cy = Math.cos(yaw), sy = Math.sin(yaw);
      /** Up or down to where there is air, `right` and `back` of the pivot. Infinity: nowhere. */
      const lift = (right: number, back: number, up: number): number => { exact(x - cy * right - sy * back, z + sy * right - cy * back, gap); return gap.lo > gap.hi ? Infinity : clamp(y + up, gap.lo, gap.hi) - y; };
      /** Is there nothing but air between the lens there and `of`? */
      const sees = (of: { x: number; y: number; z: number }, right: number, back: number, up: number): boolean => {
        const dx = x - cy * right - sy * back - of.x, dz = z + sy * right - cy * back - of.z, long = Math.hypot(dx, dz);
        if (long < 0.05) return true;
        const was = steepest; steepest = Infinity;
        const clear = free(exact, of.x, of.y, of.z, Math.atan2(-dx, -dz), long) >= long - 1e-3, rise = (y + up - of.y) / long; steepest = was;
        return clear && rise > least - 0.03 && rise < most + 0.03;
      };
      const pivot = { x, y, z };
      if (Number.isNaN(last.x)) { last.x = x; last.y = y; last.z = z; }
      const here = lift(px, pz, py);
      if (Math.abs(here - py) > 1e-6 || !(sees(pivot, px, pz, py) || sees(last, px, pz, py))) {
        // Along its own line of sight there is always a place: nearer. Beside that perhaps one that is less far. Never one behind the wall.
        const long = Math.hypot(px, pz) || 1, near = Math.max(0.02, free(exact, x, y, z, yaw + a, long)), k = near / long;
        let qx = px * k, qz = pz * k, qy = clamp(py, least * near, most * near), d0 = Math.hypot(qx - px, qy - py, qz - pz);
        for (let r = 0.08; r < Math.min(2.4, d0); r += r < 0.5 ? 0.08 : 0.16) for (let i = 0; i < 12; i++) {
          const u = px + Math.sin(i * 0.5236) * r, v = pz + Math.cos(i * 0.5236) * r, w = lift(u, v, py), d = Math.hypot(r, w - py);
          if (d < d0 && sees(pivot, u, v, w)) { d0 = d; qx = u; qz = v; qy = w; }
        }
        px = qx; pz = qz; py = qy; may -= d0;
      }
      const way = Math.hypot(tx - px, ty - py, tz - pz);
      if (way <= may || lost > LOST_S || Math.abs(Math.atan2(px, pz)) > FACE) { px = tx; pz = tz; py = ty; }
      else if (may > 0) for (let i = 4; i > 0; i--) {
        const q = (may / way) * (i / 4), u = px + (tx - px) * q, v = pz + (tz - pz) * q, w = lift(u, v, py + (ty - py) * q);
        if (Math.hypot(u - px, w - py, v - pz) > may * 1.001 || !(sees(pivot, u, v, w) || sees(last, u, v, w))) continue;
        px = u; pz = v; py = w; break;
      }
      if (sees(pivot, px, pz, py)) { last.x = x; last.y = y; last.z = z; }
      h1 = Math.max(0.02, Math.hypot(px, pz)); a1 = Math.atan2(px, pz); s1 = py / h1;
      // Behind a corner it does not stay: if there is no way round, it goes there at once.
      lost = free(exact, x, y, z, yaw + a1, h1) < h1 - 0.02 || s1 < least - 0.03 || s1 > most + 0.03 || Math.abs(a1) > ROUND ? lost + dt * (Math.abs(a1) > ROUND ? 3 : 1) : 0;
      h = h1; a = a1; s = s1;
    },
  };
  return self;
}
