import { frontierHeight, NODES, NODE_IDS, siegeCamps, type NodeId, type SiegeStage, type WireNode, type WireSiege } from '@frontier/shared';
import { dist, smoothstep } from '../noise.ts';
import type { Item } from './batch.ts';

/** How dark it is over a besieged town, 0-1, by how far the campaign has got. */
const STAGE: Readonly<Record<SiegeStage, number>> = { buildup: 0.12, skirmish: 0.28, assault: 0.5, climax: 0.78, aftermath: 0.2 };
/** The same by visible damage; whichever is worse counts. */
const DAMAGE = [0, 0.24, 0.55, 0.9] as const;
/** Camps that send up a column. The rest only have their brazier: a wall of smoke hides the town. */
const COLUMNS = 5;
/** Full effect inside this radius, none beyond the second. */
const CORE = 46, EDGE = 135;

export interface SiegeSky {
  /** Smoke over the attackers' lines, on the side they came from. */
  readonly plumes: readonly Item[];
  /** True when the smoke has to be laid out again. */
  set(sieges: readonly WireSiege[]): boolean;
  at(nodes: ReadonlyMap<NodeId, WireNode>, x: number, z: number): number;
}

export function createSiegeSky(): SiegeSky {
  const stage = new Map<NodeId, number>();
  let plumes: Item[] = [], key = '';
  const column = (x: number, z: number, size: number): Item => ({ id: -1, near: 0, far: 0, x, y: frontierHeight(x, z), z, yaw: 0, sx: 1, sy: 1, sz: 1, gx: 0, gz: 0, lx: 0, lz: 0, lod: 0, hide: 0, shown: 0, plume: { at: [0, 1.5, 0], size, soot: 0.95, tall: 2.4 }, key: '', harm: 0, quiet: false });
  return {
    get plumes() { return plumes; },
    set(sieges) {
      stage.clear();
      for (const s of sieges) stage.set(s.node, s.outcome === 'defeat' ? 0.6 : STAGE[s.stage]);
      const next = sieges.map((s) => `${s.node}:${s.from}:${s.stage}:${s.intensity}:${s.boss?.alive}`).join();
      if (next === key) return false;
      key = next;
      plumes = [];
      for (const s of sieges) {
        // The same function the server pitches the tents with, so every column stands on a real camp.
        const camps = siegeCamps({ nodeId: s.node, fromNodeId: s.from, stage: s.stage, intensity: s.intensity, bossKilled: s.boss ? !s.boss.alive : false }), size = 0.62 + 0.3 * STAGE[s.stage];
        for (const c of camps.slice(0, COLUMNS)) plumes.push(column(c.x - Math.sin(c.yaw) * 7, c.z - Math.cos(c.yaw) * 7, size));
      }
      return true;
    },
    at(nodes, x, z) {
      let worst = 0;
      for (const id of NODE_IDS) {
        const n = nodes.get(id), level = Math.max(stage.get(id) ?? 0, n && n.owner !== 'ai' ? DAMAGE[n.damage] : 0);
        if (level <= worst) continue;
        worst = Math.max(worst, level * (1 - smoothstep(CORE, EDGE, dist(NODES[id].x - x, NODES[id].z - z))));
      }
      return worst;
    },
  };
}
