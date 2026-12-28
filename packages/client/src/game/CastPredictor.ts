import { AT_HOME,
  AURAS, GCD_MS, SLIDE_CAST_MS, SPELL_QUEUE_MS, hasted,
  type Ability, type CastFailReason, type CastStopReason, type SelfState, type WireAura,
} from '@frontier/shared';
import type { ClientEvent, PredictedCast } from '../contracts.ts';

/**
 * Runs the player's own GCD, cooldowns, cast bar and spell queue locally so that a key press is
 * answered in the same frame. The server repeats every check; when it disagrees we roll back.
 *
 * Time: everything here is in server-clock ms as seen by this client. A key pressed at T reaches
 * the server one trip later, so the server's timers always end `lead` ms after ours. Server values
 * are shifted back by that lead: "ready" then means "a message sent now will not be too early".
 */
export interface CastEnv {
  now(): number;
  /** One-way latency estimate in ms. */
  lead(): number;
  self(): SelfState | null;
  level(): number;
  auras(): readonly WireAura[];
  alive(): boolean;
  /**
   * How long movement (keys, air, dash) has been going on, in simulated ms; 0 = standing still.
   * Counted in commands because the server judges casts by the command that moved, not by when a
   * packet arrived or a frame was drawn.
   */
  movingFor(): number;
  /** Until when my hands are busy with something that is not an ability (lifting a crate); 0 = free. */
  busyUntil?(): number;
  /** Target-dependent rules: existence, faction, range, line of sight. */
  checkTarget(def: Ability, target: number | null): CastFailReason | null;
  /** Is there a companion to send? */
  hasPet?(): boolean;
  /** Put the cast on the wire. `using`: auras it counts on, which the server has to have as well. Returns the request id. */
  send(abil: string, target: number | null, using: readonly string[]): number;
  emit(ev: ClientEvent): void;
  /** Start predicted movement effects (Disengage, a rush at the target). */
  startMovement(def: Ability, req: number, target: number | null): void;
  cancelMovement(req: number): void;
  confirmMovement(req: number): void;
  /** The ability goes off now, as far as the player can see: launch it. */
  release(def: Ability, target: number | null): void;
}

interface Sweep { start: number; end: number }
interface Queued { def: Ability; target: number | null; /** null = still held locally. */ req: number | null; /** Held casts give up at this time. */ until: number; /** When it may be put on the wire. */ sendAt: number }
interface Request { req: number; def: Ability; at: number; executed: boolean; confirmed: boolean; gcd: Sweep | null; cd: Sweep | null; prevGcd: Sweep }

/** Letting go of W and pressing a cast key together should cast, whichever finger was faster. */
const STILL_GRACE_MS = 180;
/** Ignore differences this small between our timers and the server's: tick rounding and jitter. */
const SYNC_TOLERANCE_MS = 130;
/**
 * The server has one queue slot. A spell sent ahead of time starts there one trip after it starts
 * here, give or take jitter; anything that has to queue behind it must not arrive before that, or
 * it would push the first one out.
 */
const QUEUE_SETTLE_MS = 60;
const REQUEST_TTL_MS = 4000;
/** Refused for a timer the server has not told us about yet: the next snapshot or two will. */
const UNTOLD_WAIT_MS = 250;
/** If the server never mentions a cost again we were wrong about it. */
const UNPAID_TTL_MS = 1500;
/**
 * Refusals after our own checks passed that the player could not have avoided: lost timing races,
 * targets that died and boons that ran out while the key press was on its way.
 */
const QUIET_REASONS: ReadonlySet<CastFailReason> = new Set(['gcd', 'cooldown', 'casting', 'badTarget', 'noTarget', 'changed']);

const isDash = (def: Ability) => def.effects.some((e) => e.t === 'dash');

