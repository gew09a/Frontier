import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import type { GameContext } from '../../contracts.ts';
import { clamp01 } from './core/ease.ts';
import { RAMP_ID, type RampName } from './core/ramps.ts';
import { Glyph } from './core/glyphs.ts';
import type { Seq, Stage } from './core/stage.ts';
import type { BoltStyle } from './data/types.ts';
import type { Director, FireEvent, Flight } from './director.ts';
import { flightProgress, lob, stepFlight } from './flight.ts';
import type { Place } from './place.ts';

/** Projectiles in the air. The director decides when they start and land; this only draws the way between. */
export interface Bolts {
  launch(f: Flight): void;
  update(dt: number, time: number): void;
}

/** Below this flight time nobody can follow an object: show the line it took instead. */
const POINT_BLANK_MS = 95;
const TRACER: Seq = [{ k: 'line', glyph: 'streak', axis: 'to', ramp: 'wind', stage: [0, 1.6], ms: 130, len: [0.6, 1], toTarget: true, width: [0.3, 0.12], hold: 0.2 }];
const FWD = new THREE.Vector3(0, 0, 1);
const OBSIDIAN = RAMP_ID.obsidian, STEEL = RAMP_ID.steel;

export function createBolts(ctx: GameContext, stage: Stage, place: Place, director: Director, styleFor: (ev: FireEvent) => BoltStyle, rng: Rng): Bolts {
  const target = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), roll = new THREE.Quaternion(), side = new THREE.Vector3();
  /** Per-flight extras the director does not care about. */
  const extra = new WeakMap<Flight, { style: BoltStyle; before: boolean; flown: number; rings: number; lx: number; ly: number; lz: number; tx: number; ty: number; tz: number }>();

  const head = (s: BoltStyle, x: number, y: number, z: number, time: number, seed: number, far: number): void => {
    const ramp = RAMP_ID[s.ramp], k = s.size * far;
    q.setFromUnitVectors(FWD, dir);
    if (s.spin) { roll.setFromAxisAngle(FWD, time * s.spin * Math.PI * 2 + seed); q.multiply(roll); }
    if (s.halo) stage.glyphs.put(Glyph.halo, x, y, z, s.halo * 1.5, s.halo * 1.5, 0, ramp, 1, 0, 0.42, 0.8, 0);
    if (s.head === 'arrow') {
      stage.solids.put('arrow', x, y, z, q, k, k, k, s.ramp === 'leaf' ? RAMP_ID.leaf : ramp, 1, 0.1);
      // Steel head over the shaft's own: reads as a point of light at range.
      stage.solids.put('shard', x, y, z, q, 0.09 * k, 0.05 * k, 0.26 * k, s.ramp === 'leaf' ? STEEL : ramp, 0, 0.8);
    } else if (s.head === 'fire') {
      stage.solids.put('chunk', x, y, z, q, k * 0.95, k * 0.95, k * 1.15, ramp, 0, 1);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + time * 9, w = 0.75 + 0.25 * Math.sin(time * 37 + i * 1.9);
        side.set(Math.cos(a), Math.sin(a), 0).applyQuaternion(q).multiplyScalar(k * 0.26);
        stage.solids.put('flame', x + side.x, y + side.y, z + side.z, q, k * 0.72, k * 0.72, k * 2.1 * w, ramp, 1 + (i % 2) * 0.8, 1);
      }
    } else if (s.head === 'prism') {
      stage.solids.put('shard', x, y, z, q, k, k, k * 3, ramp, 0, 1);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + time * 20;
        side.set(Math.cos(a), Math.sin(a), -0.6).applyQuaternion(q).multiplyScalar(k * 1.15);
        stage.solids.put('shard', x + side.x, y + side.y, z + side.z, q, k * 0.36, k * 0.36, k * 1.7, ramp, 1.1, 1);
      }
    } else if (s.head === 'boulder') {
      roll.setFromAxisAngle(side.set(1, 0.3, 0).normalize(), time * 13 + seed); q.multiply(roll);
      stage.solids.put('chunk', x, y, z, q, k * 1.1, k, k, ramp, 0.6, 0);
    } else if (s.head === 'glob') {
      // Three lumps that keep changing places: water that has not decided on a shape.
      const w = 0.12 * Math.sin(time * 31 + seed);
      stage.solids.put('puff', x, y, z, q, k * (1 - w), k * (1 - w), k * (1.25 + w * 2), ramp, 0.8, 0.35);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + time * 12;
        side.set(Math.cos(a), Math.sin(a), -0.7 - i * 0.3).applyQuaternion(q).multiplyScalar(k * 0.52);
        stage.solids.put('puff', x + side.x, y + side.y, z + side.z, q, k * 0.5, k * 0.5, k * 0.62, ramp, 0.2 + i * 0.5, 0.5);
      }
      stage.solids.put('shard', x + dir.x * k * 0.3, y + dir.y * k * 0.3, z + dir.z * k * 0.3, q, k * 0.4, k * 0.4, k * 0.9, ramp, 0, 0.8);
    } else if (s.head === 'web') {
      stage.solids.put('chunk', x, y, z, q, k, k, k, ramp, 1, 0.1);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + time * 6;
        side.set(Math.cos(a), Math.sin(a), -0.9 - (i % 2) * 0.7).applyQuaternion(q).multiplyScalar(k * 0.8);
        stage.solids.put('shard', x + side.x, y + side.y, z + side.z, q, k * 0.12, k * 0.12, k * 3.2, ramp, 0.4, 0.3);
      }
    } else {
      // Dread: a burning heart behind obsidian teeth that open and close as it comes.
      stage.solids.put('chunk', x, y, z, q, k * 0.92, k * 0.92, k * 1.1, ramp, 0.4, 1);
      const gape = 0.34 + 0.12 * Math.sin(time * 26);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        side.set(Math.cos(a) * gape, Math.sin(a) * gape, 0.42).applyQuaternion(q).multiplyScalar(k);
        stage.solids.put('shard', x + side.x, y + side.y, z + side.z, q, k * 0.36, k * 0.36, k * 1.5, OBSIDIAN, 1.2, 0);
      }
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - time * 6;
        side.set(Math.cos(a), Math.sin(a), -0.3).applyQuaternion(q).multiplyScalar(k * 0.3);
        stage.solids.put('flame', x + side.x, y + side.y, z + side.z, q, k * 0.6, k * 0.6, k * 2.2, ramp, 1.4 + i * 0.4, 1);
      }
    }
  };

  return {
    launch(f) {
      const style = styleFor(f.fire);
      const now = ctx.state.serverNow();
      if (f.fire.target === null || !place.anchor(f.fire.src, 'muzzle', target)) { f.x = f.fire.x; f.z = f.fire.z; f.y = ctx.groundHeight(f.x, f.z) + 1.3; }
      else { f.x = target.x; f.y = target.y; f.z = target.z; }
      f.placed = true;
      if (f.fire.target === null || !place.anchor(f.fire.target, 'chest', target)) target.set(f.x, f.y, f.z);
      extra.set(f, { style, before: false, flown: 0, rings: 0, lx: f.x, ly: f.y, lz: f.z, tx: target.x, ty: target.y, tz: target.z });
      if (f.fire.hitAt - now < POINT_BLANK_MS) { const p = place.from(f.fire.src, 'muzzle', f.fire.target); if (p) stage.play(TRACER, p); }
    },
    update(dt, time) {
      const now = ctx.state.serverNow();
      for (const f of director.flights) {
        const x = extra.get(f);
        if (!x || f.landed > 0) continue;
        if (f.fire.target !== null && place.anchor(f.fire.target, 'chest', target)) { x.tx = target.x; x.ty = target.y; x.tz = target.z; } else target.set(x.tx, x.ty, x.tz);
        const s = x.style;
        const total = Math.hypot(target.x - f.x, target.y - f.y, target.z - f.z) + x.flown;
        stepFlight(f, target, now, dt * 1000, f.fire.hitAt);
        const y = f.y + (s.lob ? lob(flightProgress(now, f.start, f.fire.hitAt), s.lob * total) : 0);
        const mx = f.x - x.lx, my = y - x.ly, mz = f.z - x.lz, moved = Math.hypot(mx, my, mz);
        if (moved > 1e-4) dir.set(mx / moved, my / moved, mz / moved); else dir.set(target.x - f.x, target.y - f.y, target.z - f.z).normalize();
        if (dir.lengthSq() < 0.5) dir.set(0, 0, 1);

        // Trail pieces are placed along this frame's path, so their spacing does not depend on the frame rate.
        const tr = s.trail;
        if (tr) for (let d = tr.every - (x.flown % tr.every); d <= moved; d += tr.every) {
          const k = d / moved;
          const p = stage.aim(x.lx + mx * k, x.ly + my * k, x.lz + mz * k);
          p.dx = -dir.x; p.dy = -dir.y; p.dz = -dir.z;
          stage.particles.burst(tr.spec, p, rng);
        }
        x.flown += moved;
        if (s.rings && x.flown > (x.rings + 1) * s.rings.every) {
          x.rings++;
          const p = stage.aim(f.x, y, f.z);
          p.dx = dir.x; p.dy = dir.y; p.dz = dir.z;
          stage.play(s.rings.seq, p);
        }
        x.lx = f.x; x.ly = y; x.lz = f.z;

        // Things in flight are drawn a little larger far away, or an arrow at 25 m is a hair.
        const eye = ctx.camera.position, far = 1 + 0.6 * clamp01((Math.hypot(f.x - eye.x, f.z - eye.z) - 10) / 16);
        const len = Math.min(s.streak[0], x.flown);
        if (len > 0.05) stage.glyphs.line(Glyph.streak, f.x - dir.x * len, y - dir.y * len, f.z - dir.z * len, dir.x * len, dir.y * len, dir.z * len, s.streak[1] * far, RAMP_ID[streakRamp(s)], 0.4, 0, 0.92, 0.35, f.seed);
        head(s, f.x, y, f.z, time, f.seed, far);

        if (s.before && !x.before && now >= f.fire.hitAt - s.before.ms && f.fire.target !== null) {
          x.before = true;
          const p = stage.aim(target.x, target.y, target.z);
          p.frame = stage.frames.acquire(f.fire.target, 'chest');
          stage.play(s.before.seq, p);
        }
      }
    },
  };
}
/** Wooden arrows cut pale lines through the air; magic leaves its own colour. */
const streakRamp = (s: BoltStyle): RampName => (s.ramp === 'leaf' ? (s.size > 1.5 ? 'brass' : 'wind') : s.ramp);
