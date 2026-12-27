import * as THREE from 'three';
import type { Rng } from '@frontier/shared';
import { GATHER_BEATS, WORK_BEATS, WORK_REACH, materialOf, nodeById, nodesNear, type CraftNode, type MaterialDef } from '@frontier/shared/crafts';
import type { ClientEntity, GameContext } from '../../contracts.ts';
import { craftStore } from '../../game/craftStore.ts';
import { clamp01 } from './core/ease.ts';
import { RAMP_ID, type RampName } from './core/ramps.ts';
import type { Seq, Stage } from './core/stage.ts';

/**
 * Breaking ore, cutting wood, pulling nettles, taking hides, and the anvil: what flies when a blow lands, and what one has got
 * flying to one's hand. The blows are at fixed shares of the bar (shared/crafts/nodes.ts), the poses are made for the same ones,
 * and whoever listens (`local:beat`) hears them there: nothing here waits for the server.
 */
const SEEN_M2 = 48 * 48;
const grit = (ramp: RampName, n: number): Seq[number] => ({ k: 'burst', shape: 'chunk', n, ramp, stage: [0.4, 3], life: [420, 820], size: [0.035, 0.085], from: { k: 'ball', r: 0.1 }, out: [0.8, 2.6], up: [1.2, 3.2], gravity: 11, bounce: 0.3, align: 'tumble', spin: [8, 20] });
const sparks = (n: number, hot = 0): Seq[number] => ({ k: 'burst', shape: 'shard', n, ramp: 'fire', stage: [0, 2 - hot], glow: 1, life: [180, 460 + hot * 140], size: [0.012, 0.026], long: 5, stretch: 0.05, from: { k: 'point' }, out: [1.6, 4.4 + hot], up: [0.8, 3.6], gravity: 9, drag: 1, align: 'velocity' });
const puff = (ramp: RampName, n: number, size = 0.16): Seq[number] => ({ k: 'burst', shape: 'puff', n, ramp, stage: [0, 1.6], life: [420, 760], size: [size * 0.6, size], curve: 'puff', from: { k: 'ball', r: 0.12 }, out: [0.3, 0.9], up: [0.2, 0.8], drag: 2 });
const chips = (ramp: RampName, n: number, flat = 0.28): Seq[number] => ({ k: 'burst', shape: 'shard', n, ramp, stage: [0.2, 2.2], life: [460, 900], size: [0.05, 0.1], long: 1.6, flat, from: { k: 'ball', r: 0.08 }, out: [0.7, 2.5], up: [1.4, 3.6], gravity: 9, bounce: 0.2, align: 'tumble', spin: [8, 22] });
const flash = (size: number, ramp: RampName = 'fire'): Seq[number] => ({ k: 'glyph', glyph: 'glint', ramp, stage: [0, 1.2], ms: 130, size: [size * 0.5, size], ease: 'outQ', hold: 0.2 });
/** By what is worked on: an ordinary blow, and the last one. */
const BLOWS: Readonly<Record<string, readonly [Seq, Seq]>> = {
  bloom: [[sparks(5), grit('ember', 5), puff('dust', 3)], [sparks(12), grit('ember', 12), puff('dust', 7, 0.26), flash(0.7)]],
  candle_iron: [[sparks(8), grit('slag', 5), puff('soot', 3)], [sparks(18), grit('slag', 12), puff('soot', 7, 0.26), flash(0.9)]],
  ewe_iron: [[sparks(6), grit('bone', 6), puff('silk', 4)], [sparks(14), grit('bone', 13), puff('silk', 8, 0.28), flash(0.8)]],
  // What is not named here: any metal, and whatever grows.
  metal: [[sparks(7), grit('slag', 5), puff('dust', 3)], [sparks(16), grit('slag', 12), puff('dust', 7, 0.26), flash(0.85)]], fibre: [[chips('nature', 5, 0.1)], [chips('nature', 12, 0.1), puff('silk', 3, 0.08)]],
  timber: [[chips('leaf', 7), puff('dust', 2)], [chips('leaf', 16), grit('leaf', 5), puff('dust', 5, 0.22)]],
  nettle: [[chips('nature', 6, 0.1)], [chips('nature', 15, 0.1), puff('nature', 2, 0.14)]], heath_flax: [[chips('nature', 5, 0.1)], [chips('nature', 9, 0.1), chips('arcane', 6, 0.1)]], down_wool: [[puff('silk', 4, 0.07)], [puff('silk', 11, 0.09), chips('leaf', 3)]],
  hide: [[puff('bone', 2, 0.07)], [puff('bone', 5, 0.1), chips('bone', 3, 0.1)]],
  smith: [[sparks(16, 1), flash(0.8)], [sparks(34, 1.6), flash(1.5), puff('soot', 4, 0.2), { k: 'decal', style: 'bless', ramp: 'fire', stage: [0.4, 2], ms: 420, r: [0.2, 0.9], width: 0.05, ease: 'outQ', grow: 0.4, hold: 0.2 }]],
  leatherworker: [[puff('bone', 2, 0.06)], [puff('bone', 5, 0.09), chips('leaf', 5, 0.14)]],
  weaver: [[puff('silk', 3, 0.05)], [puff('silk', 8, 0.08)]], woodwright: [[chips('leaf', 5, 0.12)], [chips('leaf', 12, 0.12), puff('dust', 3, 0.14)]],
};
const RAMP_OF: Readonly<Record<string, RampName>> = { bloom: 'ember', candle_iron: 'brass', ewe_iron: 'steel', lark_ash: 'leaf', ridge_fir: 'leaf', hedge_elm: 'leaf', nettle: 'nature', heath_flax: 'nature', down_wool: 'silk' };
const RAMP_BY: Readonly<Record<string, RampName>> = { metal: 'steel', timber: 'leaf', fibre: 'nature', hide: 'bone', herb: 'nature' };
const rampOf = (m: MaterialDef): RampName => RAMP_OF[m.id] ?? RAMP_BY[m.family] ?? 'brass';
/** Now and then the light catches what is there to be taken: seen from the road, and gone before one can stare at it. */
const GLINT_M = 62, GLINT_EVERY_MS = 2600, GLINT_HIGH: Readonly<Record<string, number>> = { metal: 0.95, timber: 0.62, fibre: 0.98, herb: 0.6 };
const glint = (ramp: RampName, size: number): Seq => [{ k: 'glyph', glyph: 'glint', ramp, stage: [0, 1.4], ms: 520, size: [size * 0.25, size], ease: 'outQ', hold: 0.45 }];
/** How high above its foot a thing is struck. */
const HEIGHT: Readonly<Record<string, number>> = { metal: 0.62, timber: 0.46, fibre: 0.42, hide: 0.35, smith: 0.98, leatherworker: 1.02, weaver: 1.15, woodwright: 0.95 };

