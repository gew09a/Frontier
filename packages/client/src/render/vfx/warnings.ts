import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import type { GameContext } from '../../contracts.ts';
import { clamp01, lerp } from './core/ease.ts';
import { Glyph } from './core/glyphs.ts';
import type { BurstSpec } from './core/particles.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import type { Director, Warning } from './director.ts';
import { lob } from './flight.ts';
import { fxFor } from './data/index.ts';
import type { AbilityFx } from './data/types.ts';
import type { Place } from './place.ts';
import { shapeParams, shapePatch, telegraphProgress } from './telegraphShape.ts';

/** Ground warnings and the things that fall into them. */
export interface Warnings {
  add(w: Warning): void;
  /** Warnings that have landed: drawn first, under the blast they caused. */
  drawSpent(): void;
  /** Live warnings: drawn last, over every other mark on the ground. */
  update(dt: number, time: number): void;
  clear(): void;
}

/** Meteors come from the volcano, high and from the north. */
const METEOR_FROM = new THREE.Vector3(3.5, 17, -9);
const APPEAR_MS = 90, FLASH_MS = 130, GONE_MS = 260;

const METEOR_TRAIL: BurstSpec = { shape: 'flame', n: 1, ramp: 'ember', stage: [0.8, 4], glow: 1, life: [260, 460], size: [0.22, 0.42], long: 1.4, from: { k: 'ball', r: 0.25 }, out: [0.3, 1.1], up: [0.6, 1.6], drag: 1.5 };
const ROCK_TRAIL: BurstSpec = { shape: 'puff', n: 1, ramp: 'haze', stage: [0.8, 3], life: [260, 440], size: [0.12, 0.26], curve: 'puff', from: { k: 'ball', r: 0.3 }, out: [0.2, 0.7], drag: 2, align: 'tumble', spin: [1, 3] };

/** Powder smoke off a burning fuse, and its sparks: the keg must be seen to be lit. */
const FUSE_SMOKE: BurstSpec = { shape: 'puff', n: 1, ramp: 'soot', stage: [1, 4], life: [420, 760], size: [0.1, 0.24], curve: 'puff', from: { k: 'ball', r: 0.1 }, out: [0.1, 0.4], up: [0.2, 0.8], drag: 2, align: 'tumble', spin: [1, 3] };
const FUSE_SPARK: BurstSpec = { shape: 'shard', n: 2, ramp: 'fire', stage: [0, 2.8], glow: 1, life: [180, 360], size: [0.035, 0.07], long: 2.2, stretch: 0.14, from: { k: 'ball', r: 0.06 }, out: [0.8, 2.4], up: [0.4, 2], gravity: 9 };

interface Track { w: Warning; slot: number; style: number; p0: number; p1: number; fx: AbilityFx | undefined; from: THREE.Vector3; thrown: boolean; trail: number; stirred: number }

