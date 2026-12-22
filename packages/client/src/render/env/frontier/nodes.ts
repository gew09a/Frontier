import { ashAt, FOOTPRINTS, frontierHeight, NODE_IDS, NODES, type NodeId, type Structure, type StructureKind, type WireNode } from '@frontier/shared';
import { layoutOf } from '../../../layouts.ts';
import { kitFor, structureScale } from '../kit/structures.ts';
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
  const seen = new Map<NodeId, WireNode>();

  const size = (s: Structure): { w: number; h: number } => { const f = FOOTPRINTS[s.kind]; return f.k === 'none' ? { w: 2.5, h: 1 } : { w: f.k === 'circle' ? f.r : Math.max(f.hx, f.hz), h: f.h }; };

  const apply = (id: NodeId, n: WireNode): void => {
    const def = NODES[id], ai = n.owner === 'ai', throne = def.kind === 'heartland';
    const old = views.get(id), instant = !old, next = new Map<string, Standing>();
    for (const s of layoutOf(id, n)) {
      const k = kitFor(s, ai, throne), key = slot(s, k.id, k.variant), kept = old?.standing.get(key);
      if (kept) { next.set(key, kept); old!.standing.delete(key); continue; }
      structureScale(s, scale);
      const small = SMALL.has(s.kind), y = frontierHeight(s.x, s.z);
      const item = batch.add(k.id, k.variant, s.x, y, s.z, s.yaw, scale.x, scale.y, scale.z, small ? 62 : 92, small ? 200 : 620);
      next.set(key, { s, item });
      if (instant) continue;
      const { w, h } = size(s), d = Math.hypot(s.x - def.x, s.z - def.z);
      // Shrunk to a point, not just flattened: a footprint-sized decal would lie there until its turn.
      batch.pose(item, 0.001, 0.0001, 0, 0);
      item.quiet = true;
      anims.push({ item, t: -(0.35 + (d / def.radius) * 1.1 + (s.seed % 100) / 400), dur: 0.55 + Math.min(1.3, h * 0.045), up: true, dusted: false, w, h, tilt: 0 });
    }
    for (const { s, item } of old?.standing.values() ?? []) {
      const { w, h } = size(s);
      // Changed again before it finished rising: drop that half-done move first.
      const rising = anims.findIndex((a) => a.item === item);
      if (rising >= 0) anims.splice(rising, 1);
      item.quiet = true;
      anims.push({ item, t: -((s.seed % 100) / 260), dur: 0.7 + Math.min(1.5, h * 0.05), up: false, dusted: false, w, h, tilt: ((s.seed % 7) - 3) * 0.05 });
    }
    views.set(id, { key: keyOf(n), standing: next });
    ground.setNode(id, nodeGround(n, throne), instant);
  };

  return {
    get busy() { return anims.length > 0; },
    setNodes(nodes) {
      for (const [id, n] of nodes) {
        // xp and pressure tick constantly; only what changes the skyline gets past here.
        if (seen.get(id) === n) continue;
        seen.set(id, n);
        if (views.get(id)?.key !== keyOf(n)) apply(id, n);
      }
    },
    update(dt) {
      if (!anims.length) return;
      let live = 0;
      for (let i = 0; i < anims.length; i++) {
        const a = anims[i]!, it = a.item;
        a.t += dt / (a.t < 0 ? 1 : a.dur);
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
      if (!live) onSettled();
    },
  };
}
