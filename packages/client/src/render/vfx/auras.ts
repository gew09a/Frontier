import * as THREE from 'three';
import { AURAS, type MobAffix, type Rng, type WireAura } from '@frontier/shared';
import type { ClientEntity, GameContext } from '../../contracts.ts';
import { ArcStyle } from './core/arcs.ts';
import { clamp01, outBack } from './core/ease.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import { DRIPS as FIRST_DRIPS, type Drip } from './data/auras.ts';
import { ORBITERS, SKILL_DRIPS, WALLS, type Orbiter, type Wall } from './data/skills/auras.ts';
import { MARK_SIGNS, type MarkSign } from './data/skills/marks.ts';
import type { Place } from './place.ts';

/**
 * Loops that say "this is on them" for as long as it is. Read from state every frame, so they
 * survive reconnects and never outlive the aura. Quiet by design: a glance should find them, a
 * fight should not be made of them.
 */
export interface AuraLoops { update(dt: number, time: number): void }

const FWD = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);
const RANGE_SQ = 38 * 38;
const DRIPS: Readonly<Record<string, readonly Drip[]>> = { ...FIRST_DRIPS, ...SKILL_DRIPS };

export function createAuraLoops(ctx: GameContext, fx: Stage, place: Place, rng: Rng): AuraLoops {
  const q = new THREE.Quaternion(), dir = new THREE.Vector3(), head = new THREE.Vector3(), basis = new THREE.Matrix4();
  /** Fractional particles owed, per entity and drip. Cleared when nobody has auras. */
  const owed = new Map<number, Float32Array>();
  const first = new Map<string, number>(), told = new Map<string, readonly MarkSign[]>();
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

  /** What is marked on his gear shows on him, whatever else goes on. */
  const signs = (e: ClientEntity, marks: string, dt: number): void => {
    let l = told.get(marks);
    if (!l) told.set(marks, l = marks.split(' ').flatMap((m) => (MARK_SIGNS[m] ? [MARK_SIGNS[m]!] : [])));
    // No more of them than there would be in a second; the dice are thrown for each, so nothing has to be remembered about anybody.
    for (const s of l) if (rng() < s.rate * dt && place.anchor(e.id, s.at, head)) { const p = fx.aim(head.x, head.y, head.z); p.height = 1; p.radius = 0.35; p.scale = 1; fx.particles.burst(s.spec, p, rng); }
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

  /** What swallows blows for them stands round them, and is gone when it is used up. */
  const wall = (e: ClientEntity, w: Wall, a: WireAura, time: number, now: number): void => {
    const g = grip(a, now), k = Math.max(1, place.radius(e) * 1.6);
    plates(e, w.n, time * w.turn * Math.PI * 2 + e.id, w.r * k, w.w * g, w.h * g, RAMP_ID[w.ramp], w.stage, w.glow);
  };

  /** Something ready to be used, going round them until it is. */
  const orbit = (e: ClientEntity, o: Orbiter, a: WireAura, time: number, now: number): void => {
    const n = o.n ?? a.n, g = grip(a, now);
    for (let i = 0; i < n; i++) {
      const t = (time * o.turn + i / n) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
      dir.set(c * 0.5 * Math.sign(o.turn), 1, -s * 0.5 * Math.sign(o.turn)).normalize();
      q.setFromUnitVectors(FWD, dir);
      fx.solids.put(o.shape, e.x + s * o.r, e.y + o.y + Math.sin(time * 3 + i * 2) * 0.07, e.z + c * o.r, q, o.size * g, o.size * g, o.size * o.long * g, RAMP_ID[o.ramp], o.stage + 0.3 * Math.sin(time * 9 + i), o.glow);
    }
  };

  /** Pointed out to everybody: an arrowhead over the head. */
  const mark = (e: ClientEntity, a: WireAura, time: number, now: number): void => {
    if (!place.anchor(e.id, 'head', head)) return;
    const s = Math.max(1, place.radius(e) * 1.3) * grip(a, now), y = head.y + 0.95 * s + Math.sin(time * 4) * 0.07;
    q.setFromUnitVectors(FWD, dir.set(0, -1, 0));
    fx.solids.put('shard', head.x, y, head.z, q, 0.34 * s, 0.34 * s, 0.72 * s, RAMP_ID.rage, 0.7, 0.7);
    q.identity();
    fx.arcs.put(head.x, y + 0.16 * s, head.z, q, 0.52 * s, 0.08 * s, time * 2.4, time * 2.4 + 4.6, RAMP_ID.rage, 0.7, 0, 0, ArcStyle.crescent, 0);
  };

  /** Iron teeth, closed round a leg. */
  const jaws = (e: ClientEntity, a: WireAura, now: number): void => {
    const s = Math.max(0.85, place.radius(e) * 1.7), g = grip(a, now);
    for (let i = 0; i < 10; i++) {
      const t = i * 0.6283 + 0.3 + e.id, sx = Math.sin(t), sz = Math.cos(t);
      dir.set(-sx * 0.75, 1, -sz * 0.75).normalize(); q.setFromUnitVectors(FWD, dir);
      fx.solids.put('crystal', e.x + sx * 0.46 * s, e.y + 0.03, e.z + sz * 0.46 * s, q, 0.13 * s, 0.13 * s, 0.62 * s * g, STEEL, 1.4 + (i % 2) * 0.5, 0.05);
    }
    q.identity();
    fx.arcs.put(e.x, e.y + 0.07, e.z, q, 0.52 * s, 0.09 * s, 0, Math.PI * 2, STEEL, 2.4, 0, 0, ArcStyle.ring, 1);
  };

  /** An arrow through the foot. */
  const nailed = (e: ClientEntity, a: WireAura): void => {
    const s = Math.max(1, place.radius(e) * 1.4), t = e.id * 1.7 + a.src;
    dir.set(Math.sin(t) * 0.45, -1, Math.cos(t) * 0.45).normalize(); q.setFromUnitVectors(FWD, dir);
    fx.solids.put('arrow', e.x + dir.x * 0.35 * s, e.y - 0.16, e.z + dir.z * 0.35 * s, q, 1.6 * s, 1.6 * s, 1.6 * s, LEAF, 0.6, 0.1);
  };

  /** Ice up to the chin. */
  const frozen = (e: ClientEntity, a: WireAura, now: number): void => {
    const s = Math.max(0.85, place.radius(e) * 1.7), g = grip(a, now), h = place.height(e);
    for (let i = 0; i < 11; i++) {
      const t = i * 2.39996 + e.id, up = ((i * 7) % 11) / 11, r = (0.52 - 0.2 * up) * s;
      dir.set(Math.sin(t) * 0.4, 1, Math.cos(t) * 0.4).normalize(); q.setFromUnitVectors(FWD, dir);
      fx.solids.put('crystal', e.x + Math.sin(t) * r, e.y - 0.05 + up * h * 0.55, e.z + Math.cos(t) * r, q, 0.4 * s, 0.4 * s, (0.95 + 0.42 * (i % 3)) * s * g, FROST, 0.2 + (i % 3) * 0.45, 0.2);
    }
  };

  /** Moons that turn slowly round a sleeping head. */
  const asleep = (e: ClientEntity, a: WireAura, time: number, now: number): void => {
    if (!place.anchor(e.id, 'head', head)) return;
    const s = Math.max(1, place.radius(e) * 1.3), g = grip(a, now);
    q.identity();
    for (let i = 0; i < 3; i++) { const t = time * 0.9 + i * 2.0944; fx.arcs.put(head.x + Math.sin(t) * 0.55 * s, head.y + 0.5 * s + 0.07 * Math.sin(time * 1.6 + i), head.z + Math.cos(t) * 0.55 * s, q, 0.36 * s * g, 0.19 * s * g, t, t + 3.6, RAMP_ID.arcane, 0.4 + 0.5 * i, 0, 0, ArcStyle.crescent, i); }
  };

  /** Steel going round so fast that there is only its track. */
  const storm = (e: ClientEntity, a: WireAura, time: number, now: number): void => {
    const g = grip(a, now), turn = -time * 13;
    q.identity();
    for (let i = 0; i < 3; i++) {
      const t = turn + i * 2.0944, r = (5.2 - i * 1.25) * g;
      fx.arcs.put(e.x, e.y + 0.85 + i * 0.22, e.z, q, r, 1.1 - i * 0.2, t, t + 1.5, i === 1 ? RAMP_ID.rage : STEEL, 0.5 + 0.3 * i, 0.12, 0.12, ArcStyle.slash, i);
    }
  };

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
        const marks = e.kind === 'player' && e.state !== 'dead' ? e.net.gear?.marks : undefined;
        if ((e.auras.length === 0 && !marks) || e.state === 'dead') continue;
        if (me && (e.x - me.x) ** 2 + (e.z - me.z) ** 2 > RANGE_SQ) continue;
        if (marks) signs(e, marks, dt);
        if (e.auras.length > 0) any = true;
        for (const a of e.auras) {
          if (a.dur > 0 && a.end < now) continue;
          const w = WALLS[a.id], o = w ? undefined : ORBITERS[a.id];
          if (w) wall(e, w, a, time, now);
          else if (o) orbit(e, o, a, time, now);
          else if (a.id === 'stillness') frozen(e, a, now);
          else if (a.id === 'lulled') asleep(e, a, time, now);
          else if (AURAS[a.id]?.stun) pips(e, a, time, now, true);
          else if (a.id === 'marked') mark(e, a, time, now);
          else if (a.id === 'jawed') jaws(e, a, now);
          else if (a.id === 'pinned') nailed(e, a);
          else if (a.id === 'eye_of_storm') storm(e, a, time, now);
          else if (a.id === 'ringing_ears') pips(e, a, time, now, false);
          else if (a.id === 'brute_daze') pips(e, a, time, now, false);
          else if (a.id === 'defensive_stance') stance(e, time);
          else if (a.id === 'spawn_shield') safeguard(e, a, time, now);
          else if (a.id === 'frost_nova' || a.id === 'rimed' || a.id === 'chilled' || a.id === 'needled') frostFeet(e, a, now);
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
const GOLD = RAMP_ID.gold, FROST = RAMP_ID.frost, BRASS = RAMP_ID.brass, HOLY = RAMP_ID.holy, ASH = RAMP_ID.ash, SILK = RAMP_ID.silk, BONE = RAMP_ID.bone, LEAF = RAMP_ID.leaf, STEEL = RAMP_ID.steel;
