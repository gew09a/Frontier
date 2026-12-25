import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import type { GameContext } from '../../contracts.ts';
import { clamp01, lerp } from './core/ease.ts';
import { DecalStyle } from './core/decals.ts';
import { Glyph } from './core/glyphs.ts';
import type { BurstSpec } from './core/particles.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import type { CastFx } from './data/types.ts';
import type { Matter } from './matter.ts';
import { heft, type Place } from './place.ts';

/**
 * Build-ups: everything that grows while a cast bar runs. Driven by state, not events, so a cast
 * that is already under way when we first see its owner still shows, at the right progress.
 */
export interface Casting {
  update(dt: number, time: number): void;
  clear(): void;
}

interface Track { id: number; abil: string; fx: CastFx; gather: number; rise: number; slot: number; sx: number; sz: number; born: number; seen: number }
const MAX = 24;
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);

/** Burst specs derived once per ability: emission must not allocate while a cast runs. */
const specs = new WeakMap<CastFx, { gather: BurstSpec; rise: BurstSpec | null }>();
function specsFor(fx: CastFx): { gather: BurstSpec; rise: BurstSpec | null } {
  let s = specs.get(fx);
  if (!s) {
    const g = fx.gather, r = fx.rise;
    s = {
      gather: { shape: g.shape, n: 1, ramp: g.ramp, stage: g.stage, glow: g.glow, life: [260, 420], size: [g.size * 0.7, g.size * 1.3], long: g.long, curve: 'hold', orbit: { r: [g.r, 0.04], h: [0, 0], turns: [0.15, 0.5], ease: 'in', shell: true }, follow: true },
      rise: r ? { shape: r.shape, n: 1, ramp: r.ramp, stage: [0.4, 2.8], glow: r.glow, life: [420, 760], size: [r.size * 0.6, r.size * 1.4], long: r.glow > 0 ? 2.2 : 1, curve: 'soft', from: { k: 'disc', r: r.r, y: 0.05 }, up: r.up, drag: 0.5, align: r.glow > 0 ? 'velocity' : 'tumble', spin: [2, 7] } : null,
    };
    specs.set(fx, s);
  }
  return s;
}

