import { ashAt, FOOTPRINTS, frontierHeight, NODE_IDS, NODES, type NodeId, type Structure, type StructureKind, type WireNode } from '@frontier/shared';
import { layoutOf } from '../../../layouts.ts';
import { harmOf, kitFor, structureScale } from '../kit/structures.ts';
import type { Harm } from '../kit/wreck.ts';
import { smoothstep } from '../noise.ts';
import type { Item, WorldBatch } from './batch.ts';
import { nodeGround, type GroundData } from './ground.ts';
import type { Puffs } from './puffs.ts';

/**
 * Turns node state into standing buildings. A change is a diff: what stays, stays untouched; what is
 * new rises out of the ground from the centre outward; what is gone topples and sinks. All of it is
 * matrix edits on the shared batch, so even a Metropolis costs well under a millisecond a frame.
 */
interface Standing { s: Structure; item: Item }
interface Anim { item: Item; /** Negative while waiting its turn. */ t: number; dur: number; up: boolean; dusted: boolean; w: number; h: number; tilt: number }
/** One building about to look different: hit by the siege, or mended after it. */
interface Hit { item: Item; to: Harm; t: number; swapped: boolean; w: number; h: number }
interface NodeView { key: string; standing: Map<string, Standing> }

/** Street furniture: gone from view long before the skyline is. */
const SMALL: ReadonlySet<StructureKind> = new Set(['campfire', 'tent', 'well', 'field', 'market', 'banner', 'statue', 'rubble', 'ruin_wall', 'ember_brazier', 'war_banner', 'bone_totem', 'cage']);

export interface NodeViews {
  setNodes(nodes: ReadonlyMap<NodeId, WireNode>): void;
  update(dt: number): void;
  /** True while anything is rising or falling. */
  readonly busy: boolean;
}

const keyOf = (n: WireNode): string => `${n.owner}:${n.tier}:${n.stronghold}:${n.ruined ? 1 : 0}:${n.damage}`;
const slot = (s: Structure, id: string, variant: number): string => `${id}:${variant}:${s.x.toFixed(2)}:${s.z.toFixed(2)}`;
/** Overshoots by about 12% and settles. */
const pop = (x: number): number => { const y = x - 1; return 1 + 2.9 * y * y * y + 1.9 * y * y; };