interface Flight { ramp: number; x: number; y: number; z: number; t: number; dur: number; side: number }
export interface Handiwork { /** Where my last blow has landed: what comes of it comes from there. */ readonly at: { x: number; z: number }; got(goods: Readonly<Record<string, number>>, x: number, z: number): void; update(dt: number): void; clear(): void }
export function createHandiwork(ctx: GameContext, stage: Stage, shake: (amount: number, x: number, z: number) => void, rng: Rng): Handiwork {
  const { state, bus } = ctx, seen = new Map<number, { abil: string; p: number }>(), flights: Flight[] = [], q = new THREE.Quaternion(), e3 = new THREE.Euler(), mine = { x: 0, z: 0 };
  let about: CraftNode[] = [], nextLook = 0, last = 0;
  /** Each at its own moment of the round, by its number: never two in step, and nothing to remember. */
  const shine = (now: number): void => {
    const me = state.me!;
    if (now >= nextLook) { nextLook = now + 700; about = nodesNear(state.zone ?? '', me.x, me.z, GLINT_M).filter((n) => craftStore.grown(n.id, now)); }
    for (const n of about) {
      const every = GLINT_EVERY_MS + (n.seed % 1300), off = n.seed % every;
      if (Math.floor((now + off) / every) === Math.floor((last + off) / every)) continue;
      const dx = me.x - n.x, dz = me.z - n.z, d = Math.hypot(dx, dz) || 1, side = ((Math.floor((now + off) / every) * 7 + n.seed) % 11) / 11 - 0.5, k = Math.min(0.75, d * 0.3);
      if (d < 1.6) continue;
      const x = n.x + (dx / d) * k + (dz / d) * side, z = n.z + (dz / d) * k - (dx / d) * side, p = stage.aim(x, ctx.groundHeight(n.x, n.z) + (GLINT_HIGH[n.material.family] ?? 0.7) * n.size, z);
      p.yaw = 0; p.scale = 1; p.dx = 0; p.dy = 1; p.dz = 0; stage.play(glint(rampOf(n.material), 0.42 + Math.min(0.5, d * 0.011)), p);
    }
    last = now;
  };

  /** Where the blow lands: on the near side of the thing, so that one sees it past whoever strikes. */
  const landOn = (e: ClientEntity, target: number | null, key: string): { x: number; y: number; z: number; key: string; node?: string } | null => {
    const o = target === null ? undefined : state.entities.get(target), node = typeof o?.meta.node === 'string' ? nodeById(o.meta.node) : undefined;
    const ahead = 0.9, at = o ? { x: o.x, z: o.z } : { x: e.x + Math.sin(e.yaw) * ahead, z: e.z + Math.cos(e.yaw) * ahead };
    // Whoever gave me leave to work here is not what I hit.
    if (o && o.kind === 'npc' && !node) { at.x = e.x + Math.sin(e.yaw) * ahead; at.z = e.z + Math.cos(e.yaw) * ahead; }
    const d = Math.hypot(at.x - e.x, at.z - e.z) || 1, k = !node ? 0 : node.material.family === 'timber' ? Math.min(0.2, d * 0.3) : Math.min(0.95, d * 0.5);
    if (d > WORK_REACH + 3) return null;
    const x = at.x + ((e.x - at.x) / d) * k, z = at.z + ((e.z - at.z) / d) * k;
    return { x, y: ctx.groundHeight(x, z) + (HEIGHT[key] ?? 0.5), z, key: node ? (node.material.family === 'timber' ? 'timber' : node.material.id) : key, ...(node ? { node: node.id } : {}) };
  };
  const beat = (e: ClientEntity, abil: string, n: number, last: boolean, target: number | null): void => {
    const key = abil.replace(/^use_(gather|craft)_/, ''), at = landOn(e, target, key);
    if (!at) return;
    const seqs = BLOWS[at.key] ?? BLOWS[key];
    if (seqs) { const p = stage.aim(at.x, at.y, at.z); p.yaw = e.yaw; p.scale = 1; p.dx = -Math.sin(e.yaw); p.dy = 0.2; p.dz = -Math.cos(e.yaw); stage.play(seqs[last ? 1 : 0], p); }
    if (e.isSelf && (key === 'metal' || key === 'timber' || key === 'smith')) shake(last ? 0.1 : 0.05, at.x, at.z);
    if (e.isSelf) { mine.x = at.x; mine.z = at.z; }
    bus.emit({ e: 'local:beat', id: e.id, abil, n, x: at.x, y: at.y, z: at.z, ...(at.node ? { node: at.node } : {}) });
  };
  return {
    at: mine,
    got(goods, x, z) {
      const id = Object.keys(goods)[0], m = id ? materialOf(id) : undefined;
      if (!m) return;
      const y = ctx.groundHeight(x, z) + 0.55, ramp = RAMP_ID[rampOf(m)];
      for (let i = 0; i < Math.min(4, 1 + goods[id!]!); i++) flights.push({ ramp, x, y, z, t: -0.05 * i, dur: 0.42 + rng() * 0.08, side: (rng() - 0.5) * 1.6 });
    },
    update(dt) {
      const now = state.serverNow(), me = state.me;
      for (const e of state.entities.values()) {
        if (e.kind !== 'player') continue;
        const cast = e.isSelf ? state.cast : e.cast, abil = cast?.abil;
        if (!cast || !abil || !(abil.startsWith('use_gather_') || abil.startsWith('use_craft_')) || e.state === 'dead') { if (seen.size) seen.delete(e.id); continue; }
        const beats = abil.startsWith('use_craft_') ? WORK_BEATS : GATHER_BEATS, p = clamp01((now - cast.start) / Math.max(1, cast.end - cast.start)), was = seen.get(e.id), from = was && was.abil === abil && was.p <= p ? was.p : 0;
        seen.set(e.id, { abil, p });
        if (me && !e.isSelf && (e.x - me.x) ** 2 + (e.z - me.z) ** 2 > SEEN_M2) continue;
        for (let n = 0; n < beats.length; n++) if (from < beats[n]! && p >= beats[n]!) beat(e, abil, n, n === beats.length - 1, e.cast?.target ?? (e.isSelf ? state.interactId : null));
      }
      if (!me) { flights.length = 0; return; }
      shine(performance.now());
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i]!; f.t += dt / f.dur;
        if (f.t >= 1) { flights[i] = flights[flights.length - 1]!; flights.pop(); continue; }
        if (f.t < 0) continue;
        const t = f.t, k = t * t, up = Math.sin(t * Math.PI) * 0.75, mx = me.x, my = me.y + 1.05, mz = me.z, dx = mx - f.x, dz = mz - f.z, d = Math.hypot(dx, dz) || 1, s = 0.13 * (1 - 0.55 * k), w = Math.sin(t * Math.PI) * 0.35 * f.side;
        q.setFromEuler(e3.set(t * 9, t * 7 + f.side, 0));
        stage.solids.put('chunk', f.x + dx * k - (dz / d) * w, f.y + (my - f.y) * k + up, f.z + dz * k + (dx / d) * w, q, s, s, s, f.ramp, 0.8, 0.25);
      }
    },
    clear() { seen.clear(); flights.length = 0; about = []; nextLook = 0; },
  };
}
