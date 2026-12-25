import { beforeEach, describe, expect, it } from 'vitest';
import type { EntityFull } from '@frontier/shared';
import type { ClientEvent } from '../src/contracts.ts';
import { createLocalPlayer, type LocalPlayer } from '../src/game/LocalPlayer.ts';
import { createEventBus } from '../src/game/EventBus.ts';
import { GameState } from '../src/game/State.ts';
import type { Input } from '../src/input/Input.ts';
import { Prediction } from '../src/net/Prediction.ts';
import type { OrbitCamera } from '../src/render/camera.ts';
import { world } from './helpers.ts';

const body = (id: number, k: 'player' | 'enemy', d: string, x: number, z: number): EntityFull =>
  ({ id, k, d, n: d, lvl: 1, x, z, h: 0, yaw: Math.PI, hp: 10, mhp: 10, st: 'idle', tgt: null, cast: null, auras: [], spd: 0 });

describe('LocalPlayer', () => {
  let keys: { forward: number; right: number; mouselook: boolean; freeLook: boolean };
  let camera: { yaw: number };
  let events: ClientEvent[];
  let sent: number;
  let prediction: Prediction;
  let state: GameState;
  let me: LocalPlayer;
  let now = 0;
  const frame = (ms: number) => { now += ms; me.update(ms / 1000, now); };

  beforeEach(() => {
    keys = { forward: 0, right: 0, mouselook: false, freeLook: false };
    camera = { yaw: Math.PI };
    events = []; sent = 0; now = 0;
    prediction = new Prediction(world, 0, 13, Math.PI);
    state = new GameState({ serverNow: () => now, ping: () => 0, gcdStart: () => 0, gcdEnd: () => 0, cooldownEnd: () => 0, cast: () => null, queued: () => null });
    state.setZone('sandbox');
    state.selfId = 1;
    state.enter(body(1, 'player', 'ranger', 0, 13), 0, 0);
    state.enter(body(2, 'enemy', 'skirmisher', 8, 13), 0, 0);
    const bus = createEventBus();
    bus.tap((e) => { events.push(e); });
    const input = { get forward() { return keys.forward; }, get right() { return keys.right; }, get mouselook() { return keys.mouselook; }, get freeLook() { return keys.freeLook; }, turn: 0, consumeTaps() {} } as Input;
    me = createLocalPlayer({ prediction, input, camera: camera as OrbitCamera, state, bus, flush: () => { sent += prediction.takeBatch().length; } });
    me.place(Math.PI);
    frame(0);
  });

  it.each([['arriving', () => me.place(Math.PI)], ['resuming after a pause', () => me.resume()]])('%s runs one command and reports in at once', (_name, begin) => {
    const seq = prediction.seq;
    sent = 0;
    begin();
    frame(250);
    expect(prediction.seq).toBe(seq + 1);
    expect(prediction.unsent).toBe(0);
    frame(17);
    expect(prediction.seq).toBe(seq + 2);
  });

  it('steps to where the hands are needed, stands still, and only then begins', () => {
    let begun = 0; me.engage(2, now, 1100); me.stepTo(1.2, 12.1, now, () => { begun++; expect(me.moving).toBe(false); expect(me.movingFor).toBe(0); });
    for (let i = 0; i < 60; i++) frame(17);
    expect(begun).toBe(1); expect(Math.hypot(me.pose.x - 1.2, me.pose.z - 12.1)).toBeLessThan(0.2);
    // Facing what he came for, not the way he went.
    expect(me.facing).toBeCloseTo(Math.atan2(8 - me.pose.x, 13 - me.pose.z), 1);
  });
  it('forgets about the work when a key is pressed on the way, and begins where it is when something holds it up', () => {
    let begun = 0; me.stepTo(0, 10.4, now, () => { begun++; }); frame(17); keys.right = 1; frame(17); keys.right = 0; for (let i = 0; i < 80; i++) frame(17);
    expect(begun).toBe(0); expect(me.pose.z).toBeGreaterThan(12);
    me.stepTo(0, -400, now, () => { begun++; }); for (let i = 0; i < 60; i++) frame(17); expect(begun).toBe(1);
  });

  it('runs on straight while the left button looks around, and the camera comes back behind', () => {
    keys.forward = 1;
    frame(17);
    keys.freeLook = true;
    for (let i = 0; i < 40; i++) { camera.yaw += 0.04; frame(17); }
    expect(me.facing).toBeCloseTo(Math.PI, 5);
    expect(me.pose.x).toBeCloseTo(0, 3);
    expect(me.pose.z).toBeLessThan(12);
    // Still held, without a move: nothing pulls at the camera.
    const looked = camera.yaw;
    frame(300);
    expect(camera.yaw).toBe(looked);
    keys.freeLook = false;
    for (let i = 0; i < 90; i++) frame(17);
    expect(Math.cos(camera.yaw)).toBeCloseTo(-1, 4);
    expect(me.facing).toBeCloseTo(Math.PI, 5);
  });

  it('leaves the camera alone while standing, and goes where the character was going', () => {
    keys.freeLook = true;
    camera.yaw = Math.PI / 2;
    frame(17);
    keys.freeLook = false;
    frame(500);
    expect(camera.yaw).toBe(Math.PI / 2);
    keys.forward = 1;
    frame(17);
    expect(me.facing).toBeCloseTo(Math.PI, 5);
    // The right button takes over at once.
    camera.yaw = 0.5;
    keys.mouselook = true;
    frame(17);
    expect(me.facing).toBeCloseTo(0.5, 5);
  });

  it('is on the move in the same frame as the key', () => {
    frame(20);
    keys.forward = 1;
    frame(17);
    expect(me.pose.z).toBeLessThan(13);
    expect(me.moving).toBe(true);
  });

  it.each([[1000 / 144], [1000 / 60], [1000 / 30], [180]])('covers the same ground at %d ms per frame', (ms) => {
    keys.forward = 1;
    while (now < 1440) frame(ms);
    expect(prediction.seq / (now / 1000)).toBeCloseTo(60, -0.5);
    expect(sent).toBeGreaterThanOrEqual(prediction.seq - 2);
  });

  it('never moves the picture backwards or in jumps at 144 Hz, even after an early step', () => {
    const seq = prediction.seq;
    keys.forward = 1;
    for (let i = 0; i < 40; i++) frame(1000 / 144);
    let z = me.pose.z;
    for (let i = 0; i < 60; i++) {
      if (i === 20) me.stepNow(now);
      frame(1000 / 144);
      const step = z - me.pose.z;
      expect(step).toBeGreaterThan(0);
      expect(step).toBeLessThan((6.6 / 144) * 1.05);
      z = me.pose.z;
    }
    expect(prediction.seq - seq).toBe(Math.floor((100 / 144) * 60));
  });

  it('gives no extra distance for stepping early', () => {
    keys.forward = 1;
    for (let i = 0; i < 300; i++) { if (i % 10 === 0) me.stepNow(now); frame(1000 / 60); }
    expect(prediction.seq).toBeLessThanOrEqual(301);
  });

  it('remembers a jump pressed just before landing', () => {
    me.jump();
    frame(17);
    // One press, about 60 ms before touching down.
    let pressed = false;
    for (let i = 0; i < 60; i++) {
      if (!pressed && prediction.state.vy < -9) { pressed = true; me.jump(); }
      frame(1000 / 60);
    }
    expect(events.map((e) => e.e)).toEqual(['local:jump', 'local:land', 'local:jump']);
  });

  it('turns toward the victim of an attack on the run, then back to the way it runs', () => {
    keys.forward = 1;
    frame(17);
    expect(me.facing).toBeCloseTo(Math.PI);
    me.engage(2, now);
    frame(17);
    expect(me.facing).toBeGreaterThan(1);
    expect(me.facing).toBeLessThan(2.2);
    // The drawn turn is quick but not a cut.
    expect(Math.abs(me.visualYaw - Math.PI)).toBeLessThan(0.6);
    for (let i = 0; i < 40; i++) frame(17);
    expect(me.facing).toBeCloseTo(Math.PI);
    expect(me.visualYaw).toBeCloseTo(Math.PI);
  });

  it('squares up to the target when fighting on the spot', () => {
    state.targetId = 2;
    state.update({ id: 1, st: 'combat' }, 1, 0);
    frame(17);
    expect(me.facing).toBeCloseTo(Math.PI / 2, 3);
    keys.mouselook = true;
    frame(17);
    expect(me.facing).toBeCloseTo(Math.PI);
  });

  it('stands still when dead', () => {
    state.update({ id: 1, st: 'dead' }, 1, 0);
    keys.forward = 1;
    for (let i = 0; i < 20; i++) frame(17);
    expect(me.pose.z).toBe(13);
  });
});
