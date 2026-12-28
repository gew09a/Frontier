import { AIR_ACCEL, AIR_DECEL, FALL_GRAVITY, GRAVITY, GROUND_ACCEL, GROUND_DECEL, INPUT_DT, JUMP_EARLY, JUMP_GRAVITY, JUMP_LATE, JUMP_SPEED, PLAYER_RADIUS, STEP_AIR, STEP_UP } from './constants.ts';
import { goesUnder, stepDive } from './diving.ts';
import { stepFlight } from './flight.ts';
import { trueDx } from './caves/under.ts';
import { TOUCH, resolveCollisions, standOn, wentOver, type Beneath, type CollisionWorld, type Under } from './world.ts';

/** How somebody gets about. Swimming follows from the water one is in, diving from going under there (see diving.ts); flying is begun and ended (see flight.ts). */
export const ON_FOOT = 0, SWIMMING = 1, FLYING = 2, DIVING = 3;
export type MoveMode = typeof ON_FOOT | typeof SWIMMING | typeof FLYING | typeof DIVING;

/**
 * The one movement simulation. The server runs it as truth; the client runs it for
 * prediction and replay. Any change here changes both sides at once — never fork it.
 *
 * Conventions: +y up, yaw 0 faces +z, yaw increases toward +x (dir = [sin yaw, cos yaw]).
 */
export interface MoveState {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  yaw: number;
  grounded: boolean;
  /** Seconds of forced dash movement left (Disengage, knockback). Input is ignored meanwhile. */
  dashT: number; dashVx: number; dashVz: number;
  mode: MoveMode;
  /** Stands on a thing and not on the ground: a crate, a rock, a wall. */
  on: boolean;
  /** Commands in which a jump that was asked for in the air still counts, and in which one may still jump off the edge one has just run over. */
  want: number; late: number;
}
/** The last three in one number, for the wire: 0 for nearly everybody, nearly always. */
export const packFeet = (s: MoveState): number => (s.on ? 1 : 0) | (s.want << 1) | (s.late << 5);
export function unpackFeet(n: number, s: MoveState): void { s.on = (n & 1) === 1; s.want = (n >> 1) & 15; s.late = (n >> 5) & 15; }

/** One 1/60 s command. mx/mz are a WORLD-space direction, already rotated by the camera. */
export interface MoveCommand {
  seq: number;
  mx: number; mz: number;
  yaw: number;
  jump: boolean;
  /** Flying and in deep water: up and down, together with mx/mz no longer than 1. */
  my?: number;
  /** Flying only: as fast as it goes. */
  fast?: boolean;
}

/** Deeper than this one swims: the feet hang this far below the surface. */
export const SWIM_DEPTH = 1.3;
/** Share of the usual speed that is left up to the neck in water, and in lava. */
export const SWIM_PACE = 0.55;
const LAVA_PACE = 0.35;
/** Hop out of the water: enough for a low bank, and not for a cliff. */
const SWIM_HOP = 4.6;
/** A bank or a jetty this far above the surface can be climbed out onto, however steep it is under water. */
const LEDGE = 0.8;
/** Deeper in the water than up to the knees one gets out there; not only where one swims, or the last step of a steep shore would hold one fast. */
const HAULS = 0.4;
/** Up to here in the water one still slides down what lies under it. */
const WADES = 0.15;
/** How much of the current a swimmer feels. Knee-deep nobody feels it at all. */
export const PUSH = 0.7;
const PUSH_FROM = 0.4;
/** However wild the water, it carries nobody off faster than this, m/s: slower than one swims, or there would be no way out of it. */
export const PUSH_MAX = 2.4;
/** Whoever comes down faster than this goes under first. */
const DIVE_FROM = 6;
/** Nearer to it than this is on the surface. More than a position loses on its way over the wire, or a hop out of the water would be a hop for one side only. */
export const SKIN = 0.01;
const BUOYANCY = 26, WATER_DRAG = 4.5;
/** Nobody falls faster, m/s. */
const FALL_MAX = 45;

/** Set by `carry`: it was water. */
let afloat = false;
/** What carries somebody at this place: the ground, or where it is deep the water. */
function carry(world: CollisionWorld, x: number, z: number): number {
  const ground = world.height(x, z), w = world.water ? world.water(x, z) : null;
  afloat = w !== null && w.level - SWIM_DEPTH > ground;
  return afloat ? w!.level - SWIM_DEPTH : ground;
}