export class CastPredictor {
  cast: PredictedCast | null = null;
  private castReq = -1;
  /**
   * Cast-time requests the server has not started yet, in order, and the one it started last. A
   * castStop names only the ability; after "cancel, press it again" the stop of the first cast
   * arrives while the second is already running here, and this is how we tell them apart.
   */
  private starts: { req: number; abil: string }[] = [];
  private lastStarted = -1;
  /** Spent here, not yet deducted by the server. */
  private unpaid: { abil: string; cost: number; at: number }[] = [];
  private castDef: Ability | null = null;
  private castTarget: number | null = null;
  private gcd: Sweep = { start: 0, end: 0 };
  private readonly cds = new Map<string, Sweep>();
  /** When the last completed cast ended. A spell queued behind it starts then, not at its long-gone GCD. */
  private freeAt = 0;
  /** When a spell that had been sent ahead of time last started here. */
  private queuedStartAt = -Infinity;
  private queue: Queued | null = null;
  private requests: Request[] = [];
  private readonly env: CastEnv;

  constructor(env: CastEnv) { this.env = env; }

  /** As long as this takes me with the haste I have. The server works it out the same way. */
  private quick(ms: number): number { return hasted(ms, this.env.self()?.stats.haste ?? 0); }

  get gcdStart(): number { return this.gcd.start; }
  get gcdEnd(): number { return this.gcd.end; }
  get queued(): string | null { return this.queue?.def.id ?? null; }
  /** Resource spent locally that the server has not deducted yet, so the bar can drop at the key press. */
  get pendingCost(): number {
    let c = 0;
    for (const u of this.unpaid) c += u.cost;
    return c;
  }
  cooldownEnd(abil: string): number { return this.cds.get(abil)?.end ?? 0; }

  reset(): void {
    this.cast = null; this.castDef = null; this.castReq = -1;
    this.starts = []; this.lastStarted = -1; this.unpaid = [];
    this.freeAt = 0; this.queuedStartAt = -Infinity;
    this.gcd = { start: 0, end: 0 };
    this.cds.clear();
    this.queue = null;
    this.requests = [];
  }

  /**
   * Put down somewhere else (waystone, respawn, pulled to a safe spot). The spell in hand is lost;
   * cooldowns travel along, and so do key presses the server has yet to answer.
   */
  displaced(): void {
    this.endCast(false);
    this.queue = null;
    this.starts = [];
    this.freeAt = 0;
  }

  /** Key-down on an ability. Everything the player sees about it happens before this returns. */
  press(def: Ability, target: number | null): void {
    // Keys arrive between frames. After a slow one, the bar may be full or a queued spell due without
    // anyone having acted on it yet; that comes first, or this press would replace it here but not there.
    const waiting = this.queue?.def.id;
    this.update();
    if (waiting === def.id && !this.queue) return;

    const fail = this.check(def, target);
    if (fail) { this.fail(def, fail); return; }

    const now = this.env.now();
    const { at, reason } = this.readyAt(def, now);
    if (now < at) {
      if (at - now > SPELL_QUEUE_MS) { this.fail(def, reason); return; }
      // Mashing: it is already lined up. Sending it again could only race with its own start.
      if (this.queue?.def.id === def.id && this.queue.target === target) return;
      // Dashes stay here until ready: only then do we know which movement step they start on.
      const sendAt = isDash(def) ? Infinity : this.queuedStartAt + QUEUE_SETTLE_MS;
      this.queue = { def, target, req: now >= sendAt ? this.request(def, target) : null, until: at + STILL_GRACE_MS, sendAt };
      return;
    }
    if (def.castMs > 0 && this.env.movingFor() > 0) {
      this.queue = { def, target, req: null, until: now + STILL_GRACE_MS, sendAt: Infinity };
      return;
    }
    // Only a rival for the GCD replaces what is waiting: an off-GCD button leaves the queue alone,
    // and so does anything while an off-GCD ability waits out its own cooldown.
    if (def.gcd && this.queue?.def.gcd) this.queue = null;
    this.execute(def, target, this.request(def, target), now);
  }

  /** Player asked to stop. Returns true if there was something to stop. */
  stop(): boolean {
    const had = this.cast !== null || this.queue !== null;
    this.queue = null;
    this.endCast(false);
    return had;
  }

