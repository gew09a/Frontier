import { INTERP_DELAY_MS, TICK_MS } from '@frontier/shared';

const SAMPLES = 32;
/** Guess ahead at most this long when snapshots stop arriving; further than that we would invent motion. */
const MAX_EXTRAPOLATION_MS = 120;
/** Anything that covers this much ground in one tick was moved, it did not walk. Those who fly get six metres far in one. */
const TELEPORT_M = 5, TELEPORT_AIR_M = 45;
/** Of whoever is far away one hears less often, and on a horse he has got further by then: this many metres more per ms between two words. */
const TELEPORT_PER_MS = 0.03;
const leapOf = (spanMs: number, high: boolean): number => (high ? TELEPORT_AIR_M : TELEPORT_M) + Math.max(0, spanMs - TICK_MS) * TELEPORT_PER_MS;
const REJOIN_HALF_LIFE_MS = 70;

export interface InterpolatedPose {
  x: number; z: number;
  /** Above the ground. */
  h: number;
  /** Above the sea, for whoever flies or swims; NaN for everybody the ground carries. */
  alt: number;
  yaw: number; vx: number; vz: number; vh: number;
}

export const lerpAngle = (a: number, b: number, t: number): number => {
  const d = b - a;
  return a + Math.atan2(Math.sin(d), Math.cos(d)) * t;
};

/** Snapshot history of one remote entity, replayed a little in the past. */
export class EntityTrack {
  private readonly t = new Float64Array(SAMPLES);
  private readonly x = new Float64Array(SAMPLES);
  private readonly z = new Float64Array(SAMPLES);
  private readonly h = new Float64Array(SAMPLES);
  private readonly alt = new Float64Array(SAMPLES);
  private readonly yaw = new Float64Array(SAMPLES);
  private n = 0;
  private extrapolating = false;
  private drawnX = 0; private drawnZ = 0;
  private offX = 0; private offZ = 0;
  private lastSampleAt = -1;

  /**
   * Record the entity at server time `t`. The server only sends changes, so when an entity starts
   * moving after standing still we first pin the old position to `prevT` — otherwise it would
   * appear to drift across the whole pause.
   */
  push(t: number, prevT: number, x: number, z: number, h: number, yaw: number, alt = NaN): void {
    if (this.n > 0) {
      const i = (this.n - 1) % SAMPLES;
      const lastT = this.t[i]!;
      if (t <= lastT) return;
      if (prevT > lastT && prevT < t) this.write(prevT, this.x[i]!, this.z[i]!, this.h[i]!, this.yaw[i]!, this.alt[i]!);
    }
    this.write(t, x, z, h, yaw, alt);
  }

  get depth(): number { return Math.min(this.n, SAMPLES); }
  /** Newest recorded server time. */
  get newest(): number { return this.n ? this.t[(this.n - 1) % SAMPLES]! : 0; }

  /** Snapshots still ahead of the playhead: 0 means we are about to run dry. */
  bufferedAhead(renderT: number): number {
    let c = 0;
    for (let k = this.n - 1; k >= Math.max(0, this.n - SAMPLES) && this.t[k % SAMPLES]! > renderT; k--) c++;
    return c;
  }

  /**
   * Pose at server time `renderT`. `latestSnap` is the newest snapshot time for the whole world:
   * an entity missing from it is known to be standing still, so only a real gap extrapolates.
   */
  sample(renderT: number, latestSnap: number, out: InterpolatedPose): void {
    if (this.n === 0) return;
    const lo = Math.max(0, this.n - SAMPLES);
    let k = this.n - 1;
    while (k > lo && this.t[k % SAMPLES]! > renderT) k--;
    const a = k % SAMPLES;
    const ta = this.t[a]!;
    let extrapolated = false;

    if (k === this.n - 1) {
      out.x = this.x[a]!; out.z = this.z[a]!; out.h = this.h[a]!; out.alt = this.alt[a]!; out.yaw = this.yaw[a]!;
      out.vx = out.vz = out.vh = 0;
      if (ta >= latestSnap && renderT > ta && k > lo) {
        const p = (k - 1) % SAMPLES;
        const span = ta - this.t[p]!;
        const dx = out.x - this.x[p]!, dz = out.z - this.z[p]!;
        if (span > 0 && Math.hypot(dx, dz) < leapOf(span, out.alt === out.alt)) {
          const ahead = Math.min(renderT - ta, MAX_EXTRAPOLATION_MS);
          out.vx = (dx / span) * 1000; out.vz = (dz / span) * 1000;
          out.x += (dx / span) * ahead; out.z += (dz / span) * ahead;
          const da = out.alt - this.alt[p]!;
          if (da === da) { out.vh = (da / span) * 1000; out.alt += (da / span) * ahead; }
          extrapolated = true;
        }
      }
    } else {
      const b = (k + 1) % SAMPLES;
      const span = this.t[b]! - ta;
      const u = Math.max(0, Math.min(1, (renderT - ta) / span));
      const dx = this.x[b]! - this.x[a]!, dz = this.z[b]! - this.z[a]!, dh = this.h[b]! - this.h[a]!;
      const da = this.alt[b]! - this.alt[a]!, high = da === da;
      if (Math.hypot(dx, dz) >= leapOf(span, high)) {
        // Hold, then appear: sliding across the map would be worse than a cut.
        out.x = this.x[a]!; out.z = this.z[a]!; out.h = this.h[a]!; out.alt = this.alt[a]!; out.yaw = this.yaw[a]!;
        out.vx = out.vz = out.vh = 0;
      } else {
        out.x = this.x[a]! + dx * u;
        out.z = this.z[a]! + dz * u;
        out.h = this.h[a]! + dh * u;
        // One end in the air and one on the ground: whichever is nearer.
        out.alt = high ? this.alt[a]! + da * u : u < 0.5 ? this.alt[a]! : this.alt[b]!;
        out.yaw = lerpAngle(this.yaw[a]!, this.yaw[b]!, u);
        out.vx = (dx / span) * 1000; out.vz = (dz / span) * 1000; out.vh = ((high ? da : dh) / span) * 1000;
      }
    }

    // Coming back from a guess: blend from where we drew it instead of popping backwards.
    const dtMs = this.lastSampleAt < 0 ? 0 : Math.max(0, renderT - this.lastSampleAt);
    this.lastSampleAt = renderT;
    if (this.extrapolating && !extrapolated) {
      const ox = this.drawnX - out.x, oz = this.drawnZ - out.z;
      if (Math.hypot(ox, oz) < (out.alt === out.alt ? TELEPORT_AIR_M : TELEPORT_M)) { this.offX = ox; this.offZ = oz; }
    } else if (this.offX !== 0 || this.offZ !== 0) {
      const d = 0.5 ** (dtMs / REJOIN_HALF_LIFE_MS);
      this.offX *= d; this.offZ *= d;
      if (Math.abs(this.offX) + Math.abs(this.offZ) < 1e-3) this.offX = this.offZ = 0;
    }
    this.extrapolating = extrapolated;
    if (!extrapolated) { out.x += this.offX; out.z += this.offZ; }
    this.drawnX = out.x; this.drawnZ = out.z;
  }

