import * as THREE from 'three';
import { CORPSE_MS, type Rng } from '@frontier/shared';
import type { ClientEntity, GameContext } from '../../contracts.ts';
import { clamp01, smooth } from './core/ease.ts';
import { Glyph } from './core/glyphs.ts';
import type { BurstSpec } from './core/particles.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import { PASSING, passingOf } from './data/flesh.ts';
import { CRUMBLE } from './data/world.ts';
import type { Place } from './place.ts';

/** What happens to the fallen: the loot beam, and the last second in which a corpse turns to ash, or soil. */
export interface Bodies {
  died(id: number): void;
  update(dt: number, time: number): void;
  clear(): void;
}

const CRUMBLE_MS = 1100, RANGE_SQ = 45 * 45;
const SPARKLE: BurstSpec = { shape: 'shard', n: 1, ramp: 'gold', stage: [0, 2], glow: 1, life: [700, 1100], size: [0.05, 0.09], long: 1.8, curve: 'soft', from: { k: 'disc', r: 0.45, y: 0.15 }, up: [0.9, 2], drag: 0.4 };

interface Fallen { id: number; at: number; crumbling: boolean; x: number; z: number; radius: number; def: string; view: ClientEntity['view'] }

export function createBodies(ctx: GameContext, stage: Stage, place: Place, rng: Rng): Bodies {
  const fallen = new Map<number, Fallen>();
  const q = new THREE.Quaternion(), tip = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  tip.setFromUnitVectors(new THREE.Vector3(0, 0, 1), UP);
  let owed = 0;

  const crumble = (f: Fallen): void => {
    const p = stage.aim(f.x, ctx.groundHeight(f.x, f.z), f.z);
    p.scale = Math.max(0.6, f.radius * 1.5); p.amount = Math.min(1.8, 0.6 + f.radius);
    const kind = passingOf(f.def);
    stage.play(kind === 'ember' ? CRUMBLE : PASSING[kind], p);
  };

  const beam = (e: ClientEntity, dt: number, time: number): void => {
    const g = ctx.groundHeight(e.x, e.z), breathe = 0.5 + 0.5 * Math.sin(time * 2.1 + e.id);
    stage.glyphs.line(Glyph.shaft, e.x, g, e.z, 0, 3.6 + breathe * 0.4, 0, 0.8, GOLD, 1.2, 0.05, 0.75 + 0.15 * breathe, 0.25, e.id);
    q.setFromAxisAngle(UP, time * 1.8 + e.id).multiply(tip);
    const y = g + 1.05 + breathe * 0.12;
    stage.solids.put('shard', e.x, y, e.z, q, 0.3, 0.3, 0.5, GOLD, 1, 0.6);
    stage.glyphs.put(Glyph.glint, e.x, y, e.z, 1.1 + breathe * 0.5, 1.1 + breathe * 0.5, 0, GOLD, 0.6, 0, 0.9, 0.3, 0);
    owed += dt * 5;
    while (owed >= 1) { owed--; stage.particles.burst(SPARKLE, stage.aim(e.x, e.y, e.z), rng); }
  };

  return {
    died(id) {
      const e = place.entity(id);
      if (!e || e.kind !== 'enemy') return;
      fallen.set(id, { id, at: ctx.state.serverNow(), crumbling: false, x: e.x, z: e.z, radius: place.radius(e), def: e.def, view: e.view });
    },
    update(dt, time) {
      const now = ctx.state.serverNow(), me = ctx.state.me;
      for (const e of ctx.state.entities.values()) {
        if (e.state === 'dead' && e.lootable && (!me || (e.x - me.x) ** 2 + (e.z - me.z) ** 2 < RANGE_SQ)) beam(e, dt, time);
      }
      for (const f of fallen.values()) {
        const e = ctx.state.entities.get(f.id);
        if (!e) {
          // Taken away before its time (looted, zone reset): cover the disappearance.
          if (!f.crumbling && (!me || (f.x - me.x) ** 2 + (f.z - me.z) ** 2 < RANGE_SQ)) crumble(f);
          fallen.delete(f.id);
          continue;
        }
        f.view = e.view ?? f.view;
        if (e.state !== 'dead') { f.view?.object.scale.setScalar(1); fallen.delete(f.id); continue; }
        f.x = e.x; f.z = e.z;
        const t = clamp01((now - f.at - (CORPSE_MS - CRUMBLE_MS)) / CRUMBLE_MS);
        if (t <= 0) continue;
        if (!f.crumbling) { f.crumbling = true; crumble(f); }
        const s = 1 - smooth(t);
        f.view?.object.scale.set(0.55 + 0.45 * s, Math.max(0.01, s), 0.55 + 0.45 * s);
      }
    },
    clear() { for (const f of fallen.values()) f.view?.object.scale.setScalar(1); fallen.clear(); },
  };
}
const GOLD = RAMP_ID.gold;