  /** Once per frame, after movement input is known. */
  update(): void {
    const now = this.env.now();
    const movingFor = this.env.movingFor();
    if (this.cast && this.castDef) {
      if (!this.env.alive() || this.stunned()) this.endCast(false);
      // Checked before completion: one slow frame can contain both the first step and the finish.
      else if (movingFor > 0 && now - movingFor < this.cast.end - SLIDE_CAST_MS) {
        this.endCast(false);
        // The server drops its queue with the cast. An instant can still go off on the run: ask again.
        if (this.queue) { this.queue.req = null; this.queue.sendAt = Infinity; }
      } else if (now >= this.cast.end) this.completeCast(now);
    }
    const q = this.queue;
    if (q) {
      const { at, reason } = this.readyAt(q.def, now);
      if (!this.env.alive()) this.queue = null;
      else if (now >= at) {
        this.startQueued(q, at, now);
      } else if (at - now > SPELL_QUEUE_MS) {
        this.queue = null;
        this.fail(q.def, reason);
      } else if (q.req === null && now >= q.sendAt) q.req = this.request(q.def, q.target);
    }
    if (this.unpaid.length && now - this.unpaid[0]!.at > UNPAID_TTL_MS) this.unpaid.shift();
    if (this.requests.length && now - this.requests[0]!.at > REQUEST_TTL_MS) this.requests.shift();
  }

  /** The bar is full: pay, start the cooldown, let the spell go. */
  private completeCast(now: number): void {
    const def = this.castDef, target = this.castTarget;
    if (!this.cast || !def) return;
    const end = this.cast.end;
    this.freeAt = end;
    this.endCast(true);
    if (def.cooldownMs > 0) this.startCooldown(def, end);
    this.spend(def, now);
    this.env.release(def, target);
  }

  /** What was waiting is due: check it once more and go. */
  private startQueued(q: Queued, at: number, now: number): void {
    if (q.def.castMs > 0 && this.env.movingFor() > 0) {
      // Already sent means the server is refusing it right now; held ones still get their grace.
      if (q.req !== null || now >= q.until) { this.queue = null; this.fail(q.def, 'moving'); }
      return;
    }
    this.queue = null;
    const fail = this.check(q.def, q.target);
    if (fail) { this.fail(q.def, fail); return; }
    if (q.req !== null) this.queuedStartAt = now;
    // Chain from the moment it became ready, not from this frame, or slow frames would cost DPS.
    this.execute(q.def, q.target, q.req ?? this.request(q.def, q.target), q.req !== null ? Math.max(at, now - SPELL_QUEUE_MS) : now);
  }

  /** `queued`: accepted into the server's queue, not started yet. */
  onCastResult(req: number, ok: boolean, reason: CastFailReason | undefined, queued = false): void {
    const i = this.requests.findIndex((r) => r.req === req);
    const r = this.requests[i];
    if (!r) return;
    if (ok) {
      // On a very good line the server gets there before our next frame does. Follow at once, or its
      // new timers would arrive first and make our own copy look too early.
      const q = this.queue;
      if (!queued && q?.req === req) {
        const now = this.env.now();
        this.completeCast(now);
        this.startQueued(q, Math.min(now, this.readyAt(q.def, now).at), now);
      }
      // "Queued" is a promise, not a start: the server's timers do not know this one yet. A second answer follows.
      if (!queued) {
        r.confirmed = true;
        this.adoptTimers(r.def, SYNC_TOLERANCE_MS);
        if (this.cast && this.castReq === req) this.cast.confirmed = true;
      }
      this.env.confirmMovement(req);
      return;
    }
    this.requests.splice(i, 1);
    this.starts = this.starts.filter((x) => x.req !== req);
    const why = reason ?? 'unknown';
    if (this.queue?.req === req) {
      this.queue = null;
      if (why === 'cooldown' || why === 'gcd') this.waitForServer(r.def, why);
      this.fail(r.def, why);
      return;
    }
    if (!r.executed) return;
    if (this.cast && this.castReq === req) this.endCast(false);
    if (r.gcd && this.gcd === r.gcd) this.gcd = r.prevGcd;
    if (r.cd && this.cds.get(r.def.id) === r.cd) this.cds.delete(r.def.id);
    if (why === 'cooldown' || why === 'gcd') this.waitForServer(r.def, why);
    this.env.cancelMovement(req);
    this.onFired(r.def.id);
    this.env.emit({ e: 'local:rollback', abil: r.def.id });
    // Lost races stay quiet. A reason the player can act on (range, line of sight...) is shown.
    if (!QUIET_REASONS.has(why)) this.fail(r.def, why);
  }

