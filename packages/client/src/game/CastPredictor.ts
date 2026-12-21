import {
  AURAS, GCD_MS, SLIDE_CAST_MS, SPELL_QUEUE_MS,
  type CastFailReason, type CastStopReason, type PlayerAbilityDef, type SelfState, type WireAura,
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
  /** Movement input held, airborne or dashing. */
  moving(): boolean;
  /** Target-dependent rules: existence, faction, range, line of sight. */
  checkTarget(def: PlayerAbilityDef, target: number | null): CastFailReason | null;
  /** Put the cast on the wire. Returns the request id. */
  send(abil: string, target: number | null): number;
  emit(ev: ClientEvent): void;
  /** Start predicted movement effects (Disengage). */
  startMovement(def: PlayerAbilityDef, req: number): void;
  cancelMovement(req: number): void;
  confirmMovement(req: number): void;
}

interface Sweep { start: number; end: number }
interface Queued { def: PlayerAbilityDef; target: number | null; /** null = still held locally. */ req: number | null; /** Held casts give up at this time. */ until: number }
interface Request { req: number; def: PlayerAbilityDef; at: number; executed: boolean; confirmed: boolean; gcd: Sweep | null; cd: Sweep | null; prevGcd: Sweep }

/** Letting go of W and pressing a cast key together should cast, whichever finger was faster. */
const STILL_GRACE_MS = 180;
/** Ignore differences this small between our timers and the server's: tick rounding and jitter. */
const SYNC_TOLERANCE_MS = 130;
const REQUEST_TTL_MS = 4000;
const QUIET_REASONS: ReadonlySet<CastFailReason> = new Set(['gcd', 'cooldown', 'casting']);

const isDash = (def: PlayerAbilityDef) => def.effects.some((e) => e.t === 'dash');

export class CastPredictor {
  cast: PredictedCast | null = null;
  private castReq = -1;
  private castDef: PlayerAbilityDef | null = null;
  private gcd: Sweep = { start: 0, end: 0 };
  private readonly cds = new Map<string, Sweep>();
  private queue: Queued | null = null;
  private requests: Request[] = [];
  private readonly env: CastEnv;

  constructor(env: CastEnv) { this.env = env; }

  get gcdStart(): number { return this.gcd.start; }
  get gcdEnd(): number { return this.gcd.end; }
  get queued(): string | null { return this.queue?.def.id ?? null; }
  cooldownEnd(abil: string): number { return this.cds.get(abil)?.end ?? 0; }

  reset(): void {
    this.cast = null; this.castDef = null; this.castReq = -1;
    this.gcd = { start: 0, end: 0 };
    this.cds.clear();
    this.queue = null;
    this.requests = [];
  }

  /** Key-down on an ability. Everything the player sees about it happens before this returns. */
  press(def: PlayerAbilityDef, target: number | null): void {
    const fail = this.check(def, target);
    if (fail) { this.fail(def, fail); return; }

    const now = this.env.now();
    const { at, reason } = this.readyAt(def, now);
    if (now < at) {
      if (at - now > SPELL_QUEUE_MS) { this.fail(def, reason); return; }
      // Dashes stay here until ready: only then do we know which movement step they start on.
      const req = isDash(def) ? null : this.request(def, target);
      this.queue = { def, target, req, until: at + STILL_GRACE_MS };
      return;
    }
    if (def.castMs > 0 && this.env.moving()) {
      this.queue = { def, target, req: null, until: now + STILL_GRACE_MS };
      return;
    }
    // Weaving an off-GCD button must not throw away what is lined up behind the GCD.
    if (def.gcd) this.queue = null;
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
    if (this.cast && this.castDef) {
      if (now >= this.cast.end) {
        const def = this.castDef, end = this.cast.end;
        this.endCast(true);
        if (def.cooldownMs > 0) this.startCooldown(def, end);
      } else if (!this.env.alive() || this.stunned()) {
        this.endCast(false);
      } else if (this.env.moving() && now < this.cast.end - SLIDE_CAST_MS) {
        this.endCast(false);
      }
    }
    const q = this.queue;
    if (q) {
      const { at, reason } = this.readyAt(q.def, now);
      if (!this.env.alive()) this.queue = null;
      else if (now >= at) {
        if (q.def.castMs > 0 && this.env.moving()) {
          // Already sent means the server is refusing it right now; held ones still get their grace.
          if (q.req !== null || now >= q.until) { this.queue = null; this.fail(q.def, 'moving'); }
        } else {
          this.queue = null;
          const fail = this.check(q.def, q.target);
          if (fail) this.fail(q.def, fail);
          // Chain from the moment it became ready, not from this frame, or slow frames would cost DPS.
          else this.execute(q.def, q.target, q.req ?? this.request(q.def, q.target), q.req !== null ? Math.max(at, now - SPELL_QUEUE_MS) : now);
        }
      } else if (at - now > SPELL_QUEUE_MS) {
        this.queue = null;
        this.fail(q.def, reason);
      }
    }
    if (this.requests.length && now - this.requests[0]!.at > REQUEST_TTL_MS) this.requests.shift();
  }

