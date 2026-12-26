import { describe, expect, it } from 'vitest';
import { CONTINENT, FLYING, WALL, isWall, installLand, landInstalled, type Land, ON_FOOT, SWIMMING, collisionForZone, REGION_IDS, contSlope, mulberry32, regionAt, waterAt, type CollisionWorld, type SelfMove, type WireCommand } from '@frontier/shared';
import { climbAngle } from '../src/input/steering.ts';
import { EntityTrack, type InterpolatedPose } from '../src/net/Interpolation.ts';
import { Prediction } from '../src/net/Prediction.ts';
import { readSlash } from '../src/game/slash.ts';
import { FakeServer, pipe } from './helpers.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { readLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { readLand(): Land };
if (!landInstalled()) installLand(readLand());

const wire = (v: number): number => Math.round(v * 1e5) / 1e5;

interface Walk { land: CollisionWorld; client: Prediction; server: FakeServer; frame(cmd: { x: number; z: number; yaw: number; jump?: boolean; my?: number; fast?: boolean }): void; ride(on: boolean): void; leap(dx: number, dz: number): void; metres: number; worst: number; /** Corrections one might see, over 5 cm. */ seen: number; swum: number; climbed: number }
/** Client and server with a land of their own each, worked out by themselves, and `frames` of 1/60 s between them in each direction. */
function walk(x: number, z: number, frames: number, walls = false): Walk {
  const land = (): CollisionWorld => ({ ...collisionForZone(CONTINENT), ...(walls ? { cliffAt: () => WALL } : {}) }), here = land(), there = land(), client = new Prediction(here, x, z, 0), server = new FakeServer(x, z, 0, there);
  server.round = wire;
  const up = pipe<WireCommand[]>(frames, (c) => server.input(c)), down = pipe<SelfMove>(frames, (m) => { const off = client.reconcile(m); if (off > 0.05) w.seen++; w.worst = Math.max(w.worst, off); });
  let n = 0;
  const w: Walk = {
    land: here, client, server, metres: 0, worst: 0, seen: 0, swum: 0, climbed: 0,
    frame(c) {
      const { x: x0, y: y0, z: z0 } = client.state;
      client.step(c.x, c.z, c.yaw, c.jump ?? false, c.my ?? 0, c.fast ?? false);
      const s = client.state, d = Math.hypot(s.x - x0, s.z - z0);
      w.metres += d; w.climbed += Math.max(0, s.y - y0);
      if (s.mode === SWIMMING) w.swum += d;
      if (client.unsent >= 2) up.send(client.takeBatch());
      up.frame();
      if (++n % 3 === 0) { server.tick(); down.send(server.move()); }
      down.frame();
    },
    ride(on) { server.ride(client.ride(on), on); },
    leap(dx, dz) { const p = { dx, dz, distance: 9, seconds: 0.42, hop: 4.6 }; if (client.flying) return; client.dash(++req, p); client.confirmDash(req); server.dash(client.seq, p); },
  };
  let req = 0;
  return w;
}

/** One in every other region: cliffs, woods, dunes, ice, marsh, lava. */
const STARTS = REGION_IDS.filter((_, i) => i % 2 === 0).map((id) => {
  for (let i = 0; ; i++) { const t = i * 2.4, r = 60 * Math.sqrt(i), x = Math.sin(t) * r, z = Math.cos(t) * r; if (regionAt(x, z) === id && !waterAt(x, z) && contSlope(x, z) < 0.7) return [x, z] as const; }
});

/** Rivers deep enough to swim in, and the dry land on both sides of each. */
const fords = (() => {
  const out: { a: { x: number; z: number }; b: { x: number; z: number } }[] = [];
  for (let z = -3800; z < 4200 && out.length < 12; z += 370) for (let x = -4000; x < 4200; x += 9) {
    const w = waterAt(x, z);
    if (w?.kind !== 'river' || w.depth < 1.7) continue;
    const dry = (d: number): number | null => { for (let k = 9; k < 160; k += 5) if (!waterAt(x + d * k, z)) return x + d * (k + 12); return null; }, l = dry(-1), r = dry(1);
    if (l !== null && r !== null) { out.push({ a: { x: l, z }, b: { x: r, z } }); break; }
  }
  return out;
})();