export function createNodeViews(batch: WorldBatch, ground: GroundData, puffs: Puffs, onSettled: () => void): NodeViews {
  const views = new Map<NodeId, NodeView>(), anims: Anim[] = [], scale = { x: 1, y: 1, z: 1 };
  const seen = new Map<NodeId, WireNode>(), hits: Hit[] = [];
  /** Risen from a fallen town: they must never be seen whole, so they wait for their damaged model. */
  const waiting = new Map<Item, Harm>();
  /** Models a siege is likely to need next, made in quiet frames so that the fall itself is ready. */
  const ahead: [string, Harm][] = [];

  /** Extents for dust and for how far a falling building sinks. Metropolis pieces are far taller than what blocks you. */
  const size = (s: Structure, item?: Item): { w: number; h: number } => { const q = base(s); if (item?.key.startsWith('metro')) q.h *= 2.1; return q; };
  const base = (s: Structure): { w: number; h: number } => { const f = FOOTPRINTS[s.kind]; return f.k === 'none' ? { w: 2.5, h: 1 } : { w: f.k === 'circle' ? f.r : Math.max(f.hx, f.hz), h: f.h }; };

  const apply = (id: NodeId, n: WireNode): void => {
    const def = NODES[id], ai = n.owner === 'ai', throne = def.kind === 'heartland';
    const old = views.get(id), instant = !old, next = new Map<string, Standing>();
    // A town that just lost a tier did not get remodelled, it fell: slower, heavier, all of it burning.
    const was = old?.key.split(':'), fell = !!was && !ai && was[0] !== 'ai' && (n.ruined ? was[3] === '0' : Number(was[1]) > n.tier);
    for (const s of layoutOf(id, n)) {
      const k = kitFor(s, ai, throne, n.tier), key = slot(s, k.id, k.variant), kept = old?.standing.get(key);
      if (kept) { next.set(key, kept); old!.standing.delete(key); continue; }
      structureScale(s, scale);
      const small = SMALL.has(s.kind), y = frontierHeight(s.x, s.z);
      const item = batch.add(k.id, k.variant, s.x, y, s.z, s.yaw, scale.x, scale.y, scale.z, small ? 62 : 92, small ? 200 : 620);
      next.set(key, { s, item });
      if (instant) { const harm = harmOf(s, n.damage); if (harm) batch.wound(item, harm); continue; }
      const { w, h } = size(s, item), d = Math.hypot(s.x - def.x, s.z - def.z);
      // Shrunk to a point, not just flattened: a footprint-sized decal would lie there until its turn.
      batch.pose(item, 0.001, 0.0001, 0, 0);
      item.quiet = true;
      if (harmOf(s, n.damage)) waiting.set(item, harmOf(s, n.damage));
      anims.push({ item, t: -(0.35 + (d / def.radius) * 1.1 + (s.seed % 100) / 400), dur: 0.55 + Math.min(1.3, h * 0.045), up: true, dusted: false, w, h, tilt: 0 });
    }
    for (const { s, item } of old?.standing.values() ?? []) {
      const { w, h } = size(s, item);
      // Changed again before it finished rising: drop that half-done move first.
      const rising = anims.findIndex((a) => a.item === item);
      if (rising >= 0) anims.splice(rising, 1);
      item.quiet = true;
      anims.push({ item, t: -((s.seed % 100) / 260), dur: (0.7 + Math.min(1.5, h * 0.05)) * (fell ? 1.7 : 1), up: false, dusted: false, w, h, tilt: ((s.seed % 7) - 3) * (fell ? 0.09 : 0.05) });
      if (fell) anims[anims.length - 1]!.t = -((s.seed % 100) / 45);
    }
    views.set(id, { key: keyOf(n), standing: next });
    if (!instant) for (const { s, item } of next.values()) {
      const to = harmOf(s, n.damage), at = hits.findIndex((q) => q.item === item);
      if (at >= 0) hits.splice(at, 1);
      if (to === item.harm || waiting.has(item)) continue;
      const { w, h } = size(s, item);
      // Not all at once: the town is lost, and mended, house by house over several seconds.
      hits.push({ item, to, t: -((s.seed % 1000) / 1000) * 5 - (item.quiet ? 2.5 : 0), swapped: false, w, h });
    }
    if (!ai && !n.ruined && n.damage) {
      const worse = Math.min(3, n.damage + 1) as 2 | 3;
      ahead.length = 0;
      for (const [tier, level] of [[n.tier, worse], [Math.max(0, n.tier - 1), 3]] as const) for (const s of layoutOf(id, { ...n, tier: tier as 0 })) {
        const k = kitFor(s, false, false, tier), harm = harmOf(s, level);
        if (harm) ahead.push([`${k.id}:${k.variant}`, harm]);
      }
    }
    ground.setNode(id, { ...nodeGround(n, throne), burn: ai ? 0 : n.damage }, instant);
  };

  return {
    get busy() { return anims.length > 0 || hits.length > 0; },
    setNodes(nodes) {
      for (const [id, n] of nodes) {
        // xp and pressure tick constantly; only what changes the skyline gets past here.
        if (seen.get(id) === n) continue;
        seen.set(id, n);
        if (views.get(id)?.key !== keyOf(n)) apply(id, n);
      }
    },
    update(dt) {
      let settled = false, made = false;
      for (const [item, harm] of waiting) {
        if (item.id < 0) { waiting.delete(item); continue; }
        if (batch.has(item.key, harm)) { batch.wound(item, harm); waiting.delete(item); } else if (!made) { batch.prepare(item.key, harm); made = true; }
      }
      if (hits.length) {
        // Damaged models are made on demand, at most one a frame and ahead of the moment they are needed.
        for (const q of hits) if (!made && q.to && !batch.has(q.item.key, q.to)) { batch.prepare(q.item.key, q.to); made = true; }
        let left = 0;
        for (const q of hits) {
          if (q.item.id < 0) continue;
          q.t += dt / (q.t < 0 ? 1 : 0.62);
          if (q.t >= 0 && !batch.has(q.item.key, q.to)) q.t = -0.02;
          const worse = q.swapped ? q.to > 0 : q.to > q.item.harm;
          if (q.t >= 0.3 && !q.swapped) {
            q.swapped = true;
            batch.wound(q.item, q.to);
            for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.283 + q.item.yaw; puffs.dust(q.item.x + Math.sin(a) * q.w * 0.7, q.item.y + (worse ? q.h * 0.3 : 0.4), q.item.z + Math.cos(a) * q.w * 0.7, 0.55 + q.w * 0.16, worse ? 1 : 0.2); }
          }
          if (q.t >= 1) { batch.pose(q.item, 1, 1, 0, 0); settled = true; continue; }
          if (q.t > 0) {
            // Struck: a lurch and a sag. Mended: a small hop up to full height.
            const k = q.t < 0.3 ? q.t / 0.3 : 1 - (q.t - 0.3) / 0.7;
            if (worse) batch.pose(q.item, 1 - 0.09 * k, 1 + 0.02 * k, 0, 0.045 * Math.sin(q.t * 26) * k); else batch.pose(q.item, 1 + (q.t < 0.3 ? -0.1 : 0.07) * k, 1, 0, 0);
          }
          hits[left++] = q;
        }
        hits.length = left;
      }
      while (!made && ahead.length) { const [key, harm] = ahead[ahead.length - 1]!; if (batch.has(key, harm)) ahead.pop(); else { batch.prepare(key, harm); made = true; } }
      if (!anims.length) { if (settled) onSettled(); return; }
      let live = 0;
      for (let i = 0; i < anims.length; i++) {
        const a = anims[i]!, it = a.item;
        a.t += dt / (a.t < 0 ? 1 : a.dur);
        if (a.up && a.t >= 0 && !a.dusted && waiting.has(it)) a.t = -0.001;
        if (a.t >= 0 && !a.dusted) {
          a.dusted = true;
          const ash = ashAt(it.x, it.z), n = Math.min(6, 2 + Math.floor(a.w * 1.2));
          for (let k = 0; k < n; k++) { const q = (k / n) * 6.283 + it.yaw; puffs.dust(it.x + Math.sin(q) * a.w * 0.8, it.y + 0.3, it.z + Math.cos(q) * a.w * 0.8, 0.42 + a.w * 0.13, ash); }
        }
        if (a.t >= 1) {
          if (a.up) { batch.pose(it, 1, 1, 0, 0); it.quiet = false; } else batch.remove(it);
          continue;
        }
        if (a.t > 0) {
          if (a.up) { const k = pop(a.t); batch.pose(it, k, 0.9 + 0.1 * smoothstep(0, 0.6, a.t), 0, 0); }
          else { const k = a.t * a.t; batch.pose(it, 1 - 0.25 * k, 1 + 0.06 * k, k * (a.h * it.sy * 0.95 + 1.5), a.tilt * k * 2); }
        }
        anims[live++] = a;
      }
      anims.length = live;
      if (!live || settled) onSettled();
    },
  };
}