export function createMoveState(x: number, z: number, yaw: number, world: CollisionWorld): MoveState {
  const y = carry(world, x, z);
  return { x, y, z, vx: 0, vy: 0, vz: 0, yaw, grounded: true, dashT: 0, dashVx: 0, dashVz: 0, mode: afloat ? SWIMMING : ON_FOOT, on: false, want: 0, late: 0 };
}

export function copyMoveState(from: MoveState, to: MoveState): MoveState {
  return Object.assign(to, from);
}

/** What a dash may leave behind at most, m/s: whoever blinks arrives, and does not skid on. */
const DASH_CARRY_MAX = 8;
/** Collisions are looked at least this often along the way, so nothing is fast enough to pass through a palisade. */
const DASH_STEP_M = 0.45;

/** Ground that falls away faster than this many times the steepest climb is a drop: whoever runs over the edge falls. */
const DROP = 1.6;
const slope = { x: 0, z: 0 };
/** Which way is up, and how steeply: rise over run along x and z. One object, overwritten by every call. */
function slopeAt(world: CollisionWorld, x: number, z: number): { x: number; z: number } {
  const e = 0.35;
  slope.x = (world.height(x + e, z) - world.height(x - e, z)) / (2 * e); slope.z = (world.height(x, z + e) - world.height(x, z - e)) / (2 * e);
  return slope;
}
/** What carries the body where it is now, and whether that is water. Known from the last step, so that the land is asked once per step and not three times. */
let footing = 0, onWater = false;

// ── Walls ──
// `climb` is asked of a step, along the way one walks: a riser of half a metre is none. `cliff` is asked of the ground itself, over about a
// metre, whichever way one goes on it: or one would get up anything at a slant. On ground that is no wall nothing of this section does anything.
/** Half of that metre. */
const ARM = 0.5;
/** Steeper than a wall by less than this still holds: or whoever has nearly got to a hold would creep towards it for ever. */
const HOLDS = 0.02;
/** Which way is up on the last ground looked at, and how steep: rise over run, over a metre. `loose`: how much steeper than a wall has to be it is on the gentler side of whoever stands there. */
const face = { x: 0, z: 0, steep: 0, loose: 0 };
/** The land alone, without boards and floors: what people have laid holds everybody. */
const bare = (world: CollisionWorld): Beneath => world.under ?? (world as Beneath);
/** Is it the land itself that carries somebody at this height? Boards lie over it, and the floor of a cave and its mouth under it. */
const isLand = (world: CollisionWorld, x: number, z: number, y: number): boolean => Math.abs(y - bare(world).height(x, z)) < 1e-3;
/** Is the ground at this place, whose height is `y`, a wall? Above it, or on both sides: whoever stands at its rim or at its foot stands well, and whoever stands at its foot does not get up. Leaves `face` behind. */
function wallAt(world: CollisionWorld, x: number, z: number, y: number, bothSides: boolean, ease = 1): boolean {
  if (look(world, x, z) <= world.cliff! * ease) return false;
  const wall = limitAt(world, x, z) * ease; if (face.steep <= wall) return false;
  const u = bare(world), { steep } = face, ax = (face.x / steep) * ARM, az = (face.z / steep) * ARM, above = (u.height(x + ax, z + az) - y) / ARM;
  if (above <= wall) return false;
  if (!bothSides) return true;
  face.loose = Math.min(above, (y - u.height(x - ax, z - az)) / ARM, steep) - wall;
  return face.loose > HOLDS;
}
/** What the ground may be here at most: on a continent it depends on the country. */
const limitAt = (world: CollisionWorld, x: number, z: number): number => (world.cliffAt ? world.cliffAt(x, z) : world.cliff!);
function look(world: CollisionWorld, x: number, z: number): number {
  const u = bare(world); face.x = (u.height(x + ARM, z) - u.height(x - ARM, z)) / (2 * ARM); face.z = (u.height(x, z + ARM) - u.height(x, z - ARM)) / (2 * ARM);
  return face.steep = Math.sqrt(face.x * face.x + face.z * face.z);
}
/** So far up and down one looks before one jumps: a ledge in the middle of a wall is no place to jump from, or one would get up from one to the next. */
const AROUND = 3, BEHIND_HEELS = 1.5;
function onLedge(world: CollisionWorld, x: number, z: number): boolean {
  const u = bare(world), gx = (u.height(x + AROUND, z) - u.height(x - AROUND, z)) / (2 * AROUND), gz = (u.height(x, z + AROUND) - u.height(x, z - AROUND)) / (2 * AROUND), steep = Math.sqrt(gx * gx + gz * gz);
  if (steep <= world.cliff!) return false;
  const wall = limitAt(world, x, z); if (steep <= wall) return false;
  const y = u.height(x, z), ux = gx / steep, uz = gz / steep, drops = (d: number): boolean => y - u.height(x - ux * d, z - uz * d) > wall * d;
  return u.height(x + ux * AROUND, z + uz * AROUND) - y > wall * AROUND && (drops(BEHIND_HEELS) || drops(AROUND));
}

