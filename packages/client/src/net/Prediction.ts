import {
  DIVING, FLYING, INPUT_DT, ON_FOOT, PLAYER_RADIUS, SWIMMING, STEP_UP, copyMoveState, createMoveState, createPace, endFlight, headingOf, paceAt, resolveCollisions, sheetOf, startDash, startFlight, stepMovement, trueDx, trueX, unpackFeet,
  type CollisionWorld, type MoveCommand, type MoveState, type Pace, type SelfMove, type WireCommand,
} from '@frontier/shared';

/** Commands kept for replay: 4 s at 60 Hz, far beyond any playable latency. */
const RING = 256;
const ERROR_HALF_LIFE_S = 0.1;
/** Being shouldered aside by a building that has just gone up: metres, not centimetres, so take longer over it. */
const SHOVE_HALF_LIFE_S = 0.16;
/** For this many commands after buildings change, the server may still be moving us out of one. */
const SHOVE_WINDOW = 60;
/** Past this the correction is a teleport and must look like one. Whoever races along in the air is allowed as much as they cover in this time. */
const HARD_SNAP_M = 3, HARD_SNAP_S = 0.15;
/** A step up or down of more than this is drawn as one, and not as a jolt. */
const STEP_SEEN_M = 0.05, /** Going over a rock is no step until it gets as steep as this. */ STEP_STEEP_M = 0.15;
/** Below a centimetre a correction is invisible; do not count it as one. */
const CORRECTION_M = 0.01;
const ERROR_WINDOW = 100;
/** Command values are rounded before they are used, so both sides simulate the same number. */
const quantize = (v: number) => Math.round(v * 1e4) / 1e4;

export interface DashParams { dx: number; dz: number; distance: number; seconds: number; hop: number; /** Metres up or down, in the water. */ rise?: number }
interface PendingDash extends DashParams { req: number; seq: number; confirmed: boolean }
/** Up on a mount, or down from it, right after this command. */
interface PendingRide { seq: number; on: boolean }

export interface ReconcileStats { last: number; avg: number; max: number }

/** Where the character is drawn this frame. */
export interface PredictedPose { x: number; y: number; z: number; vx: number; vy: number; vz: number; speed: number; grounded: boolean; /** On the land, or in a cave below it. */ sheet: number }

/**
 * Client-side prediction for the local character: run the server's own movement step the moment
 * input happens, then rewind to each authoritative state and replay what it has not seen yet.
 */
export class Prediction {
  readonly state: MoveState;
  private readonly before: MoveState;
  private readonly ring: MoveCommand[] = Array.from({ length: RING }, () => ({ seq: 0, mx: 0, mz: 0, yaw: 0, jump: false, my: 0, fast: false }));
  private readonly dashes: PendingDash[] = [];
  private readonly rides: PendingRide[] = [];
  private seqValue = 0;
  private ackedSeq = 0;
  private batchFrom = 1;
  private prevX = 0; private prevY = 0; private prevZ = 0;
  private lastAlpha = 1;
  private offX = 0; private offY = 0; private offZ = 0;
  /** Speed per command, as the server announces it. */
  private pace: Pace = createPace();
  /** Newest command that may still be corrected by a shove rather than a teleport. */
  private shoveUntil = -1;
  private readonly errors = new Float64Array(ERROR_WINDOW);
  private errorCount = 0;
  private lastError = 0;
  private corrections = 0;

  private world: CollisionWorld;

  constructor(world: CollisionWorld, x = 0, z = 0, yaw = 0) {
    this.world = world;
    this.state = createMoveState(x, z, yaw, world);
    this.before = createMoveState(x, z, yaw, world);
    this.markPrev();
  }

  /** Sequence number of the newest command. */
  get seq(): number { return this.seqValue; }
  get acked(): number { return this.ackedSeq; }
  get pending(): number { return this.seqValue - this.ackedSeq; }
  get speed(): number { return paceAt(this.pace, this.seqValue + 1); }
  get dashing(): boolean { return this.state.dashT > 0; }
  get flying(): boolean { return this.state.mode === FLYING; }
  /** On the surface of deep water, and below it. */
  get swimming(): boolean { return this.state.mode === SWIMMING; }
  get diving(): boolean { return this.state.mode === DIVING; }
  /** Total visible corrections so far; the metrics layer turns it into a rate. */
  get correctionCount(): number { return this.corrections; }

  /** New zone, teleport or fresh session: history no longer describes anything real. */
  reset(world: CollisionWorld, x: number, z: number, yaw: number, restartSequence: boolean): void {
    this.world = world;
    Object.assign(this.state, createMoveState(x, z, yaw, world));
    this.dashes.length = 0;
    this.rides.length = 0;
    this.offX = this.offY = this.offZ = 0;
    this.shoveUntil = -1;
    if (restartSequence) { this.seqValue = 0; this.pace = createPace(); }
    // Whatever was announced was about commands that no longer count.
    this.pace.next = null;
    this.ackedSeq = this.seqValue;
    this.batchFrom = this.seqValue + 1;
    this.markPrev();
  }

