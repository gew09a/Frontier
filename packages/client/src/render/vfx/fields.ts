import * as THREE from 'three';
import type { GameEvent, Rng } from '@frontier/shared';
import type { GameContext } from '../../contracts.ts';
import { ArcStyle } from './core/arcs.ts';
import { DecalStyle } from './core/decals.ts';
import { clamp01, outBack } from './core/ease.ts';
import { Glyph } from './core/glyphs.ts';
import type { BurstSpec } from './core/particles.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import { FIELD_FX, type FieldFx } from './data/skills/fields.ts';

/** Ground that burns, freezes, heals or bites, for as long as it lies there. Known from its event alone, so it needs no entity. */
export interface FieldMarks { update(dt: number, time: number): void; clear(): void; dispose(): void }

type FieldEvent = Extract<GameEvent, { e: 'field' }>;
interface Live { ev: FieldEvent; fx: FieldFx; y: number; mark: number; edge: number; /** Laid by a player I am fighting: a red rim says so, whatever it is. */ theirs: boolean; owed: number[]; beats: number; stir: BurstSpec[]; gone: number }
const GONE_MS = 260, OPEN_MS = 240;
const FWD = new THREE.Vector3(0, 0, 1);

/** Recipes are written for a radius of one; talents make fields wider. */
const spread = (s: BurstSpec, r: number): BurstSpec => ({
  ...s,
  ...(s.from && 'r' in s.from ? { from: { ...s.from, r: s.from.r * r } } : {}),
  ...(s.orbit ? { orbit: { ...s.orbit, r: [s.orbit.r[0] * r, s.orbit.r[1] * r] as const } } : {}),
});

