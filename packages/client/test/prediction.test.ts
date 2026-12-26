import { describe, expect, it } from 'vitest';
import { PLAYER_SPEED, paceNotice } from '@frontier/shared';
import { Prediction, type PredictedPose } from '../src/net/Prediction.ts';
import { FRAME_S, FakeServer, netLoop, world } from './helpers.ts';

const pose = (): PredictedPose => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, sheet: 0 });
const circle = (n: number) => ({ x: Math.sin(n * 0.02), z: -Math.cos(n * 0.02), yaw: n * 0.02 });

describe('Prediction', () => {
  it('moves on the very first command, without any server', () => {
    const p = new Prediction(world, 0, 13, 0);
    p.step(0, -1, Math.PI, false);
    expect(p.state.z).toBeLessThan(13);
  });

  it('has zero error at 120 ms RTT when the server agrees', () => {
    const client = new Prediction(world, 0, 10, 0);
    const server = new FakeServer(0, 10);
    const loop = netLoop(client, server, 4, (n) => ({ ...circle(n), jump: n % 90 === 0 }));
    for (let i = 0; i < 900; i++) loop.frame();
    expect(client.acked).toBeGreaterThan(850);
    expect(client.pending).toBeGreaterThan(6);
    expect(client.errorStats().max).toBeLessThan(1e-9);
    expect(client.correctionCount).toBe(0);
  });

  it('stays below a tenth of a millimetre with the server rounding to 1e-5', () => {
    const client = new Prediction(world, 0, 10, 0);
    const server = new FakeServer(0, 10);
    server.round = (v) => Math.round(v * 1e5) / 1e5;
    const loop = netLoop(client, server, 4, circle);
    for (let i = 0; i < 900; i++) loop.frame();
    expect(client.errorStats().max).toBeLessThan(1e-4);
    expect(client.correctionCount).toBe(0);
  });

  it('converges with the server after dropped commands, without snapping the picture', () => {
    const client = new Prediction(world, 0, 10, 0);
    const server = new FakeServer(0, 10);
    const out = pose();
    const loop = netLoop(client, server, 4, (n) => (n < 200 ? { x: 0, z: -1, yaw: Math.PI } : { x: 0, z: 0, yaw: Math.PI }));
    let before = client.sample(1, FRAME_S, out).z;
    let worst = 0;
    for (let i = 0; i < 400; i++) {
      if (i === 60) server.drop(6);
      loop.frame();
      const z = client.sample(1, FRAME_S, out).z;
      worst = Math.max(worst, Math.abs(z - before));
      before = z;
    }
    expect(client.correctionCount).toBeGreaterThan(0);
    expect(client.correctionCount).toBeLessThanOrEqual(3);
    expect(client.errorStats().max).toBeLessThan(0.75);
    // One frame of running is 0.11 m; the correction must hide inside normal motion.
    expect(worst).toBeLessThan(0.17);
    expect(client.visualError).toBeLessThan(1e-3);
    expect(client.state.z).toBeCloseTo(server.state.z, 6);
  });

  it('slows down on the very command the server announced: no correction, going in or out', () => {
    const run = (notice: number) => {
      const client = new Prediction(world, -10, 10, 0);
      const server = new FakeServer(-10, 10);
      const loop = netLoop(client, server, 4, () => ({ x: 1, z: 0, yaw: Math.PI / 2 }));
      for (let i = 0; i < 150; i++) {
        if (i === 50) server.slowTo(PLAYER_SPEED * 0.5, notice);
        if (i === 100) server.slowTo(PLAYER_SPEED, notice);
        loop.frame();
      }
      return client.errorStats().max;
    };
    expect(run(paceNotice(66))).toBeLessThan(1e-9);
    // What it is for: the same slow without notice.
    expect(run(0)).toBeGreaterThan(0.25);
  });

  it('halves the visual offset every 100 ms', () => {
    const p = new Prediction(world, 0, 10, 0);
    p.step(0, 0, 0, false);
    p.reconcile({ ack: 1, x: 1, y: world.height(1, 10), z: 10, vx: 0, vy: 0, vz: 0, g: true, dT: 0, dx: 0, dz: 0, spd: PLAYER_SPEED });
    const out = pose();
    expect(p.sample(1, 0, out).x).toBeCloseTo(0, 6);
    expect(p.sample(1, 0.1, out).x).toBeCloseTo(0.5, 6);
    expect(p.sample(1, 0.1, out).x).toBeCloseTo(0.75, 6);
  });

  it('jumps straight there beyond 3 m', () => {
    const p = new Prediction(world, 0, 10, 0);
    p.step(0, 0, 0, false);
    p.reconcile({ ack: 1, x: 5, y: world.height(5, 10), z: 10, vx: 0, vy: 0, vz: 0, g: true, dT: 0, dx: 0, dz: 0, spd: PLAYER_SPEED });
    expect(p.sample(1, 0, pose()).x).toBeCloseTo(5, 6);
  });

  it('adopts the server speed for replay and further steps', () => {
    const client = new Prediction(world, 0, 10, 0);
    const server = new FakeServer(0, 10);
    const loop = netLoop(client, server, 4, circle);
    for (let i = 0; i < 120; i++) loop.frame();
    server.slowTo(PLAYER_SPEED * 0.35, 0);
    for (let i = 0; i < 60; i++) loop.frame();
    expect(client.speed).toBeCloseTo(PLAYER_SPEED * 0.35);
    client.resetStats();
    for (let i = 0; i < 300; i++) loop.frame();
    expect(client.errorStats().max).toBeLessThan(1e-6);
  });

  it('ignores stale and impossible acks', () => {
    const p = new Prediction(world, 0, 10, 0);
    for (let i = 0; i < 6; i++) p.step(0, -1, 0, false);
    const m = { ack: 4, x: 0, y: 0, z: 9, vx: 0, vy: 0, vz: 0, g: true, dT: 0, dx: 0, dz: 0, spd: PLAYER_SPEED };
    p.reconcile(m);
    const z = p.state.z;
    p.reconcile({ ...m, ack: 3, z: 0 });
    p.reconcile({ ...m, ack: 99, z: 0 });
    expect(p.state.z).toBe(z);
  });

  it('interpolates between fixed steps so any refresh rate is smooth', () => {
    const p = new Prediction(world, 0, 13, 0);
    for (let i = 0; i < 30; i++) p.step(0, -1, 0, false);
    const out = pose();
    const a = p.sample(0, 0, out).z, b = p.sample(0.5, 0, out).z, c = p.sample(1, 0, out).z;
    expect(a - b).toBeCloseTo(b - c, 6);
    expect(a - c).toBeCloseTo(PLAYER_SPEED * FRAME_S, 3);
  });

  describe('dash', () => {
    const leap = { dx: 0, dz: -1, distance: 9, seconds: 0.42, hop: 4.6 };

    it('matches the server exactly when it starts on the same step', () => {
      const client = new Prediction(world, 0, 13, 0);
      const server = new FakeServer(0, 13);
      const loop = netLoop(client, server, 4, () => ({ x: 0, z: 0, yaw: 0 }));
      for (let i = 0; i < 31; i++) loop.frame();
      client.dash(1, leap);
      server.dash(client.seq, leap);
      for (let i = 0; i < 90; i++) loop.frame();
      expect(client.errorStats().max).toBeLessThan(1e-9);
      expect(13 - client.state.z).toBeGreaterThan(8.5);
      expect(client.state.grounded).toBe(true);
    });

    it('keeps the leap while the server has not seen the cast yet', () => {
      const p = new Prediction(world, 0, 13, 0);
      p.step(0, 0, 0, false);
      p.dash(7, leap);
      for (let i = 0; i < 5; i++) p.step(0, 0, 0, false);
      const z = p.state.z;
      p.reconcile({ ack: 1, x: 0, y: 0, z: 13, vx: 0, vy: 0, vz: 0, g: true, dT: 0, dx: 0, dz: 0, spd: PLAYER_SPEED });
      expect(p.state.z).toBeCloseTo(z, 9);
    });

    it('walks back after a refusal', () => {
      const p = new Prediction(world, 0, 13, 0);
      p.step(0, 0, 0, false);
      p.dash(7, leap);
      for (let i = 0; i < 5; i++) p.step(0, 0, 0, false);
      p.cancelDash(7);
      p.reconcile({ ack: 1, x: 0, y: world.height(0, 13), z: 13, vx: 0, vy: 0, vz: 0, g: true, dT: 0, dx: 0, dz: 0, spd: PLAYER_SPEED });
      expect(p.state.z).toBeCloseTo(13, 6);
      expect(p.visualError).toBeGreaterThan(1);
      const out = pose();
      for (let i = 0; i < 60; i++) p.sample(1, FRAME_S, out);
      expect(out.z).toBeCloseTo(13, 2);
    });
  });

  it('starts the sequence over for a new session but not for a teleport', () => {
    const p = new Prediction(world, 0, 13, 0);
    for (let i = 0; i < 5; i++) p.step(0, -1, 0, false);
    p.reset(world, 3, 3, 1, false);
    expect(p.seq).toBe(5);
    expect(p.unsent).toBe(0);
    p.step(0, 0, 0, false);
    expect(p.takeBatch()[0]![0]).toBe(6);
    p.reset(world, 3, 3, 1, true);
    p.step(0, 0, 0, false);
    expect(p.takeBatch()[0]![0]).toBe(1);
  });
});