/** Why one does not get there: it is not steep, the step is too high, or the ground is a wall. */
const FREE = 0, STEP = 1, WALL = 2;
/** Would going there mean walking up a cliff? In the air one may pass over whatever is lower than one's feet. If not, that is the new footing. */
function tooSteep(s: MoveState, world: CollisionWorld, climb: number, ledge: number, x: number, z: number): typeof FREE | typeof STEP | typeof WALL {
  if (world.rock !== undefined && world.rock(x, z)) return STEP;
  const to = carry(world, x, z);
  if (to > footing && (s.grounded || to > s.y) && to > ledge) {
    if (world.cliff !== undefined && !afloat && isLand(world, x, z, to) && wallAt(world, x, z, to, false)) return WALL;
    // In a building of some size one steps up onto a floor as onto a crate. Land has no such steps, or one would get up a cliff by them.
    if (to - footing > climb * Math.hypot(x - s.x, z - s.z) + 1e-4 && !(world.floors !== undefined && s.grounded && to - footing <= STEP_UP && !isLand(world, x, z, to))) return STEP;
  }
  footing = to; onWater = afloat;
  return FREE;
}
/** Along the wall of a cave: so far out of the rock one is put at most, a little at a time. */
const OUT_M = [0.002, 0.03, 0.08, 0.14] as const;
/** One small step that respects cliffs: straight on, or else along the foot of the cliff, or else not at all. `ledge`: a swimmer gets out onto anything up to here. `hold`: things that end below this are stepped onto.
 * Answers whether there may be such a thing under the feet now. */