  /**
   * Buildings around us came or went. The world object is live, so prediction already uses the new
   * ones; if one now stands where we do, step out of it at once but slide there on screen.
   */
  collisionChanged(): void {
    this.shoveUntil = this.seqValue + SHOVE_WINDOW;
    const s = this.state;
    const free = resolveCollisions(this.world, s.x, s.z, PLAYER_RADIUS, s.y, s.y + STEP_UP);
    if (Math.hypot(free.x - s.x, free.z - s.z) < 1e-6) return;
    const oldX = this.renderX(), oldY = this.renderY(), oldZ = this.renderZ();
    const lift = s.y - this.world.height(s.x, s.z);
    s.x = free.x; s.z = free.z;
    s.y = this.world.height(s.x, s.z) + lift;
    this.markPrev();
    this.offX += oldX - this.renderX();
    this.offY += oldY - this.renderY();
    this.offZ += oldZ - this.renderZ();
  }

  /** Simulate one 1/60 s command now and remember it for sending and replay. `my` counts only in the air and in deep water, `fast` only in the air. */
  step(mx: number, mz: number, yaw: number, jump: boolean, my = 0, fast = false): void {
    const cmd = this.ring[++this.seqValue % RING]!;
    cmd.seq = this.seqValue;
    cmd.mx = quantize(mx);
    cmd.mz = quantize(mz);
    cmd.yaw = quantize(yaw);
    cmd.jump = jump;
    cmd.my = this.state.mode !== ON_FOOT ? quantize(my) : 0;
    cmd.fast = this.flying && fast;
    this.markPrev();
    const s = this.state, stood = s.grounded, was = s.on, swam = s.mode === SWIMMING;
    stepMovement(s, cmd, paceAt(this.pace, cmd.seq), this.world);
    // Onto a stone or down from it in one step: the feet are there at once, the eye follows.
    if (s.grounded && (s.on || was) && (stood || s.y > this.prevY)) { const up = s.y - this.prevY; if (Math.abs(up) > (s.on === was ? STEP_STEEP_M : STEP_SEEN_M)) { this.offY -= up; this.prevY = s.y; } }
    // Out of the water onto a bank or a jetty: two metres up in one step for the feet, a pull and a swing for the eye.
    if (swam && s.mode === ON_FOOT && s.grounded && s.y - this.prevY > STEP_SEEN_M) { this.offY -= s.y - this.prevY; this.prevY = s.y; }
    if (this.pending >= RING) this.ackedSeq = this.seqValue - RING + 1;
  }

  /** Commands stepped but not yet put on the wire. */
  get unsent(): number { return this.seqValue - this.batchFrom + 1; }

  /** Take the unsent commands for one input message. */
  takeBatch(max = 30): WireCommand[] {
    const out: WireCommand[] = [];
    while (this.batchFrom <= this.seqValue && out.length < max) {
      const c = this.ring[this.batchFrom++ % RING]!;
      const flags = (c.jump ? 1 : 0) | (c.fast ? 2 : 0);
      out.push(c.my ? [c.seq, c.mx, c.mz, c.yaw, flags, c.my] : [c.seq, c.mx, c.mz, c.yaw, flags]);
    }
    return out;
  }

  /** Where the newest command is headed. */
  get heading(): number { return headingOf(this.ring[this.seqValue % RING]!); }

  /** Start a dash right after the newest command, exactly where the server will start it. */
  dash(req: number, p: DashParams): void {
    this.dashes.push({ ...p, req, seq: this.seqValue, confirmed: false });
    startDash(this.state, p.dx, p.dz, p.distance, p.seconds, p.hop, p.rise);
  }

  /** Take off or get off right after the newest command, exactly where the server will. Returns that command. */
  ride(on: boolean): number {
    this.rides.push({ seq: this.seqValue, on });
    this.applyRide(on);
    return this.seqValue;
  }
  private applyRide(on: boolean): void { if (on) startFlight(this.state); else endFlight(this.state, this.world); }

  confirmDash(req: number): void {
    for (const d of this.dashes) if (d.req === req) d.confirmed = true;
  }

  /** The server refused it: forget the dash and let the next snapshot walk us back. */
  cancelDash(req: number): void {
    const i = this.dashes.findIndex((d) => d.req === req);
    if (i >= 0) this.dashes.splice(i, 1);
  }

