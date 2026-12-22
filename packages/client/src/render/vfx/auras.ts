import * as THREE from 'three';
import { AURAS, type MobAffix, type Rng, type WireAura } from '@frontier/shared';
import type { ClientEntity, GameContext } from '../../contracts.ts';
import { ArcStyle } from './core/arcs.ts';
import { clamp01, outBack } from './core/ease.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import { DRIPS } from './data/auras.ts';
import type { Place } from './place.ts';

/**
 * Loops that say "this is on them" for as long as it is. Read from state every frame, so they
 * survive reconnects and never outlive the aura. Quiet by design: a glance should find them, a
 * fight should not be made of them.
 */
export interface AuraLoops { update(dt: number, time: number): void }

const FWD = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);
const RANGE_SQ = 38 * 38;

export function createAuraLoops(ctx: GameContext, fx: Stage, place: Place, rng: Rng): AuraLoops {
  const q = new THREE.Quaternion(), dir = new THREE.Vector3(), head = new THREE.Vector3(), basis = new THREE.Matrix4();
  /** Fractional particles owed, per entity and drip. Cleared when nobody has auras. */
  const owed = new Map<number, Float32Array>();
  const first = new Map<string, number>();
  let drips = 0;
  for (const id of Object.keys(DRIPS)) { first.set(id, drips); drips += DRIPS[id]!.length; }

  const drip = (e: ClientEntity, id: string, dt: number): void => {
    const list = DRIPS[id];
    if (!list) return;
    let acc = owed.get(e.id);
    if (!acc) { acc = new Float32Array(drips); owed.set(e.id, acc); }
    for (let i = 0; i < list.length; i++) {
      const d = list[i]!, k = first.get(id)! + i;
      acc[k] = acc[k]! + d.rate * dt;
      while (acc[k]! >= 1) {
        acc[k] = acc[k]! - 1;
        const p = fx.aim(e.x, e.y, e.z);
        p.height = place.height(e); p.radius = Math.max(0.35, place.radius(e)); p.scale = d.spec.orbit ? Math.max(1, p.radius * 1.6) : 1;
        if (d.spec.follow) p.frame = fx.frames.acquire(e.id, 'feet');
        fx.particles.burst(d.spec, p, rng);
      }
    }
  };

  /** How much of a binding stands: springs up, lets go at the end. */
  const grip = (a: WireAura, now: number): number => outBack(clamp01((a.dur > 0 ? now - (a.end - a.dur) : 1000) / 200)) * clamp01((a.end - now) / 260);

  /** A web on the ground with the feet stuck in the middle of it, and strands up the shins. */
  const webFeet = (e: ClientEntity, a: WireAura, now: number): void => {
    const s = Math.max(0.85, place.radius(e) * 1.8), g = grip(a, now);
    for (let i = 0; i < 8; i++) {
      const t = i * 0.7854 + e.id, r = (0.98 + 0.14 * (i % 3)) * s * g, sx = Math.sin(t), sz = Math.cos(t);
      // Spokes lie on the ground; every other one leaves it for the leg.
      const up = i % 2 ? 0.5 * s : 0.02;
      dir.set(-sx * r * 0.86, up, -sz * r * 0.86); const l = dir.length(); dir.divideScalar(l || 1);
      q.setFromUnitVectors(FWD, dir);
      fx.solids.put('shard', e.x + sx * r * 0.57, e.y + 0.04 + up * 0.5, e.z + sz * r * 0.57, q, 0.035 * s, 0.035 * s, l * 1.05, SILK, 0.3, 0.25);
    }
    q.identity();
    for (let i = 0; i < 3; i++) fx.arcs.put(e.x, e.y + 0.05, e.z, q, (0.36 + 0.24 * i) * s * g, 0.034 * s, 0, Math.PI * 2, SILK, 0.7, 0, 0, ArcStyle.ring, e.id + i);
    // The wad round the ankles.
    fx.solids.put('puff', e.x, e.y + 0.1, e.z, q, 0.62 * s * g, 0.36 * s * g, 0.62 * s * g, SILK, 1.1, 0);
  };

  /** Four hands out of the ground, closed round the ankles. They pull: up and down, never together. */
  const deadHands = (e: ClientEntity, a: WireAura, time: number, now: number): void => {
    const s = Math.max(0.85, place.radius(e) * 1.8), g = grip(a, now);
    for (let i = 0; i < 4; i++) {
      const t = i * 1.5708 + 0.5 + e.id, sx = Math.sin(t), sz = Math.cos(t), r = 0.5 * s, tug = 0.05 * Math.sin(time * 7 + i * 2.1);
      dir.set(-sx * 0.35, 1, -sz * 0.35).normalize(); q.setFromUnitVectors(FWD, dir);
      const wx = e.x + sx * r, wy = e.y - 0.16 * s + tug, wz = e.z + sz * r, h = 0.5 * s * g;
      fx.solids.put('crystal', wx, wy, wz, q, 0.11 * s, 0.11 * s, h, BONE, 1.3, 0);
      const kx = wx + dir.x * h * 0.86, ky = wy + dir.y * h * 0.86, kz = wz + dir.z * h * 0.86;
      for (let f = -1; f <= 1; f++) {
        // Fingers bend inward from the wrist, spread sideways.
        dir.set(-sx * 0.8 + sz * f * 0.42, 0.42, -sz * 0.8 - sx * f * 0.42).normalize(); q.setFromUnitVectors(FWD, dir);
        const l = (0.3 - Math.abs(f) * 0.05) * s * g;
        fx.solids.put('shard', kx + dir.x * l * 0.45, ky + dir.y * l * 0.45, kz + dir.z * l * 0.45, q, 0.065 * s, 0.065 * s, l, BONE, 0.7, 0.05);
      }
    }
  };

  /** Pips circling a dazed head: the same five points the bash threw out. */
  const pips = (e: ClientEntity, a: WireAura, time: number, now: number, strong: boolean): void => {
    if (!place.anchor(e.id, 'head', head)) return;
    const s = Math.max(1, place.radius(e) * 1.3), n = strong ? 5 : 3, r = 0.58 * s;
    const age = a.dur > 0 ? now - (a.end - a.dur) : 1000, grow = outBack(clamp01(age / 180)) * clamp01((a.end - now) / 140);
    for (let i = 0; i < n; i++) {
      const t = time * 4.4 + (i / n) * Math.PI * 2, bob = Math.sin(time * 4.4 * 2 + i * 2) * 0.05;
      dir.set(Math.sin(t) * 0.35, 1, Math.cos(t) * 0.35).normalize();
      q.setFromUnitVectors(FWD, dir);
      const k = (strong ? 0.25 : 0.15) * s * grow;
      fx.solids.put('shard', head.x + Math.sin(t) * r, head.y + 0.42 * s + bob, head.z + Math.cos(t) * r, q, k, k, k * 1.35, strong ? GOLD : ASH, strong ? 1 : 0.4, strong ? 0.7 : 0);
    }
    if (strong) { q.identity(); fx.arcs.put(head.x, head.y + 0.42 * s, head.z, q, r * 1.04 * grow, 0.035, time * 4.4 - 2.4, time * 4.4 + 2.4, GOLD, 1, 0, 0, ArcStyle.crescent, 0); }
  };

  /** Ice grown round the ankles, with the body as the only thing keeping it standing. */
  const frostFeet = (e: ClientEntity, a: WireAura, now: number): void => {
    const s = Math.max(0.8, place.radius(e) * 1.7), grow = grip(a, now);
    for (let i = 0; i < 7; i++) {
      const t = i * 0.8976 + e.id, h = (0.3 + 0.24 * ((i * 37) % 5) * 0.25) * s * grow, r = (0.36 + 0.1 * (i % 2)) * s;
      dir.set(Math.sin(t) * 0.55, 1, Math.cos(t) * 0.55).normalize();
      q.setFromUnitVectors(FWD, dir);
      fx.solids.put('crystal', e.x + Math.sin(t) * r, e.y - 0.04, e.z + Math.cos(t) * r, q, 0.17 * s, 0.17 * s, h, FROST, 0.3 + (i % 3) * 0.4, 0.15);
    }
  };

  /** Kite plates hanging in the air round a body. */
  const plates = (e: ClientEntity, n: number, turn: number, r: number, w: number, h: number, ramp: number, stage: number, glow: number): void => {
    for (let i = 0; i < n; i++) {
      const t = turn + (i * Math.PI * 2) / n, s = Math.sin(t), c = Math.cos(t);
      basis.makeBasis(dir.set(-c, 0, s), head.set(s, 0, c), UP);
      q.setFromRotationMatrix(basis);
      fx.solids.put('shard', e.x + s * r, e.y + 0.95 + Math.sin(turn * 2 + i * 2) * 0.06, e.z + c * r, q, w, w * 0.18, h, ramp, stage, glow);
    }
  };

  /** Three of the stance's plates stay, small and slow: solid enough to notice, thin enough to forget. */
  const stance = (e: ClientEntity, time: number): void => plates(e, 3, time * 0.8, 0.86, 0.27, 0.48, BRASS, 0.9, 0.1);

  /** The tonic grows three slabs of bark that follow at the shoulder. Ten minutes long, so nearly still. */
  const bark = (e: ClientEntity, time: number): void => plates(e, 3, time * 0.35, 0.74, 0.3, 0.42, LEAF, 2.1, 0);

  /** Safeguard after a respawn: a loose cage of light that thins out as it runs down. */
  const safeguard = (e: ClientEntity, a: WireAura, time: number, now: number): void => {
    const left = clamp01((a.end - now) / 400);
    plates(e, 5, time * 1.3, 1.0, 0.34 * left, 1.5 * left, HOLY, 1, 0.8);
  };

  return {
    update(dt, time) {
      const now = ctx.state.serverNow(), me = ctx.state.me;
      let any = false;
      for (const e of ctx.state.entities.values()) {
        if (e.kind === 'enemy') {
          // The paint holds at any distance and on corpses; only the sparks below have a range.
          const affix = (e.meta.affix ?? null) as MobAffix | null;
          let roused = false;
          if (affix === 'frenzied') for (const a of e.auras) if (a.id === 'frenzy') roused = true;
          e.view?.setAffix?.(affix, roused);
        }
        if (e.auras.length === 0 || e.state === 'dead') continue;
        if (me && (e.x - me.x) ** 2 + (e.z - me.z) ** 2 > RANGE_SQ) continue;
        any = true;
        for (const a of e.auras) {
          if (a.dur > 0 && a.end < now) continue;
          if (AURAS[a.id]?.stun) pips(e, a, time, now, true);
          else if (a.id === 'brute_daze') pips(e, a, time, now, false);
          else if (a.id === 'defensive_stance') stance(e, time);
          else if (a.id === 'spawn_shield') safeguard(e, a, time, now);
          else if (a.id === 'frost_nova') frostFeet(e, a, now);
          else if (a.id === 'webbed') webFeet(e, a, now);
          else if (a.id === 'grasped') deadHands(e, a, time, now);
          else if (a.id === 'barkskin') bark(e, time);
          drip(e, a.id, dt);
        }
      }
      if (!any && owed.size > 0) owed.clear();
    },
  };
}
const GOLD = RAMP_ID.gold, FROST = RAMP_ID.frost, BRASS = RAMP_ID.brass, HOLY = RAMP_ID.holy, ASH = RAMP_ID.ash, SILK = RAMP_ID.silk, BONE = RAMP_ID.bone, LEAF = RAMP_ID.leaf;