function step(s: MoveState, dx: number, dz: number, world: CollisionWorld, climb: number, ledge: number, radius: number, hold: number): boolean {
  let p = resolveCollisions(world, s.x + dx, s.z + dz, radius, -Infinity, hold), x = p.x, z = p.z;
  if (world.rock !== undefined && world.rock(x, z)) {
    // The wall of a cave bends towards one as often as away: what is left of the step goes along it, and as far out of it as it has to.
    const n = world.wall?.(x, z); if (!n) return true;
    const into = Math.min(0, dx * n.x + dz * n.z), ax = s.x + dx - n.x * into, az = s.z + dz - n.z * into, nx = n.x, nz = n.z;
    for (const out of OUT_M) { p = resolveCollisions(world, ax + nx * out, az + nz * out, radius, -Infinity, hold); x = p.x; z = p.z; if (tooSteep(s, world, climb, ledge, x, z) === FREE) { s.x = x; s.z = z; return wentOver(); } }
    return true;
  }
  const why = tooSteep(s, world, climb, ledge, x, z);
  if (why === WALL) return along(s, dx, dz, world, climb, ledge, radius, hold);
  if (why === STEP) {
    if (world.cliff !== undefined && besideWall(s, world, x, z)) return along(s, dx, dz, world, climb, ledge, radius, hold);
    const g = slopeAt(world, s.x + dx, s.z + dz), up = (dx * g.x + dz * g.z) / (g.x * g.x + g.z * g.z + 1e-9);
    if (up <= 0) return true;
    p = resolveCollisions(world, s.x + dx - g.x * up, s.z + dz - g.z * up, radius, -Infinity, hold); x = p.x; z = p.z;
    const still = tooSteep(s, world, climb, ledge, x, z);
    if (still === WALL || (still === STEP && world.cliff !== undefined && besideWall(s, world, x, z))) return along(s, dx, dz, world, climb, ledge, radius, hold);
    if (still === STEP) return true;
  }
  s.x = x; s.z = z;
  return wentOver();
}
/** So far round about, metres, the land is smoothed for whoever goes along a wall: it is made of triangles of two metres, and by the single one he would stop at every corner. */
const RUNS = 1.5, DIAG = RUNS * Math.SQRT1_2;
/** Which way is up on the smoothed land: what the ground does on average within that circle, which is the slope of its average height. So whoever goes across it stays on one level of that, however the triangles lie. */
const run = { x: 0, z: 0, g2: 0 };
function runs(world: CollisionWorld, x: number, z: number): void {
  const u = bare(world), e = u.height(x + RUNS, z), w = u.height(x - RUNS, z), n = u.height(x, z + RUNS), o = u.height(x, z - RUNS), en = u.height(x + DIAG, z + DIAG), eo = u.height(x + DIAG, z - DIAG), wn = u.height(x - DIAG, z + DIAG), wo = u.height(x - DIAG, z - DIAG);
  run.x = (e - w + (en + eo - wn - wo) * Math.SQRT1_2) / (4 * RUNS); run.z = (n - o + (en + wn - eo - wo) * Math.SQRT1_2) / (4 * RUNS); run.g2 = run.x * run.x + run.z * run.z;
}
/** Is a step that is too high one onto a wall? It is if the land is one there, round about, or a little further up. On land that is no wall anywhere near it never is, whatever stands about there. */
function besideWall(s: MoveState, world: CollisionWorld, x: number, z: number): boolean {
  const wall = limitAt(world, x, z); if (wall === Infinity) return false;
  if (look(world, x, z) > wall) return true;
  const u = bare(world), y = u.height(x, z), { steep } = face;
  if (steep > 1e-3) for (let d = ARM; d <= RUNS; d += ARM) if (u.height(x + (face.x / steep) * d, z + (face.z / steep) * d) - y > wall * d) return true;
  runs(world, s.x, s.z); return run.g2 > wall * wall;
}
/** Of every metre along a wall one loses so much down it: more than all rounding, or a clever way of slanting would get somebody up after all. */
const GIVES = 0.012;
/** Where the smoothed way leads through a tooth of rock he goes round it, if so much of that still leads along the wall. Less would be a trembling, to and fro across it. */
const EARNS = 0.2, ROUNDS = 3;
/** Whoever has less than this share of his pace along the wall presses his nose against it. */
const STANDS = 0.12;
/** Along a wall, with the whole share of his pace that points along it. The rest of it the wall takes from him. */
function along(s: MoveState, dx: number, dz: number, world: CollisionWorld, climb: number, ledge: number, radius: number, hold: number): boolean {
  const wx = dx, wz = dz, far = Math.hypot(dx, dz);
  runs(world, s.x, s.z);
  // Half a step ahead first, and the whole step by what the wall does there.
  for (let half = 0; half < 2; half++) {
    if (half) runs(world, s.x + dx / 2, s.z + dz / 2);
    if (run.g2 < 1e-6) return true;
    const up = (wx * run.x + wz * run.z) / run.g2; dx = wx; dz = wz;
    if (up > 0) { dx -= run.x * up; dz -= run.z * up; }
  }
  // Straight at it: there one stands, and quite still.
  if (Math.hypot(dx, dz) < STANDS * far) { if (s.dashT <= 0) s.vx = s.vz = 0; return true; }
  const steep = Math.sqrt(run.g2), ux = run.x / steep, uz = run.z / steep, give = GIVES * Math.hypot(dx, dz);
  // The ground that still holds draws back here and comes forward there. He follows it exactly, as far in as it lets him: a whole step in, and none, and a whole one again would be a jolting.
  const inX = wx - dx, inZ = wz - dz; let part = 0;
  if (inX * inX + inZ * inZ > 1e-8) for (let more = 0.5; more > 0.05; more /= 2) {
    const was = footing, wet = onWater, p = resolveCollisions(world, s.x + dx + inX * (part + more), s.z + dz + inZ * (part + more), radius, -Infinity, hold);
    if (tooSteep(s, world, climb, ledge, p.x, p.z) === FREE) part += more;
    footing = was; onWater = wet;
  }
  if (s.dashT <= 0) { const v = (s.vx * ux + s.vz * uz) * (1 - part); if (v > 0) { s.vx -= ux * v; s.vz -= uz * v; } }
  if (part > 0) { dx += inX * part; dz += inZ * part; } else { dx -= ux * give; dz -= uz * give; }
  const cx = dx, cz = dz, l = Math.hypot(dx, dz);
  for (let i = 0; i < ROUNDS; i++) {
    const p = resolveCollisions(world, s.x + dx, s.z + dz, radius, -Infinity, hold), x = p.x, z = p.z, over = wentOver(), d = Math.hypot(x - s.x, z - s.z);
    if (i > 0 && (x - s.x) * cx + (z - s.z) * cz < EARNS * d * l) return true;
    if (world.rock !== undefined && world.rock(x, z)) return true;
    const to = carry(world, x, z), high = to - Math.max(footing, s.grounded ? -Infinity : s.y);
    if (high <= climb * d + 1e-4 || to <= ledge) { s.x = x; s.z = z; footing = to; onWater = afloat; return over; }
    const e = 0.02, gx = (world.height(x + e, z) - world.height(x - e, z)) / (2 * e), gz = (world.height(x, z + e) - world.height(x, z - e)) / (2 * e), g2 = gx * gx + gz * gz;
    if (g2 < 1e-4) return true;
    const off = (1.02 * high) / g2; dx = x - s.x - gx * off; dz = z - s.z - gz * off;
    const m = Math.hypot(dx, dz); if (m > l) { dx *= l / m; dz *= l / m; }
  }
  return true;
}

