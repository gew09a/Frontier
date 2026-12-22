import * as THREE from 'three';
import { AURAS, type MobAffix, type Rng, type WireAura } from '@frontier/shared';
import type { ClientEntity, GameContext } from '../../contracts.ts';
import { ArcStyle } from './core/arcs.ts';
import { clamp01, outBack } from './core/ease.ts';
import type { BurstSpec } from './core/particles.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import type { Place } from './place.ts';

/**
 * Loops that say "this is on them" for as long as it is. Read from state every frame, so they
 * survive reconnects and never outlive the aura. Quiet by design: a glance should find them, a
 * fight should not be made of them.
 */
export interface AuraLoops { update(dt: number, time: number): void }

const FWD = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);
const RANGE_SQ = 38 * 38;

interface Drip { rate: number; anchor: 'feet'; spec: BurstSpec }
const DRIPS: Readonly<Record<string, Drip>> = {
  poison_arrow: { rate: 8, anchor: 'feet', spec: { shape: 'puff', n: 1, ramp: 'nature', stage: [0.2, 3], glow: 0.3, life: [420, 700], size: [0.07, 0.14], from: { k: 'body' }, out: [0.1, 0.4], up: [0, 0.5], gravity: 11, bounce: 0, align: 'tumble' } },
  renewing_light: { rate: 7, anchor: 'feet', spec: { shape: 'shard', n: 1, ramp: 'holy', stage: [0.6, 3], glow: 1, life: [800, 1200], size: [0.065, 0.11], long: 1.8, curve: 'soft', orbit: { r: [0.75, 0.45], h: [0.1, 2], turns: [0.3, 0.5], ease: 'lin' }, follow: true } },
  champion_enrage: { rate: 24, anchor: 'feet', spec: { shape: 'flame', n: 1, ramp: 'ember', stage: [0.4, 3.6], glow: 1, life: [360, 640], size: [0.12, 0.27], long: 2, tipFirst: true, from: { k: 'body' }, out: [0.1, 0.4], up: [1.4, 3], drag: 0.8 } },
  frost_nova: { rate: 3, anchor: 'feet', spec: { shape: 'shard', n: 1, ramp: 'frost', stage: [0, 1.8], glow: 0.6, life: [500, 800], size: [0.035, 0.06], long: 1.6, curve: 'soft', from: { k: 'disc', r: 0.6, y: 0.2 }, up: [0.3, 0.9], drag: 0.6, align: 'tumble', spin: [2, 5] } },
  // Dungeon master affixes. A whole garrison wears them, so they stay thin; the paint does most of the telling.
  affix_swift: { rate: 11, anchor: 'feet', spec: { shape: 'shard', n: 1, ramp: 'frost', stage: [0, 0.8], glow: 1, life: [360, 560], size: [0.045, 0.07], long: 11, curve: 'soft', orbit: { r: [0.85, 0.7], h: [0.15, 1.7], turns: [0.35, 0.6], ease: 'lin' }, follow: true } },
  affix_burning: { rate: 8, anchor: 'feet', spec: { shape: 'flame', n: 1, ramp: 'fire', stage: [0.4, 3.4], glow: 1, life: [340, 600], size: [0.1, 0.22], long: 2, tipFirst: true, from: { k: 'body' }, out: [0.05, 0.3], up: [1.1, 2.4], drag: 0.8 } },
  affix_armored: { rate: 1.6, anchor: 'feet', spec: { shape: 'shard', n: 1, ramp: 'steel', stage: [0, 1.4], glow: 1, life: [240, 380], size: [0.05, 0.08], long: 1.4, curve: 'soft', from: { k: 'body' }, out: [0.3, 0.7] } },
  affix_frenzied: { rate: 2.5, anchor: 'feet', spec: { shape: 'shard', n: 1, ramp: 'rage', stage: [1, 3.2], glow: 0.9, life: [380, 620], size: [0.05, 0.09], long: 2.2, from: { k: 'body' }, out: [0.1, 0.4], up: [0.8, 1.8], drag: 0.8 } },
  frenzy: { rate: 15, anchor: 'feet', spec: { shape: 'flame', n: 1, ramp: 'rage', stage: [0.5, 3.4], glow: 1, life: [320, 560], size: [0.1, 0.2], long: 2.3, tipFirst: true, from: { k: 'body' }, out: [0.1, 0.5], up: [1.6, 3.2], drag: 0.8 } },
  searing: { rate: 6, anchor: 'feet', spec: { shape: 'flame', n: 1, ramp: 'fire', stage: [0.4, 3.4], glow: 1, life: [300, 520], size: [0.07, 0.14], long: 1.8, tipFirst: true, from: { k: 'body' }, out: [0.05, 0.3], up: [0.9, 2], drag: 0.8 } },
  crippling_ash: { rate: 7, anchor: 'feet', spec: { shape: 'puff', n: 1, ramp: 'soot', stage: [1.6, 3.6], life: [420, 700], size: [0.09, 0.18], curve: 'puff', orbit: { r: [0.7, 0.55], h: [0.12, 0.35], turns: [0.4, 0.8], ease: 'lin' }, align: 'tumble', spin: [1, 3], follow: true } },
};

export function createAuraLoops(ctx: GameContext, fx: Stage, place: Place, rng: Rng): AuraLoops {
  const q = new THREE.Quaternion(), dir = new THREE.Vector3(), head = new THREE.Vector3(), basis = new THREE.Matrix4();
  /** Fractional particles owed, per entity and aura. Cleared when nobody has auras. */
  const owed = new Map<number, Float32Array>();
  const dripKeys = Object.keys(DRIPS);

  const drip = (e: ClientEntity, id: string, dt: number): void => {
    const d = DRIPS[id];
    if (!d) return;
    let acc = owed.get(e.id);
    if (!acc) { acc = new Float32Array(dripKeys.length); owed.set(e.id, acc); }
    const k = dripKeys.indexOf(id);
    acc[k] = acc[k]! + d.rate * dt;
    while (acc[k]! >= 1) {
      acc[k] = acc[k]! - 1;
      const p = fx.aim(e.x, e.y, e.z);
      p.height = place.height(e); p.radius = Math.max(0.35, place.radius(e)); p.scale = d.spec.orbit ? Math.max(1, p.radius * 1.6) : 1;
      if (d.spec.follow) p.frame = fx.frames.acquire(e.id, d.anchor);
      fx.particles.burst(d.spec, p, rng);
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
    const s = Math.max(0.8, place.radius(e) * 1.7);
    const age = a.dur > 0 ? now - (a.end - a.dur) : 1000, grow = outBack(clamp01(age / 200)) * clamp01((a.end - now) / 260);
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
          if (a.id === 'frost_nova') frostFeet(e, a, now);
          drip(e, a.id, dt);
        }
      }
      if (!any && owed.size > 0) owed.clear();
    },
  };
}
const GOLD = RAMP_ID.gold, FROST = RAMP_ID.frost, BRASS = RAMP_ID.brass, HOLY = RAMP_ID.holy, ASH = RAMP_ID.ash;