  /** Rewind to the authoritative state after command `ack`, replay the rest, return the error in metres. */
  reconcile(m: SelfMove): number {
    if (m.ack < this.ackedSeq || m.ack > this.seqValue) return 0;
    const s = this.state;
    copyMoveState(s, this.before);
    const oldX = this.renderX(), oldY = this.renderY(), oldZ = this.renderZ();
    this.ackedSeq = m.ack;
    this.pace.spd = m.spd;
    this.pace.next = m.nx ?? null;
    s.x = m.x; s.y = m.y; s.z = m.z;
    s.vx = m.vx; s.vy = m.vy; s.vz = m.vz;
    s.grounded = m.g;
    s.dashT = m.dT; s.dashVx = m.dx; s.dashVz = m.dz;
    s.mode = m.m ?? ON_FOOT;
    unpackFeet(m.f ?? 0, s);
    this.markPrev();

    for (let i = this.dashes.length - 1; i >= 0; i--) {
      const d = this.dashes[i]!;
      if (d.seq > m.ack) continue;
      // Already part of the server's state, or acknowledged long enough ago to be over.
      if (d.confirmed || m.dT > 0) this.dashes.splice(i, 1);
      // The server has run past the key press without seeing the cast yet: it will start late.
      else startDash(s, d.dx, d.dz, d.distance, d.seconds, d.hop, d.rise);
    }
    // On the very command it was pressed at, the server's own word tells whether it has seen that yet.
    while (this.rides.length > 0 && (this.rides[0]!.seq < m.ack || (this.rides[0]!.seq === m.ack && this.rides[0]!.on === this.flying))) this.rides.shift();
    for (const r of this.rides) if (r.seq === m.ack) this.applyRide(r.on);
    for (let q = m.ack + 1; q <= this.seqValue; q++) {
      if (q === this.seqValue) this.markPrev();
      stepMovement(s, this.ring[q % RING]!, paceAt(this.pace, q), this.world);
      for (const d of this.dashes) if (d.seq === q) startDash(s, d.dx, d.dz, d.distance, d.seconds, d.hop, d.rise);
      for (const r of this.rides) if (r.seq === q) this.applyRide(r.on);
    }
    s.yaw = this.before.yaw;

    const err = Math.hypot(trueDx(this.before.x, s.x), s.y - this.before.y, s.z - this.before.z);
    if (err > Math.max(HARD_SNAP_M, HARD_SNAP_S * Math.hypot(s.vx, s.vy, s.vz)) && m.ack > this.shoveUntil) {
      this.offX = this.offY = this.offZ = 0;
    } else if (err > 0) {
      // Keep drawing where we were; the difference melts away in sample().
      this.offX += oldX - this.renderX();
      this.offY += oldY - this.renderY();
      this.offZ += oldZ - this.renderZ();
    }
    this.lastError = err;
    this.errors[this.errorCount++ % ERROR_WINDOW] = err;
    if (err > CORRECTION_M) this.corrections++;
    return err;
  }

  /**
   * Pose between the last two fixed steps. `alpha` is how far the accumulator is into the next
   * step, so motion is smooth at any refresh rate. It is slightly negative after a step that ran
   * early (see LocalPlayer.stepNow); extending the line backwards keeps that seamless too.
   */
  sample(alpha: number, dt: number, out: PredictedPose): PredictedPose {
    const k = 0.5 ** (dt / (this.seqValue <= this.shoveUntil ? SHOVE_HALF_LIFE_S : ERROR_HALF_LIFE_S));
    this.offX *= k; this.offY *= k; this.offZ *= k;
    this.lastAlpha = Math.max(-1, Math.min(1, alpha));
    const s = this.state;
    out.x = this.renderX() + this.offX;
    out.y = this.renderY() + this.offY;
    out.z = this.renderZ() + this.offZ;
    out.vx = s.vx; out.vy = s.vy; out.vz = s.vz;
    // Real displacement, not intent: running into a wall must not look like running.
    out.speed = Math.min(Math.hypot(s.vx, s.vz), Math.hypot(trueDx(this.prevX, s.x), s.z - this.prevZ) / INPUT_DT);
    out.grounded = s.grounded; out.sheet = sheetOf(s.x);
    return out;
  }

  /** Remaining visual error offset in metres. */
  get visualError(): number { return Math.hypot(this.offX, this.offY, this.offZ); }

  errorStats(): ReconcileStats {
    const n = Math.min(this.errorCount, ERROR_WINDOW);
    let sum = 0, max = 0;
    for (let i = 0; i < n; i++) { const e = this.errors[i]!; sum += e; if (e > max) max = e; }
    return { last: this.lastError, avg: n ? sum / n : 0, max };
  }

  resetStats(): void {
    this.errorCount = 0; this.lastError = 0; this.corrections = 0;
  }

  private markPrev(): void { this.prevX = this.state.x; this.prevY = this.state.y; this.prevZ = this.state.z; }
  /** Where it truly is, whichever sheet of the map one is on: in the picture nobody moves twelve kilometres (shared/caves/under.ts). */
  private renderX(): number { return trueX(this.prevX) + trueDx(this.prevX, this.state.x) * this.lastAlpha; }
  private renderY(): number { return this.prevY + (this.state.y - this.prevY) * this.lastAlpha; }
  private renderZ(): number { return this.prevZ + (this.state.z - this.prevZ) * this.lastAlpha; }
}