/** Down a wall: so many m/s along its face, more the steeper it is, and how fast one gets into it. */
const SLIDE = 14, SLIDE_ACCEL = 22;
/** What is left of the pace for steering meanwhile. So much steeper than a wall has to be it takes to slide wholly; up to there one goes over from standing into it, without a jerk at the edge of a hold. */
const SLIDE_STEER = 0.45, SLIDES_WHOLLY = 0.5;
/** Where it is so steep that one leaves it, one falls. */
const SHEER = 4;
/** Whoever stands on a wall without a hold goes down it, by the same smoothed land by which he goes along it. `face` is the wall's. */
function slide(s: MoveState, cmd: MoveCommand, speed: number, world: CollisionWorld, dt: number): void {
  runs(world, s.x, s.z);
  const l = Math.sqrt(run.g2) || 1, ux = run.x / l, uz = run.z / l, { steep } = face, t = Math.min(1, face.loose / SLIDES_WHOLLY), pace = (SLIDE * face.loose) / (1 + steep * steep);
  const steer = (speed * (1 - (1 - SLIDE_STEER) * t)) / Math.max(1, Math.hypot(cmd.mx, cmd.mz));
  let mx = cmd.mx * steer, mz = cmd.mz * steer;
  const up = mx * ux + mz * uz; if (up > 0) { const most = STANDS * Math.hypot(mx, mz); mx -= ux * up; mz -= uz * up; if (Math.hypot(mx, mz) < most) mx = mz = 0; }
  // Nothing carries anybody on upwards.
  const v = s.vx * ux + s.vz * uz; if (v > 0) { s.vx -= ux * v; s.vz -= uz * v; }
  const dvx = mx - ux * pace - s.vx, dvz = mz - uz * pace - s.vz, dv = Math.hypot(dvx, dvz), most = (GROUND_ACCEL + (SLIDE_ACCEL - GROUND_ACCEL) * t) * dt, k = dv > most ? most / dv : 1;
  s.vx += dvx * k; s.vz += dvz * k;
}

/** How hard an updraught takes hold, m/s². */
const VENT_ACCEL = 34;

/** Whoever comes to rest on a rail or on the rim of a crate slips off it, this fast, m/s. */
const SLIP = 3.5;

