import {
  INPUT_DT, SANDBOX, collisionForZone, createMoveState, createPace, paceAt, planPace, settlePace, startDash, stepMovement,
  type CollisionWorld, type MoveState, type SelfMove, type WireCommand,
} from '@frontier/shared';
import type { DashParams, Prediction } from '../src/net/Prediction.ts';

export const world: CollisionWorld = collisionForZone(SANDBOX);

/** The authoritative half of a movement test: same shared step, own state, 20 Hz snapshots. */
export class FakeServer {
  readonly state: MoveState;
  ack = 0;
  readonly pace = createPace();
  /** Per-coordinate rounding on the wire. */
  round = (v: number) => v;
  private skip = 0;
  private queue: WireCommand[] = [];
  private dashes: (DashParams & { seq: number })[] = [];

  constructor(x: number, z: number, yaw = 0) { this.state = createMoveState(x, z, yaw, world); }

  input(c: WireCommand[]): void { this.queue.push(...c); }
  dash(seq: number, p: DashParams): void { this.dashes.push({ ...p, seq }); }
  /** Change speed. `notice` commands of warning, or 0 for at once. */
  slowTo(speed: number, notice: number): void {
    if (notice > 0) planPace(this.pace, speed, this.ack, notice); else { this.pace.spd = speed; this.pace.next = null; }
  }
  /** Skip the next `n` commands the way the real server trims a backlog: acked, not simulated. */
  drop(n: number): void { this.skip += n; }

  tick(commands = 3): void {
    for (const [seq, mx, mz, yaw, flags] of this.queue.splice(0, commands)) {
      if (this.skip > 0) { this.skip--; this.ack = seq; continue; }
      stepMovement(this.state, { seq, mx, mz, yaw, jump: (flags & 1) !== 0 }, paceAt(this.pace, seq), world);
      this.ack = seq;
      settlePace(this.pace, seq);
      for (const d of this.dashes) if (d.seq === seq) startDash(this.state, d.dx, d.dz, d.distance, d.seconds, d.hop);
    }
  }

  move(): SelfMove {
    const s = this.state, r = this.round;
    return { ack: this.ack, x: r(s.x), y: r(s.y), z: r(s.z), vx: r(s.vx), vy: r(s.vy), vz: r(s.vz), g: s.grounded, dT: s.dashT, dx: s.dashVx, dz: s.dashVz, spd: this.pace.spd, ...(this.pace.next ? { nx: this.pace.next } : {}) };
  }
}

/** Ordered one-way pipe with a fixed delay, counted in 60 Hz frames. */
export function pipe<T>(delayFrames: number, deliver: (v: T) => void) {
  const q: { at: number; v: T }[] = [];
  let now = 0;
  return {
    send(v: T) { q.push({ at: now + delayFrames, v }); },
    frame() { now++; while (q.length && q[0]!.at <= now) deliver(q.shift()!.v); },
  };
}

export interface Loop { frame(): void; readonly frames: number }

/** Client and server joined by two delayed pipes, advanced frame by frame at 60 Hz. */
export function netLoop(client: Prediction, server: FakeServer, delayFrames: number, drive: (frame: number) => { x: number; z: number; yaw: number; jump?: boolean }): Loop {
  const up = pipe<WireCommand[]>(delayFrames, (c) => server.input(c));
  const down = pipe<SelfMove>(delayFrames, (m) => client.reconcile(m));
  let n = 0;
  return {
    get frames() { return n; },
    frame() {
      const i = drive(n);
      client.step(i.x, i.z, i.yaw, i.jump ?? false);
      if (client.unsent >= 2) up.send(client.takeBatch());
      up.frame();
      if (n % 3 === 2) { server.tick(); down.send(server.move()); }
      down.frame();
      n++;
    },
  };
}

export const FRAME_S = INPUT_DT;