export function createCasting(ctx: GameContext, stage: Stage, place: Place, fxFor: (abil: string) => CastFx | undefined, rng: Rng, matter: Pick<Matter, 'of'> | null = null): Casting {
  const tracks: Track[] = [];
  const at = new THREE.Vector3(), q = new THREE.Quaternion(), dir = new THREE.Vector3();
  let frame = 0;

  const find = (id: number, abil: string, fx: CastFx, time: number): Track | null => {
    for (const t of tracks) if (t.id === id && t.abil === abil) return t;
    if (tracks.length >= MAX) return null;
    const t: Track = { id, abil, fx, gather: 0, rise: 0, slot: -1, sx: 0, sz: 0, born: time, seen: frame };
    tracks.push(t);
    return t;
  };

  /** The thing being made, drawn directly: it lives exactly as long as the cast. */
  const drawCore = (fx: CastFx, p: number, time: number, k: number): void => {
    const c = fx.core;
    if (!c) return;
    const ramp = RAMP_ID[c.ramp], glow = c.halo * k * (0.45 + 0.55 * p) * 1.6, size = k * lerp(c.size[0], c.size[1], 1 - (1 - p) * (1 - p)) * (1 + 0.06 * Math.sin(time * 31));
    stage.glyphs.put(Glyph.halo, at.x, at.y, at.z, glow, glow, 0, ramp, 1, 0, 0.4, 0.75, 0);
    if (c.shape === 'flame') {
      // Three licks around a hot heart, each on its own clock.
      q.setFromAxisAngle(UP, time * 3);
      stage.solids.put('chunk', at.x, at.y, at.z, q, size * 0.8, size * 0.8, size * 0.8, ramp, 0, 1);
      for (let i = 0; i < 3; i++) {
        const a = time * 2.4 + (i * Math.PI * 2) / 3, w = 0.35 + 0.2 * Math.sin(time * 17 + i * 2);
        // The flame shape trails behind its head, so aiming it down makes the tail stand up.
        q.setFromUnitVectors(FWD, dir.set(Math.sin(a) * w, -1, Math.cos(a) * w).normalize());
        const s = size * (0.7 + 0.18 * Math.sin(time * 23 + i * 2.1));
        stage.solids.put('flame', at.x + Math.sin(a) * size * 0.2, at.y, at.z + Math.cos(a) * size * 0.2, q, s, s, s * 1.7, ramp, 1 + i * 0.4, 1);
      }
    } else if (c.shape === 'crystal') {
      q.setFromAxisAngle(UP, time * 2.2).multiply(standUp);
      stage.solids.put('shard', at.x, at.y, at.z, q, size, size, size * 2.3, ramp, 0.2, 1);
    } else {
      // Hot heart inside a cracked shell that turns the other way.
      q.setFromAxisAngle(dir.set(0.3, 1, 0.2).normalize(), time * 2.6);
      stage.solids.put('chunk', at.x, at.y, at.z, q, size, size, size, ramp, 1.9 - 0.6 * p, 1);
      for (let i = 0; i < 4; i++) {
        const a = -time * 1.7 + (i * Math.PI) / 2, y = Math.sin(time * 2.3 + i * 1.7) * 0.35;
        dir.set(Math.sin(a), y, Math.cos(a)).normalize();
        q.setFromUnitVectors(FWD, dir);
        stage.solids.put('chunk', at.x + dir.x * size * 0.42, at.y + dir.y * size * 0.42, at.z + dir.z * size * 0.42, q, size * 0.62, size * 0.62, size * 0.34, OBSIDIAN, 1, 0);
      }
    }
    const r = k * lerp(c.orbitR[0], c.orbitR[1], p), spin = time * (2.4 + 4.6 * p);
    for (let i = 0; i < c.orbiters; i++) {
      const a = spin + (i / c.orbiters) * Math.PI * 2, tilt = Math.sin(a + i) * 0.45;
      dir.set(Math.cos(a), tilt * 0.4, -Math.sin(a)).normalize();
      q.setFromUnitVectors(FWD, dir);
      const s = size * 0.2 + 0.03;
      stage.solids.put('shard', at.x + Math.sin(a) * r, at.y + tilt * r, at.z + Math.cos(a) * r, q, s, s, s * 3.2, ramp, 0.6, 1);
    }
  };

  const drop = (i: number): void => {
    const t = tracks[i]!;
    stage.decals.release(t.slot);
    tracks[i] = tracks[tracks.length - 1]!;
    tracks.pop();
  };

  return {
    update(dt, time) {
      frame++;
      const now = ctx.state.serverNow();
      for (const e of ctx.state.entities.values()) {
        // My own bar is the predicted one: it starts with the key press.
        const cast = e.isSelf ? ctx.state.cast : e.cast;
        if (!cast || e.state === 'dead') continue;
        const fx = fxFor(cast.abil);
        if (!fx || now > cast.end + 120) continue;
        const t = find(e.id, cast.abil, fx, time);
        if (!t) continue;
        t.seen = frame;
        const p = clamp01((now - cast.start) / Math.max(1, cast.end - cast.start));
        // A telegraphed blow keeps its true size; everything else grows with its owner.
        const spec = specsFor(fx), k = heft(place.radius(e)), floor = fx.sigil ? k : 1;
        if (!place.anchor(e.id, fx.anchor, at)) continue;

        const m = matter?.of(e.id) ?? 1;
        t.gather += lerp(fx.gather.rate[0], fx.gather.rate[1], p) * dt * (0.3 + 0.7 * m);
        if (t.gather >= 1 && p < 0.94) {
          const play = stage.aim(at.x, at.y, at.z);
          play.frame = stage.frames.acquire(e.id, fx.anchor);
          play.scale = k; play.matter = m;
          while (t.gather >= 1) { t.gather--; stage.particles.burst(spec.gather, play, rng); }
        }
        if (spec.rise && fx.rise && m > 0.3) {
          t.rise += lerp(fx.rise.rate[0], fx.rise.rate[1], p) * dt;
          while (t.rise >= 1) { t.rise--; const up = stage.aim(e.x, e.y, e.z); up.scale = floor; up.matter = m; stage.particles.burst(spec.rise, up, rng); }
        }
        drawCore(fx, p, time, k);
        if (fx.focus) {
          const f = fx.focus, s = lerp(f.r[0], f.r[1], 1 - (1 - p) ** 2.2) * 2 * k;
          stage.glyphs.put(Glyph.ring, at.x, at.y, at.z, s, s, 0, RAMP_ID[f.ramp], p > 0.9 ? 0 : 1, 0, 0.35 + 0.6 * p, 0.4, 0);
          // Four ticks turn into place as the draw completes; full draw flashes once on the point.
          if (p > 0.86) { const g = 0.5 + 1.4 * Math.sin(Math.min(1, (p - 0.86) / 0.14) * Math.PI); stage.glyphs.put(Glyph.glint, at.x, at.y, at.z, g, g, time * 2, RAMP_ID[f.ramp], 0, 0, 1, 0.5, 0); }
        }
        if (fx.sigil && (m > 0.3 || t.slot >= 0)) {
          const s = fx.sigil;
          if (t.slot < 0) { t.slot = stage.decals.claim(); t.sx = Infinity; }
          if (t.slot >= 0) {
            if (Math.abs(e.x - t.sx) + Math.abs(e.z - t.sz) > 0.12) { stage.decals.settle(t.slot, e.x, e.z, 0, s.r * floor + 0.1, s.r * floor + 0.1, 0); t.sx = e.x; t.sz = e.z; }
            const grow = clamp01((time - t.born) / 0.22);
            stage.decals.put(t.slot, DecalStyle.sigil, s.r * floor * (0.7 + 0.3 * grow), s.points, time * (0.5 + p * 1.6), RAMP_ID[s.ramp], s.stage, p, 1 - grow, 0, 0.6, 0, 0.35);
          }
        }
      }
      for (let i = tracks.length - 1; i >= 0; i--) if (tracks[i]!.seen !== frame) drop(i);
    },
    clear() { for (let i = tracks.length - 1; i >= 0; i--) drop(i); },
  };
}
const OBSIDIAN = RAMP_ID.obsidian;
const standUp = new THREE.Quaternion().setFromUnitVectors(FWD, UP);