/** Mutates `s` by exactly one INPUT_DT. `speed` is the current max speed after snares (0 = rooted/dead/stunned). */
export function stepMovement(s: MoveState, cmd: MoveCommand, speed: number, world: CollisionWorld, radius = PLAYER_RADIUS): void {
  const c = world.carried?.(); if (c) { s.x = c.x; s.y = c.y; s.z = c.z; s.vx = s.vy = s.vz = s.dashT = 0; s.grounded = s.on = false; s.yaw = cmd.yaw; return; }
  const dt = INPUT_DT;
  s.yaw = cmd.yaw;
  if (s.mode === FLYING) { s.on = false; s.want = s.late = 0; stepFlight(s, cmd, speed, world); return; }
  if (s.mode === DIVING || goesUnder(s, cmd, speed, world)) { s.on = false; s.want = s.late = 0; if (stepDive(s, cmd, speed, world, radius)) return; }
  if (cmd.jump) s.want = JUMP_EARLY; else if (s.want > 0) s.want--;

  // Copied out at once: whoever answers may use the same object for the next answer.
  const w = world.water ? world.water(s.x, s.z) : null, level = w ? w.level : -Infinity;
  /** 0: dry feet, 1: swimming. */
  const wet = w ? Math.max(0, Math.min(1, (level - s.y) / SWIM_DEPTH)) : 0, push = w ? PUSH * Math.max(0, (wet - PUSH_FROM) / (1 - PUSH_FROM)) : 0;
  const flow = w ? Math.hypot(w.flowX, w.flowZ) : 0, tamed = flow * push > PUSH_MAX ? PUSH_MAX / flow : push, swims = wet > 0.995;
  // A floor that turns takes along whoever stands on it, and nobody who is in the air.
  const floor = world.turns && s.grounded ? world.turns(s.x, s.z) : null;
  /** The floor itself goes up or down: one's feet stay on it. */
  const rides = world.rides !== undefined && s.grounded && world.rides(s.x, s.z), wind = world.winds && !s.grounded ? world.winds(s.x, s.z) : null;
  const pushX = ((w ? w.flowX * tamed : 0) + (floor ? floor.x : 0) + (wind ? wind.x : 0)) * dt, pushZ = ((w ? w.flowZ * tamed : 0) + (floor ? floor.z : 0) + (wind ? wind.z : 0)) * dt;
  if (w) speed *= w.kind === 'lava' ? 1 - (1 - LAVA_PACE) * wet : 1 - (1 - SWIM_PACE) * wet * wet;

  /** On a wall, with nothing to stand on. In water that reaches over the ankles one stands anywhere. */
  const slides = world.cliff !== undefined && s.grounded && !s.on && wet < WADES && isLand(world, s.x, s.z, s.y) && wallAt(world, s.x, s.z, s.y, true);
  if (s.dashT > 0) {
    s.vx = s.dashVx;
    s.vz = s.dashVz;
    s.dashT = Math.max(0, s.dashT - dt);
    // Leave the dash with a little carry instead of a dead stop.
    if (s.dashT === 0) { const k = Math.min(0.25, DASH_CARRY_MAX / (Math.hypot(s.vx, s.vz) || 1)); s.vx *= k; s.vz *= k; }
  } else if (slides) {
    slide(s, cmd, speed, world, dt);
  } else {
    let mx = cmd.mx, mz = cmd.mz;
    const m = Math.hypot(mx, mz);
    if (m > 1) { mx /= m; mz /= m; }
    const tx = mx * speed, tz = mz * speed;
    const accel = m > 0.01 ? (s.grounded ? GROUND_ACCEL : AIR_ACCEL) : s.grounded ? GROUND_DECEL : AIR_DECEL;
    const dvx = tx - s.vx, dvz = tz - s.vz;
    const dv = Math.hypot(dvx, dvz);
    const max = accel * dt;
    if (dv <= max) { s.vx = tx; s.vz = tz; }
    else { s.vx += (dvx / dv) * max; s.vz += (dvz / dv) * max; }
    if (s.want > 0 && speed > 0 && (s.grounded ? swims || s.on || sureFooted(world, s.x, s.z) : s.late > 0)) {
      s.vy = swims ? SWIM_HOP : JUMP_SPEED;
      s.grounded = s.on = false; s.want = s.late = 0;
    }
  }
  if (s.late > 0) s.late--;

  if (world.climb !== undefined) {
    // Whoever stands somewhere stands on what carries them there.
    if (s.grounded) { footing = rides ? carry(world, s.x, s.z) : s.y; onWater = s.mode === SWIMMING; } else { footing = carry(world, s.x, s.z); onWater = afloat; }
  }
  const hops = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vz) * dt) / DASH_STEP_M)), { climb } = world, wasX = s.x, wasZ = s.z;
  // Up to here a thing with a top is a step, and no wall.
  const hold = s.y + (s.grounded ? STEP_UP : STEP_AIR);
  let over = s.on;
  for (let i = 0; i < hops; i++) {
    const dx = (s.vx * dt + pushX) / hops, dz = (s.vz * dt + pushZ) / hops;
    if (climb !== undefined) {
      over = step(s, dx, dz, world, climb, wet > HAULS ? level + LEDGE : -Infinity, radius, hold) || over;
      // Onto a bridge, off its end, over its side: which floor carries him follows from where his feet are.
      const off = world.floors === undefined ? 0 : world.floors.shift(s.x, s.z, s.grounded ? footing : s.y);
      if (off !== 0) { s.x += off; footing = carry(world, s.x, s.z); onWater = afloat; }
      continue;
    }
    const p = resolveCollisions(world, s.x + dx, s.z + dz, radius, -Infinity, hold);
    s.x = p.x;
    s.z = p.z;
    over = wentOver() || over;
  }

  let land = footing;
  if (climb === undefined) land = carry(world, s.x, s.z); else afloat = onWater;
  // What stands about may be higher than the ground it stands on. `on`: it is what carries us.
  const top = over ? standOn(world, s.x, s.z, radius, hold) : null, on = top !== null && top.y > land - 1e-3, ground = on ? top.y : land;
  if (s.grounded) {
    const down = s.y - ground;
    // Off a thing one steps down as far as one steps up. Off a cliff one falls, and so one does off a thing.
    if (s.on ? down > STEP_UP : climb !== undefined && !rides && down > (slides ? SHEER : climb * DROP) * Math.hypot(trueDx(wasX, s.x), s.z - wasZ) + 0.02) {
      const v = Math.hypot(s.vx, s.vz) || 1;
      s.late = s.on || sureFooted(world, wasX - (s.vx / v) * BEHIND, wasZ - (s.vz / v) * BEHIND) ? JUMP_LATE : 0;
      s.grounded = false; s.vy = 0;
    }
  }
  const vent = world.vents ? world.vents(s.x, s.y, s.z) : null;
  if (vent !== null && vent > 0 && !afloat) {
    // The wind has one: up, and no faster than it blows.
    s.grounded = s.on = false;
    s.vy = Math.min(vent, Math.max(s.vy, -vent) + VENT_ACCEL * dt);
    s.y = Math.max(land, s.y + s.vy * dt);
  } else if (s.grounded) {
    s.y = ground;
    s.vy = 0;
  } else if (afloat && !on && s.y < ground - SKIN) {
    // Under water: it slows whoever fell in, and carries them up again.
    s.vy += ((ground - s.y) * BUOYANCY - s.vy * WATER_DRAG) * dt;
    s.y += s.vy * dt;
    const bed = world.height(s.x, s.z);
    if (s.y < bed) { s.y = bed; s.vy = Math.max(0, s.vy); }
    if (s.y >= ground || (ground - s.y < 0.03 && Math.abs(s.vy) < 0.4)) { s.y = ground; s.vy = 0; s.grounded = true; }
  } else {
    s.vy = Math.max(-FALL_MAX, s.vy - (s.dashT > 0 ? GRAVITY : s.vy > 0 ? JUMP_GRAVITY : FALL_GRAVITY) * dt);
    if (vent !== null && s.vy < vent) s.vy = Math.min(vent, s.vy + VENT_ACCEL * 2 * dt);
    s.y += s.vy * dt;
    // On the way up one passes the edge of a crate; only coming down does one land on it. A jump on level ground comes down on a
    // whole step, exactly at the ground: here, too, a hair must not decide which step it is.
    if (s.y <= land + TOUCH || (s.vy <= 0 && s.y <= ground + TOUCH)) {
      if (afloat && !on && s.vy < -DIVE_FROM) s.vy *= 0.5; else { s.y = ground; s.vy = 0; s.grounded = true; }
    }
  }
  s.on = on && s.grounded;
  if (s.on && !top!.firm && ground - land > STEP_UP && s.dashT <= 0) slip(s, top!);
  s.mode = afloat && s.y <= land ? SWIMMING : ON_FOOT;
  // Over the line in the mouth of a cave: the ground is the same on both sides of it, and so is everything about him but x.
  if (world.seam !== undefined) s.x += world.seam(wasX, wasZ, s.x, s.z);
}