  /** Our timer had run out and the server's had not: believe the server, or every press would only be refused again. */
  private waitForServer(def: Ability, reason: 'cooldown' | 'gcd'): void {
    this.adoptTimers(def, 0);
    const now = this.env.now();
    // The numbers are on their way (they come with the snapshot, not with the refusal).
    const until = now + UNTOLD_WAIT_MS;
    if (reason === 'gcd') { if (this.gcd.end <= now) this.gcd = { start: now, end: until }; return; }
    if (this.cooldownEnd(def.id) <= now) this.cds.set(def.id, { start: now, end: until });
  }

  /**
   * Snapshots that arrive while a request is unanswered are not allowed to touch its timers, and a
   * value is only sent once. So look again at what the server last said, once there is an answer.
   */
  private adoptTimers(def: Ability, tolerance: number): void {
    const self = this.env.self();
    if (!self) return;
    const now = this.env.now(), lead = this.env.lead();
    const gcdEnd = self.gcdEnd - lead;
    if (def.gcd && gcdEnd > Math.max(now, this.gcd.end) + tolerance) this.gcd = { start: gcdEnd - this.quick(GCD_MS), end: gcdEnd };
    const cdEnd = (self.cds[def.id] ?? 0) - lead;
    if (cdEnd > Math.max(now, this.cooldownEnd(def.id)) + tolerance) this.cds.set(def.id, { start: this.cds.get(def.id)?.start ?? cdEnd - def.cooldownMs, end: cdEnd });
  }

  onCastStart(abil: string): void {
    const i = this.starts.findIndex((x) => x.abil === abil);
    if (i < 0) return;
    this.lastStarted = this.starts[i]!.req;
    this.starts.splice(0, i + 1);
  }

  /** My ability went off on the server; the resource in the same snapshot already includes it. */
  onFired(abil: string): void {
    const i = this.unpaid.findIndex((u) => u.abil === abil);
    if (i >= 0) this.unpaid.splice(i, 1);
  }

  /** The server ended my cast: interrupted, stunned, out of sight... */
  onCastStop(abil: string, _reason: CastStopReason): void {
    if (this.cast && this.castReq === this.lastStarted) { this.endCast(false); return; }
    if (this.queue?.req === this.lastStarted) { this.queue = null; return; }
    // Our bar had already finished and the spell is in the air: call it back. A cast we cancelled
    // ourselves is no longer listed, and its stop is old news.
    const r = this.requests.find((x) => x.req === this.lastStarted && x.executed);
    if (!r) return;
    this.requests.splice(this.requests.indexOf(r), 1);
    this.cds.delete(abil);
    this.onFired(abil);
    this.env.emit({ e: 'local:rollback', abil });
  }

  /** Merge authoritative timers. Only the fields present in the delta are looked at. */
  onSelf(delta: Partial<SelfState>): void {
    const lead = this.env.lead();
    const now = this.env.now();
    if (delta.gcdEnd !== undefined && !this.requests.some((r) => r.def.gcd && r.executed && !r.confirmed)) {
      const end = delta.gcdEnd - lead;
      if (Math.abs(end - this.gcd.end) > SYNC_TOLERANCE_MS && (end > now || this.gcd.end > now)) this.gcd = { start: end - this.quick(GCD_MS), end };
    }
    if (delta.cds) {
      for (const [abil, serverEnd] of Object.entries(delta.cds)) {
        const end = serverEnd - lead;
        const mine = this.cds.get(abil);
        if (mine && Math.abs(mine.end - end) <= SYNC_TOLERANCE_MS) continue;
        if (this.unanswered(abil)) continue;
        this.cds.set(abil, { start: mine?.start ?? now, end });
      }
      // A cooldown we believe in but the server does not list was reset (death, dev command).
      for (const [abil, cd] of this.cds) {
        if (abil in delta.cds || cd.end <= now) continue;
        // Or the list is about an earlier key press and mine is still on its way. How long that takes is
        // anybody's guess on a bad line, so wait for the answer, not for the clock.
        if (this.unanswered(abil) || now - cd.start < lead * 2 + SYNC_TOLERANCE_MS) continue;
        this.cds.delete(abil);
      }
    }
  }