export function createWarnings(ctx: GameContext, stage: Stage, place: Place, director: Director, rng: Rng): Warnings {
  const tracks: Track[] = [];
  const pos = new THREE.Vector3(), prev = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), axis = new THREE.Vector3();
  const FWD = new THREE.Vector3(0, 0, 1);

  const fall = (t: Track, thrown: NonNullable<AbilityFx['thrown']>, now: number, dt: number, time: number): void => {
    const { ev } = t.w, { what } = thrown;
    const u = 1 - (ev.end - now) / thrown.ms;
    if (u < 0 || u > 1) return;
    const gy = ctx.groundHeight(ev.x, ev.z);
    if (!t.thrown) {
      t.thrown = true;
      if (what === 'meteor') t.from.copy(METEOR_FROM).add(pos.set(ev.x, gy, ev.z));
      else if (!place.anchor(ev.src, 'handL', t.from)) t.from.set(ev.x, gy + 4, ev.z);
    }
    const at = (k: number, out: THREE.Vector3): void => {
      const e = what === 'meteor' ? k ** 1.35 : k;
      out.set(lerp(t.from.x, ev.x, e), lerp(t.from.y, gy + 0.2, e), lerp(t.from.z, ev.z, e));
      if (thrown.arc > 0) out.y += lob(k, 0.6 + thrown.arc * Math.hypot(ev.x - t.from.x, ev.z - t.from.z));
    };
    at(u, pos); at(Math.max(0, u - 0.03), prev);
    dir.subVectors(pos, prev);
    if (dir.lengthSq() < 1e-8) dir.set(0, -1, 0); else dir.normalize();
    t.trail += dt * (what === 'meteor' ? 70 : 26);
    while (t.trail >= 1) {
      t.trail--;
      stage.particles.burst(what === 'meteor' ? METEOR_TRAIL : what === 'rock' ? ROCK_TRAIL : FUSE_SMOKE, stage.aim(pos.x, pos.y, pos.z), rng);
      if (what === 'keg') stage.particles.burst(FUSE_SPARK, stage.aim(pos.x, pos.y, pos.z), rng);
    }
    axis.set(0.7, 0.3, 0.6).normalize();
    q.setFromAxisAngle(axis, time * 9 + ev.id);
    if (what === 'rock') {
      stage.solids.put('chunk', pos.x, pos.y, pos.z, q, 1.55, 1.45, 1.55, SLAG, 0.9, 0);
      // Ember in its cracks, so it stays visible against the scorched hills.
      stage.solids.put('chunk', pos.x, pos.y, pos.z, q, 1.62, 0.5, 0.5, EMBER, 1.6, 1);
      return;
    }
    if (what === 'keg') {
      stage.solids.put('keg', pos.x, pos.y, pos.z, q, 0.78, 0.78, 0.78, LEAF, 1.6, 0);
      // The fuse sits on the lid, so its light swings round with the tumbling.
      dir.set(0, 0, 0.46).applyQuaternion(q).add(pos);
      stage.glyphs.put(Glyph.glint, dir.x, dir.y, dir.z, 0.9 + 0.3 * Math.sin(time * 61), 0.9, time * 7, FIRE, 0.2, 0, 1, 0.8, 0);
      stage.glyphs.put(Glyph.halo, dir.x, dir.y, dir.z, 1.7, 1.7, 0, FIRE, 1, 0, 0.4, 0.8, 0);
      return;
    }
    stage.solids.put('chunk', pos.x, pos.y, pos.z, q, 0.85, 0.85, 0.85, OBSIDIAN, 1.4, 0);
    q.setFromUnitVectors(FWD, dir);
    stage.solids.put('flame', pos.x + dir.x * 0.2, pos.y + dir.y * 0.2, pos.z + dir.z * 0.2, q, 1.15, 1.15, 2.6, EMBER, 1.6, 1);
    stage.solids.put('flame', pos.x + dir.x * 0.35, pos.y + dir.y * 0.35, pos.z + dir.z * 0.35, q, 0.7, 0.7, 1.8, EMBER, 0.4, 1);
    const len = 4.5;
    stage.glyphs.line(Glyph.streak, pos.x - dir.x * len, pos.y - dir.y * len, pos.z - dir.z * len, dir.x * len, dir.y * len, dir.z * len, 1.1, EMBER, 0.8, 0, 0.8, 0.5, ev.id);
    stage.glyphs.put(Glyph.halo, pos.x, pos.y, pos.z, 2.6, 2.6, 0, EMBER, 1, 0, 0.35, 0.8, 0);
  };

  /** Water boiling, bones working their way up: the ground says what is coming before it comes. */
  const stir = (t: Track, brew: NonNullable<AbilityFx['brew']>, now: number, dt: number): void => {
    const { ev } = t.w, u = telegraphProgress(now, ev.start, ev.end);
    t.stirred += dt * lerp(brew.rate[0], brew.rate[1], u);
    while (t.stirred >= 1) { t.stirred--; stage.particles.burst(brew.spec, stage.aim(ev.x, ctx.groundHeight(ev.x, ev.z), ev.z), rng); }
  };

  return {
    add(w) {
      const slot = stage.decals.claim(true), { ev } = w;
      const patch = shapePatch(ev.shape, 0.3), [style, p0, p1] = shapeParams(ev.shape);
      if (slot >= 0) stage.decals.settle(slot, ev.x, ev.z, ev.yaw, patch.halfX, patch.halfZ, patch.offZ);
      tracks.push({ w, slot, style, p0, p1, fx: fxFor(ev.abil), from: new THREE.Vector3(), thrown: false, trail: 0, stirred: 0 });
    },
    drawSpent() {
      const now = ctx.state.serverNow();
      for (let i = tracks.length - 1; i >= 0; i--) {
        const t = tracks[i]!, { w } = t;
        const over = w.state === 'warn' ? -1 : now - w.at;
        if (over > (w.state === 'landed' ? FLASH_MS + GONE_MS : GONE_MS) || !director.warnings.includes(w)) { stage.decals.release(t.slot); tracks.splice(i, 1); continue; }
        if (w.state === 'warn') continue;
        let flash = 0, gone = clamp01(over / GONE_MS);
        if (w.state === 'landed') { flash = (1 - clamp01(over / FLASH_MS)) * (ctx.settings.reduceFlashing ? 0.35 : 1); gone = clamp01((over - FLASH_MS * 0.5) / GONE_MS); }
        stage.decals.put(t.slot, t.style, t.p0, t.p1, 0, EMBER, 0, telegraphProgress(w.at, w.ev.start, w.ev.end), gone, flash, 1, 0, 0);
      }
    },
    update(dt, time) {
      const now = ctx.state.serverNow();
      for (const t of tracks) {
        const { ev } = t.w;
        if (t.w.state !== 'warn') continue;
        // Visible from its first frame, solid within 90 ms: a warning must never sneak in.
        const alpha = Math.max(0.55, clamp01((now - t.w.start) / APPEAR_MS));
        stage.decals.put(t.slot, t.style, t.p0, t.p1, 0, EMBER, 0, telegraphProgress(now, ev.start, ev.end), 0, 0, alpha, 0, 0);
        if (t.fx?.thrown) fall(t, t.fx.thrown, now, dt, time);
        if (t.fx?.brew) stir(t, t.fx.brew, now, dt);
      }
    },
    clear() { for (const t of tracks) stage.decals.release(t.slot); tracks.length = 0; },
  };
}
const SLAG = RAMP_ID.slag, OBSIDIAN = RAMP_ID.obsidian, EMBER = RAMP_ID.ember, LEAF = RAMP_ID.leaf, FIRE = RAMP_ID.fire;