/** So far behind an edge one looks whether there was firm ground: at the edge itself it is steep by nature. */
const BEHIND = 0.7;

/** Along a rail one may run. Whoever stops there slides off it, the way they were going. */
function slip(s: MoveState, edge: Under): void {
  if (Math.hypot(s.vx, s.vz) >= SLIP) return;
  const across = s.vx * edge.offX + s.vz * edge.offZ, way = edge.thin && across < -0.3 ? -1 : 1;
  s.vx = edge.offX * way * SLIP; s.vz = edge.offZ * way * SLIP;
}

/**
 * Nobody jumps up a cliff hop by hop: the ground has to hold one's feet first. At the foot of a wall it does, however
 * steep it is right in front of one's nose: there the way back is level.
 */
function sureFooted(world: CollisionWorld, x: number, z: number): boolean {
  if (world.climb === undefined) return true;
  if (world.cliff !== undefined && onLedge(world, x, z)) return false;
  const g = slopeAt(world, x, z), steep = Math.hypot(g.x, g.z), most = world.climb * 1.1;
  return steep <= most || Math.abs(world.height(x, z) - world.height(x - (g.x / steep) * FOOT, z - (g.z / steep) * FOOT)) <= most * FOOT;
}
/** So far behind one's heels the ground has to be level at the foot of a wall. */
const FOOT = 0.35;