  /** Pressed and shown here, and the server has not said anything about it yet. */
  private unanswered(abil: string): boolean {
    return this.requests.some((r) => r.def.id === abil && r.executed && !r.confirmed);
  }

  private check(def: Ability, target: number | null): CastFailReason | null {
    if (!this.env.alive()) return 'dead';
    if (this.stunned()) return 'stunned';
    if (AT_HOME && !def.talent && this.env.level() < def.levelReq) return 'level';
    if (!this.env.self()?.known[def.id]) return 'untrained';
    if (def.needsPet && this.env.hasPet?.() === false) return 'noPet';
    const t = this.env.checkTarget(def, target);
    if (t) return t;
    const self = this.env.self();
    if (self && def.cost > 0 && self.res - this.committed() < def.cost) return 'resource';
    return null;
  }

  private stunned(): boolean {
    for (const a of this.env.auras()) if (AURAS[a.id]?.stun) return true;
    return false;
  }

  /** What I have already spent, plus what the running cast will cost when it completes. */
  private committed(): number {
    return this.pendingCost + (this.castDef?.cost ?? 0);
  }

  private readyAt(def: Ability, now: number): { at: number; reason: CastFailReason } {
    let at = Math.max(this.freeAt, this.env.busyUntil?.() ?? 0);
    let reason: CastFailReason = 'casting';
    if (def.gcd && this.gcd.end > at) { at = this.gcd.end; reason = 'gcd'; }
    const cd = this.cds.get(def.id);
    if (cd && cd.end > at) { at = cd.end; reason = 'cooldown'; }
    if (this.cast && this.cast.end > at && this.cast.end > now) {
      at = this.cast.end; reason = 'casting';
      // The cast in hand will start this very cooldown.
      if (this.castDef?.id === def.id && def.cooldownMs > 0) { at += def.cooldownMs; reason = 'cooldown'; }
    }
    return { at, reason };
  }

  private request(def: Ability, target: number | null): number {
    const req = this.env.send(def.id, target, def.agreed);
    if (def.castMs > 0) this.starts.push({ req, abil: def.id });
    this.requests.push({ req, def, at: this.env.now(), executed: false, confirmed: false, gcd: null, cd: null, prevGcd: this.gcd });
    return req;
  }

  private execute(def: Ability, target: number | null, req: number, start: number): void {
    const r = this.requests.find((x) => x.req === req);
    const prevGcd = this.gcd;
    if (def.gcd) this.gcd = { start, end: start + this.quick(GCD_MS) };
    if (r) {
      r.executed = true;
      if (def.gcd) { r.prevGcd = prevGcd; r.gcd = this.gcd; }
    }
    if (def.castMs > 0) {
      this.cast = { abil: def.id, start, end: start + this.quick(def.castMs), confirmed: r?.confirmed ?? false };
      this.castDef = def;
      this.castTarget = target;
      this.castReq = req;
    } else {
      if (def.cooldownMs > 0) { const cd = this.startCooldown(def, start); if (r) r.cd = cd; }
      this.spend(def, this.env.now());
      this.env.startMovement(def, req, target);
    }
    this.env.emit({ e: 'local:cast', abil: def.id, target, instant: def.castMs === 0 });
    if (def.castMs === 0) this.env.release(def, target);
  }

  private spend(def: Ability, now: number): void {
    if (def.cost > 0) this.unpaid.push({ abil: def.id, cost: def.cost, at: now });
  }

  private startCooldown(def: Ability, start: number): Sweep {
    const cd = { start, end: start + def.cooldownMs };
    this.cds.set(def.id, cd);
    return cd;
  }

  private endCast(completed: boolean): void {
    if (!this.cast) return;
    const abil = this.cast.abil;
    if (!completed) this.requests = this.requests.filter((r) => r.req !== this.castReq);
    this.cast = null; this.castDef = null; this.castReq = -1;
    // A cancelled cast gives the GCD back, so a mistake costs time but never a second mistake.
    if (!completed) this.gcd = { start: 0, end: 0 };
    this.env.emit({ e: 'local:castEnd', abil, completed });
  }

  private fail(def: Ability, reason: CastFailReason): void {
    this.env.emit({ e: 'local:castFail', abil: def.id, reason });
  }
}