  onCastResult(req: number, ok: boolean, reason: CastFailReason | undefined): void {
    const i = this.requests.findIndex((r) => r.req === req);
    const r = this.requests[i];
    if (!r) return;
    if (ok) {
      r.confirmed = true;
      if (this.cast && this.castReq === req) this.cast.confirmed = true;
      this.env.confirmMovement(req);
      return;
    }
    this.requests.splice(i, 1);
    const why = reason ?? 'unknown';
    if (this.queue?.req === req) {
      this.queue = null;
      this.fail(r.def, why);
      return;
    }
    if (!r.executed) return;
    if (this.cast && this.castReq === req) this.endCast(false);
    if (r.gcd && this.gcd === r.gcd) this.gcd = r.prevGcd;
    if (r.cd && this.cds.get(r.def.id) === r.cd) this.cds.delete(r.def.id);
    this.env.cancelMovement(req);
    this.env.emit({ e: 'local:rollback', abil: r.def.id });
    // Lost races stay quiet. A reason the player can act on (range, line of sight...) is shown.
    if (!QUIET_REASONS.has(why)) this.fail(r.def, why);
  }

  /** The server ended my cast: interrupted, stunned, out of sight... */
  onCastStop(abil: string, _reason: CastStopReason): void {
    if (this.cast?.abil === abil) this.endCast(false);
  }

  /** Merge authoritative timers. Only the fields present in the delta are looked at. */
  onSelf(delta: Partial<SelfState>): void {
    const lead = this.env.lead();
    const now = this.env.now();
    if (delta.gcdEnd !== undefined && !this.requests.some((r) => r.def.gcd && r.executed && !r.confirmed)) {
      const end = delta.gcdEnd - lead;
      if (Math.abs(end - this.gcd.end) > SYNC_TOLERANCE_MS && (end > now || this.gcd.end > now)) this.gcd = { start: end - GCD_MS, end };
    }
    if (delta.cds) {
      for (const [abil, serverEnd] of Object.entries(delta.cds)) {
        const end = serverEnd - lead;
        const mine = this.cds.get(abil);
        if (mine && Math.abs(mine.end - end) <= SYNC_TOLERANCE_MS) continue;
        if (this.requests.some((r) => r.def.id === abil && r.executed && !r.confirmed)) continue;
        this.cds.set(abil, { start: mine?.start ?? now, end });
      }
      // A cooldown we believe in but the server does not list was reset (death, dev command).
      for (const [abil, cd] of this.cds) {
        if (abil in delta.cds || cd.end <= now) continue;
        if (now - cd.start < lead * 2 + SYNC_TOLERANCE_MS) continue;
        this.cds.delete(abil);
      }
    }
  }

  private check(def: PlayerAbilityDef, target: number | null): CastFailReason | null {
    if (!this.env.alive()) return 'dead';
    if (this.stunned()) return 'stunned';
    if (this.env.level() < def.levelReq) return 'level';
    const t = this.env.checkTarget(def, target);
    if (t) return t;
    const self = this.env.self();
    if (self && def.cost > 0 && self.res - this.unconfirmedCost() < def.cost) return 'resource';
    return null;
  }

  private stunned(): boolean {
    for (const a of this.env.auras()) if (AURAS[a.id]?.stun) return true;
    return false;
  }

  /** Costs of casts the server has not answered yet, so mashing cannot overspend locally. */
  private unconfirmedCost(): number {
    let c = 0;
    for (const r of this.requests) if (r.executed && !r.confirmed && r.def.castMs === 0) c += r.def.cost;
    return c;
  }

  private readyAt(def: PlayerAbilityDef, now: number): { at: number; reason: CastFailReason } {
    let at = 0;
    let reason: CastFailReason = 'gcd';
    if (def.gcd && this.gcd.end > at) { at = this.gcd.end; reason = 'gcd'; }
    const cd = this.cds.get(def.id);
    if (cd && cd.end > at) { at = cd.end; reason = 'cooldown'; }
    if (this.cast && this.cast.end > at && this.cast.end > now) { at = this.cast.end; reason = 'casting'; }
    return { at, reason };
  }

  private request(def: PlayerAbilityDef, target: number | null): number {
    const req = this.env.send(def.id, target);
    this.requests.push({ req, def, at: this.env.now(), executed: false, confirmed: false, gcd: null, cd: null, prevGcd: this.gcd });
    return req;
  }

  private execute(def: PlayerAbilityDef, target: number | null, req: number, start: number): void {
    const r = this.requests.find((x) => x.req === req);
    const prevGcd = this.gcd;
    if (def.gcd) this.gcd = { start, end: start + GCD_MS };
    if (r) {
      r.executed = true;
      if (def.gcd) { r.prevGcd = prevGcd; r.gcd = this.gcd; }
    }
    if (def.castMs > 0) {
      this.cast = { abil: def.id, start, end: start + def.castMs, confirmed: r?.confirmed ?? false };
      this.castDef = def;
      this.castReq = req;
    } else {
      if (def.cooldownMs > 0) { const cd = this.startCooldown(def, start); if (r) r.cd = cd; }
      this.env.startMovement(def, req);
    }
    this.env.emit({ e: 'local:cast', abil: def.id, target, instant: def.castMs === 0 });
  }

  private startCooldown(def: PlayerAbilityDef, start: number): Sweep {
    const cd = { start, end: start + def.cooldownMs };
    this.cds.set(def.id, cd);
    return cd;
  }

  private endCast(completed: boolean): void {
    if (!this.cast) return;
    const abil = this.cast.abil;
    this.cast = null; this.castDef = null; this.castReq = -1;
    // A cancelled cast gives the GCD back, so a mistake costs time but never a second mistake.
    if (!completed) this.gcd = { start: 0, end: 0 };
    this.env.emit({ e: 'local:castEnd', abil, completed });
  }

  private fail(def: PlayerAbilityDef, reason: CastFailReason): void {
    this.env.emit({ e: 'local:castFail', abil: def.id, reason });
  }
}