// ── For whoever plans a way ──
/** Is the ground here a wall that nobody stands on? Boards and floors never are. */
export const isWall = (world: CollisionWorld, x: number, z: number): boolean => { const y = world.height(x, z); return world.cliff !== undefined && isLand(world, x, z, y) && wallAt(world, x, z, y, true); };
/** Does one get up from here to there, straight, a few metres at most? By the rule of the step above, looked at every quarter of a metre: a rise no longer than that stops nobody for long, and one of half a metre does. Things that stand about are not asked. `ease`: below 1 for whoever plans a way and does not want one that goes through a gap a hand wide. */
export function getsUp(world: CollisionWorld, ax: number, az: number, bx: number, bz: number, ease = 1): boolean {
  const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l * 4)); let y = world.height(ax, az);
  for (let i = 1; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, to = world.height(x, z);
    if (to > y && ((world.climb !== undefined && to - y > (world.climb * l) / n + 0.02 && !(world.floors !== undefined && to - y <= STEP_UP && !isLand(world, x, z, to))) || (world.cliff !== undefined && isLand(world, x, z, to) && wallAt(world, x, z, to, false, ease)))) return false;
    y = to;
  }
  return true;
}

/** Where a command is headed: the way it walks, or the way it looks. Both sides work it out from the same numbers. */
export const headingOf = (cmd: { mx: number; mz: number; yaw: number }): number => (Math.abs(cmd.mx) + Math.abs(cmd.mz) > 0.01 ? Math.atan2(cmd.mx, cmd.mz) : cmd.yaw);

/** A dash that ends less than this below the surface stays on it. */
const DIPS = 0.6;

/** Start a dash covering `distance` metres over `seconds` in world direction (dx, dz). `rise`: so many metres up meanwhile (or down), in the water; from the surface it takes one under. */
export function startDash(s: MoveState, dx: number, dz: number, distance: number, seconds: number, hop = 0, rise = 0): void {
  if (s.mode === FLYING) return;
  const m = Math.hypot(dx, dz) || 1;
  // Whole steps at full speed and one that hands over, and the clock runs out in the middle of that one:
  // rounded on its way over the wire it must not come to a step more or less, which for a blink is over a metre.
  const steps = Math.max(1, Math.round(seconds / INPUT_DT)), v = distance / (steps * INPUT_DT);
  s.dashVx = (dx / m) * v;
  s.dashVz = (dz / m) * v;
  s.dashT = (steps + 0.5) * INPUT_DT;
  // Nobody hops under water.
  if (s.mode === SWIMMING && rise < -DIPS) s.mode = DIVING;
  if (s.mode === DIVING) s.vy = rise / (steps * INPUT_DT); else if (hop > 0) { s.vy = hop; s.grounded = s.on = false; }
}