export function createFields(ctx: GameContext, stage: Stage, rng: Rng): FieldMarks {
  const live: Live[] = [], q = new THREE.Quaternion(), dir = new THREE.Vector3(), tilt = new THREE.Euler();
  const drop = (i: number): void => { const f = live[i]!; stage.decals.release(f.mark); stage.decals.release(f.edge); live.splice(i, 1); };

  const patch = (ev: FieldEvent): number => { const s = stage.decals.claim(); if (s >= 0) stage.decals.settle(s, ev.x, ev.z, ev.id, ev.r + 0.3, ev.r + 0.3, 0); return s; };
  const offs = [
    ctx.bus.on('field', (ev) => {
      const fx = FIELD_FX[ev.field];
      if (!fx) return;
      const y = ctx.groundHeight(ev.x, ev.z), by = ctx.state.entities.get(ev.src), theirs = by?.kind === 'player' && by.hostile;
      live.push({ ev, fx, y, theirs, mark: patch(ev), edge: fx.edge || theirs ? patch(ev) : -1, owed: fx.stir.map(() => 0), beats: 1, stir: fx.stir.map((s) => spread(s.spec, ev.r)), gone: 0 });
      stage.play(fx.open, stage.aim(ev.x, y, ev.z));
    }),
    ctx.bus.on('fieldStop', (ev) => {
      const f = live.find((l) => l.ev.id === ev.id);
      if (!f || f.gone > 0) return;
      f.gone = ctx.state.serverNow();
      if (ev.sprung) stage.play(f.fx.close, stage.aim(f.ev.x, f.y, f.ev.z));
    }),
  ];

  const thing = (f: Live, up: number, time: number): void => {
    const { ev, y } = f, { x, z, r } = ev;
    if (f.fx.body === 'trap') {
      // Two half rings of teeth, open and flat, waiting.
      for (let i = 0; i < 12; i++) {
        const t = i * 0.5236 + ev.id, sx = Math.sin(t), sz = Math.cos(t);
        dir.set(sx * 0.9, 0.7, sz * 0.9).normalize(); q.setFromUnitVectors(FWD, dir);
        stage.solids.put('crystal', x + sx * 0.58, y + 0.05, z + sz * 0.58, q, 0.13, 0.13, 0.46 * up, RAMP_ID.steel, 1.2 + (i % 2) * 0.6, 0.05);
      }
      q.identity();
      stage.arcs.put(x, y + 0.06, z, q, 0.62, 0.13, 0, Math.PI * 2, RAMP_ID.steel, 2.6, 0, 0, ArcStyle.ring, 1);
      stage.solids.put('chunk', x, y + 0.05, z, q, 0.32, 0.12, 0.32, RAMP_ID.steel, 2.2, 0);
    } else if (f.fx.body === 'lantern') {
      const h = 1.35, flick = 0.9 + 0.1 * Math.sin(time * 7) * Math.sin(time * 4.3);
      q.setFromUnitVectors(FWD, dir.set(0, 1, 0));
      stage.solids.put('shard', x, y + h * 0.5 * up, z, q, 0.09, 0.09, h * up, RAMP_ID.leaf, 2, 0);
      stage.solids.put('crystal', x, y + h * up, z, q, 0.3 * up, 0.3 * up, 0.5 * up, RAMP_ID.gold, 0.3, 1);
      stage.solids.put('flame', x, y + (h + 0.12) * up, z, q, 0.24 * flick * up, 0.24 * flick * up, 0.5 * flick * up, RAMP_ID.fire, 0.2, 1);
      stage.glyphs.put(Glyph.halo, x, y + (h + 0.2) * up, z, 3.4 * flick * up, 3.4 * flick * up, 0, RAMP_ID.gold, 0.8, 0, 0.55, 0.8, ev.id);
    } else if (f.fx.body === 'moon') {
      // It comes down a hand's breadth a second, and nobody hears it.
      const gone = clamp01((ctx.state.serverNow() - ev.start) / 6000), h = 3.9 - 1.5 * gone, k = up * 1.5;
      q.setFromAxisAngle(dir.set(0.2, 1, 0.1).normalize(), time * 0.35);
      stage.solids.put('puff', x, y + h, z, q, k, k, k, RAMP_ID.frost, 0.9, 0.35);
      stage.glyphs.put(Glyph.halo, x, y + h, z, 5.6 * k * 0.8, 5.6 * k * 0.8, 0, RAMP_ID.frost, 0.7, 0, 0.6, 0.8, ev.id);
      q.setFromEuler(tilt.set(0.5, time * 0.6, 0.25)); stage.arcs.put(x, y + h, z, q, 1.75 * k * 0.7, 0.12, 0, Math.PI * 2, RAMP_ID.frost, 0.5, 0.1, 0, ArcStyle.ring, 1);
      for (let i = 0; i < 4; i++) { const t = time * 1.4 + i * 1.571; dir.set(Math.cos(t), -0.5, -Math.sin(t)).normalize(); q.setFromUnitVectors(FWD, dir); stage.solids.put('crystal', x + Math.sin(t) * 1.7 * up, y + h - 0.35, z + Math.cos(t) * 1.7 * up, q, 0.12 * up, 0.12 * up, 0.5 * up, RAMP_ID.frost, 0.3, 0.4); }
    } else if (f.fx.body === 'star') {
      const h = 3, k = up * (1 + 0.05 * Math.sin(time * 17));
      q.setFromAxisAngle(dir.set(0.3, 1, 0.1).normalize(), time * 1.7);
      // The hole itself is dark. What falls in is not.
      stage.solids.put('puff', x, y + h, z, q, 1.15 * k, 1.15 * k, 1.15 * k, RAMP_ID.arcane, 4, 0);
      stage.glyphs.put(Glyph.halo, x, y + h, z, 4 * k, 4 * k, 0, RAMP_ID.arcane, 0.9, 0, 0.7, 0.8, ev.id);
      for (let i = 0; i < 3; i++) { q.setFromEuler(tilt.set(0.35 + i * 0.5, time * (0.8 + i * 0.3), 0.2 * i)); stage.arcs.put(x, y + h, z, q, (1.1 + 0.42 * i) * k, 0.16, time * (5 - i), time * (5 - i) + 3.8, RAMP_ID.arcane, 0.3 + 0.6 * i, 0.1, 0, ArcStyle.crescent, i); }
    } else if (f.fx.body === 'thorns' || f.fx.body === 'ice') {
      const thorns = f.fx.body === 'thorns', n = thorns ? 34 : 18;
      for (let i = 0; i < n; i++) {
        const t = i * 2.39996 + ev.id, d = Math.sqrt((i + 0.5) / n) * r * 0.94, px = x + Math.sin(t) * d, pz = z + Math.cos(t) * d, lean = thorns ? 0.55 : 0.3, sway = thorns ? 0.06 * Math.sin(time * 2 + i) : 0;
        dir.set(Math.sin(t * 3.1) * lean + sway, 1, Math.cos(t * 3.1) * lean).normalize(); q.setFromUnitVectors(FWD, dir);
        const s = (thorns ? 1.15 : 0.7) + 0.6 * (((i * 7) % 5) / 5);
        stage.solids.put(thorns ? 'shard' : 'crystal', px, ctx.groundHeight(px, pz) + (thorns ? 0.36 * s : -0.05), pz, q, (thorns ? 0.15 : 0.22) * s, (thorns ? 0.15 : 0.22) * s, (thorns ? 1.3 : 0.9) * s * up, f.fx.ramp === 'nature' ? RAMP_ID.nature : RAMP_ID.frost, thorns ? 2.2 + (i % 3) * 0.6 : 0.4 + (i % 3) * 0.5, thorns ? 0 : 0.2);
      }
    }
  };

  return {
    update(dt, time) {
      const now = ctx.state.serverNow();
      for (let i = live.length - 1; i >= 0; i--) {
        const f = live[i]!, { ev, fx } = f;
        if (f.gone === 0 && now >= ev.end) { f.gone = ev.end; stage.play(fx.close, stage.aim(ev.x, f.y, ev.z)); }
        const out = f.gone > 0 ? clamp01((now - f.gone) / GONE_MS) : 0;
        if (out >= 1) { drop(i); continue; }
        const up = outBack(clamp01((now - ev.start) / OPEN_MS)) * (1 - out), open = clamp01((now - ev.start) / OPEN_MS), r = ev.r * (0.4 + 0.6 * open);
        if (f.mark >= 0) stage.decals.put(f.mark, DecalStyle[fx.mark.style], r, fx.mark.p1, now * 0.0003, RAMP_ID[fx.ramp], fx.mark.stage, 1, out, 0, fx.mark.alpha, ev.id % 97, fx.mark.add ?? 0);
        if (f.edge >= 0 && f.theirs) stage.decals.put(f.edge, DecalStyle.bless, r, 0.05, now * 0.0003, RAMP_ID.rage, 1.5, 1, out, 0, 0.95, 3, 0.1);
        else if (f.edge >= 0 && fx.edge) stage.decals.put(f.edge, DecalStyle.bless, r, 0.03, now * 0.0003, RAMP_ID[fx.edge.ramp], fx.edge.stage, 1, out, 0, 0.75, 3, 0.1);
        if (up > 0.02) thing(f, up, time);
        if (f.gone > 0) continue;
        for (let k = 0; k < fx.stir.length; k++) {
          f.owed[k] = f.owed[k]! + dt * fx.stir[k]!.rate;
          while (f.owed[k]! >= 1) { f.owed[k] = f.owed[k]! - 1; stage.particles.burst(f.stir[k]!, stage.aim(ev.x, f.y, ev.z), rng); }
        }
        if (fx.beat && now >= ev.start + f.beats * 1000) { f.beats++; stage.play(fx.beat, stage.aim(ev.x, f.y, ev.z)); }
      }
    },
    clear() { while (live.length) drop(live.length - 1); },
    dispose() { for (const off of offs) off(); },
  };
}