describe('prediction on the continent', () => {
  it('twenty kilometres over cliffs, through rivers and between trees, at 0 to 200 ms: 5 cm off at most, but for the rim of a rock now and then', () => {
    let metres = 0, swum = 0, climbed = 0, worst = 0, seen = 0;
    STARTS.forEach(([sx, sz], i) => {
      // Every third one goes back and forth over a river.
      const ford = i % 3 === 0 ? fords[i % fords.length] : undefined, { x, z } = ford?.a ?? { x: sx, z: sz };
      const w = walk(x, z, i % 7), rng = mulberry32(100 + i);
      let far = true;
      let a = rng() * 6.28, left = 0, mx = 0, mz = 0, best = 0, since = 0;
      // Stuck at a cliff or against a trunk nobody gets anywhere: turn round then, as a player would.
      for (let n = 0; w.metres < 2550 && n < 60 * 1500; n++) {
        if (left-- <= 0 || (n - since > 90 && w.metres - best < 2)) { a += (rng() - 0.5) * 3.4; left = 60 + rng() * 420; mx = Math.sin(a); mz = Math.cos(a); }
        if (n - since > 90) { since = n; best = w.metres; }
        if (ford && n % 40 === 0) { const to = far ? ford.b : ford.a, s = w.client.state; if (Math.hypot(to.x - s.x, to.z - s.z) < 6) far = !far; a = Math.atan2(to.x - s.x, to.z - s.z) + (rng() - 0.5) * 1.2; mx = Math.sin(a); mz = Math.cos(a); left = 60; }
        // The sea is wide, and nobody is here for the swimming.
        if (n % 30 === 0 && w.client.state.y < -3) a = Math.atan2(-w.client.state.x, -w.client.state.z);
        w.frame({ x: mx, z: mz, yaw: a, jump: rng() < 0.012 });
        if (rng() < 0.0015) w.leap(mx, mz);
      }
      metres += w.metres; swum += w.swum; climbed += w.climbed; worst = Math.max(worst, w.worst); seen += w.seen;
      // Whether a foot just gets onto a rock hangs on a hair, and rounding on the wire is thicker than that: once in many kilometres the two sides differ, by a hand.
      expect(w.worst, `from ${x}, ${z} at ${(i % 7) * 33} ms`).toBeLessThan(0.2);
      expect(Math.hypot(w.client.state.x - w.server.state.x, w.client.state.z - w.server.state.z)).toBeLessThan(3);
    });
    console.log(`${(metres / 1000).toFixed(1)} km, ${climbed.toFixed(0)} m up, ${swum.toFixed(0)} m swum, worst correction ${(worst * 1000).toFixed(3)} mm`);
    expect(seen).toBeLessThanOrEqual(2); expect(metres).toBeGreaterThan(20_000); expect(swum).toBeGreaterThan(200); expect(climbed).toBeGreaterThan(500);
  }, 400_000);

  it('with walls in every country: sliding down them, along their foot and off their edges both sides say the same', () => {
    let metres = 0, slid = 0, seen = 0, worst = 0;
    STARTS.forEach(([x, z], i) => {
      const w = walk(x, z, i % 7, true), rng = mulberry32(500 + i); let a = rng() * 6.28, left = 0;
      for (let n = 0; n < 60 * 100; n++) {
        // Towards the steepest ground about: that is where it is decided on a hair.
        if (left-- <= 0) { left = 40 + rng() * 160; const s = w.client.state; let most = 0; a = rng() * 6.28; if (rng() < 0.7) for (let k = 0; k < 12; k++) { const g = contSlope(s.x + Math.sin(k * 0.524) * 14, s.z + Math.cos(k * 0.524) * 14); if (g > most) { most = g; a = k * 0.524 + (rng() - 0.5) * 1.6; } } }
        const y = w.client.state.y; w.frame({ x: Math.sin(a), z: Math.cos(a), yaw: a, jump: rng() < 0.02 }); if (w.client.state.grounded && isWall(w.land, w.client.state.x, w.client.state.z)) slid += Math.max(0, y - w.client.state.y);
        if (rng() < 0.003) w.leap(Math.sin(a), Math.cos(a));
      }
      metres += w.metres; worst = Math.max(worst, w.worst); seen += w.seen;
    });
    console.log(`${(metres / 1000).toFixed(1)} km, slid down ${slid.toFixed(0)} m, worst correction ${(worst * 1000).toFixed(3)} mm, more than 5 cm ${seen} times`);
    expect(slid).toBeGreaterThan(100); expect(worst).toBeLessThan(0.2); expect(seen).toBeLessThanOrEqual(3);
  }, 400_000);

  it('flying: taking off, racing between trees and peaks, landing, getting off in the air, at 0 to 200 ms', () => {
    let metres = 0, worst = 0, landed = 0, rides = 0;
    for (const frames of [0, 2, 4, 6]) {
      const [x, z] = STARTS[frames]!, w = walk(x, z, frames), rng = mulberry32(frames + 1), c = { x: 0, z: 0, yaw: 0, my: 0, fast: false };
      for (let n = 0; n < 60 * 150; n++) {
        if (n % 80 === 0) { const a = rng() * 6.28, p = rng() * 1.6 - 0.9; c.yaw = a; c.x = Math.sin(a) * (1 - Math.abs(p)); c.z = Math.cos(a) * (1 - Math.abs(p)); c.my = p; c.fast = rng() < 0.35; if (rng() < 0.2) c.x = c.z = 0; }
        if (n % 700 === 30) { w.ride(!w.client.flying); rides++; }
        w.frame(c);
        if (w.client.state.mode === FLYING && w.client.state.grounded) landed++;
      }
      metres += w.metres; worst = Math.max(worst, w.worst);
      expect(w.worst, `at ${frames * 33} ms`).toBeLessThan(0.05);
    }
    console.log(`${(metres / 1000).toFixed(1)} km flown and fallen, ${rides} times up or down, ${(landed / 60).toFixed(0)} s on the ground, worst correction ${(worst * 1000).toFixed(3)} mm`);
    expect(metres).toBeGreaterThan(7000); expect(landed).toBeGreaterThan(0);
  }, 200_000);

  it('a mount the server does not grant is taken away again', () => {
    const w = walk(-2850, 2300, 3);
    for (let i = 0; i < 30; i++) w.frame({ x: 0, z: 0, yaw: 0 });
    w.client.ride(true);
    expect(w.client.flying).toBe(true);
    for (let i = 0; i < 40; i++) w.frame({ x: 0, z: 0, yaw: 0 });
    expect(w.client.state.mode).toBe(ON_FOOT); expect(w.client.state.grounded).toBe(true);
  });

  it('starts somewhere worth walking', () => { for (const [x, z] of STARTS) expect(waterAt(x, z)?.depth ?? 0, `${x}, ${z} (slope ${contSlope(x, z).toFixed(2)})`).toBeLessThan(6); });
});