  private write(t: number, x: number, z: number, h: number, yaw: number, alt: number): void {
    const i = this.n++ % SAMPLES;
    this.t[i] = t; this.x[i] = x; this.z[i] = z; this.h[i] = h; this.yaw[i] = yaw; this.alt[i] = alt;
  }
}

const LATENESS_WINDOW = 60;
/** Time warp while the delay changes. Falling behind is fixed quickly, catching up is never noticeable. */
const GROW_RATE = 0.25;
const SHRINK_RATE = 0.06;
const MAX_DELAY_MS = 450;
const SAFETY_MS = 8;

/** Decides how far in the past the world is drawn: just enough to always have two snapshots to blend. */
export class InterpolationClock {
  private readonly late = new Float64Array(LATENESS_WINDOW);
  private readonly sorted = new Float64Array(LATENESS_WINDOW);
  private n = 0;
  private target = INTERP_DELAY_MS;
  private value = INTERP_DELAY_MS;
  private latest = 0;
  private latestTickValue = 0;
  private previous = 0;
  private rate = 0;
  private late80 = 0;
  private firstTick = -1; private firstAt = 0;

  /** `arrivedAt` is the estimated server time when the snapshot reached us. */
  onSnapshot(time: number, tick: number, arrivedAt: number): void {
    this.previous = this.latest || time - TICK_MS;
    this.latest = time;
    this.latestTickValue = tick;
    this.late[this.n++ % LATENESS_WINDOW] = arrivedAt - time;
    const n = Math.min(this.n, LATENESS_WINDOW);
    const s = this.sorted.subarray(0, n);
    for (let i = 0; i < n; i++) s[i] = this.late[i]!;
    s.sort();
    // Ignore the worst 5%: one hiccup should not make everything lag for three seconds.
    const p95 = s[Math.min(n - 1, Math.floor(n * 0.95))]!;
    this.late80 = s[Math.min(n - 1, Math.floor(n * 0.8))]!;
    this.target = Math.max(INTERP_DELAY_MS, Math.min(MAX_DELAY_MS, p95 + TICK_MS + SAFETY_MS));

    if (this.firstTick < 0 || tick < this.firstTick) { this.firstTick = tick; this.firstAt = time; }
    if (time - this.firstAt >= 1000) {
      this.rate = ((tick - this.firstTick) * 1000) / (time - this.firstAt);
      this.firstTick = tick; this.firstAt = time;
    }
  }

  update(dtMs: number): void {
    const d = this.target - this.value;
    this.value += d > 0 ? Math.min(d, dtMs * GROW_RATE) : Math.max(d, -dtMs * SHRINK_RATE);
  }

  /** Milliseconds from a tick to its snapshot being here, for four snapshots out of five. */
  get lateness(): number { return this.late80; }
  get delay(): number { return this.value; }
  /** Newest and second-newest snapshot times. */
  get latestSnap(): number { return this.latest; }
  get previousSnap(): number { return this.previous; }
  get latestTick(): number { return this.latestTickValue; }
  /** Ticks per second as claimed by snapshot time stamps. */
  get tickRate(): number { return this.rate; }

  reset(): void {
    this.n = 0; this.target = this.value = INTERP_DELAY_MS;
    this.latest = 0; this.previous = 0; this.firstTick = -1; this.rate = 0;
  }
}