describe('others in the air', () => {
  it('are drawn at their height above the sea, smoothly at 120 m/s, over any ground', () => {
    const t = new EntityTrack(), out: InterpolatedPose = { x: 0, z: 0, h: 0, alt: NaN, yaw: 0, vx: 0, vz: 0, vh: 0 };
    for (let i = 0; i < 20; i++) t.push(i * 50, (i - 1) * 50, i * 6, 0, 40 + (i % 5) * 9, 0, 200 + i);
    let last = -1;
    for (let r = 200; r < 940; r += 7) { t.sample(r, 950, out); expect(out.alt).toBeCloseTo(200 + r / 50, 6); expect(out.x - last).toBeLessThan(last < 0 ? 999 : 1); expect(out.vx).toBeCloseTo(120, 6); last = out.x; }
    // Down again: the ground carries them.
    t.push(1000, 950, 114, 0, 0, 0);
    t.sample(1000, 1000, out); expect(out.alt).toBeNaN();
  });
});

describe('forward is where one looks', () => {
  it('level at the usual angle, up and down beyond it, never backwards', () => {
    expect(climbAngle(0.37)).toBe(-0); expect(climbAngle(0.3)).toBe(0);
    expect(climbAngle(1.3)).toBeLessThan(-1); expect(climbAngle(-0.6)).toBeGreaterThan(0.9);
    for (let p = -1.2; p <= 1.45; p += 0.05) expect(Math.cos(climbAngle(p))).toBeGreaterThan(0.15);
  });
});

describe('slash commands', () => {
  it('are told from chat, and say what is wrong with them', () => {
    expect(readSlash('hello there')).toBeNull();
    expect(readSlash('/fly')).toEqual({ t: 'fly', on: null }); expect(readSlash('/fly off')).toEqual({ t: 'fly', on: false });
    expect(readSlash('/goto the pale waste')).toEqual({ t: 'dev', cmd: { k: 'goto', to: 'the pale waste' } });
    expect(readSlash('/speed 4')).toEqual({ t: 'dev', cmd: { k: 'speed', factor: 4 } }); expect(readSlash('/speed')).toEqual({ t: 'dev', cmd: { k: 'speed', factor: 1 } });
    for (const s of ['/speed 99', '/goto', '/dance', '/level x']) expect(readSlash(s), s).toMatchObject({ t: 'say', error: true });
  });
});
