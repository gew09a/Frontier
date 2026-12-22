import {
  FRONTIER, NODE_IDS, createCollisionWorld, initialNodeStates, worldScatter,
  type Collider, type CollisionWorld, type NodeId,
} from '@frontier/shared';
import { collidersOf, type NodeShape } from '../layouts.ts';

export interface NodeCollision {
  /** Always up to date: whoever holds it sees a node change in the same instant. */
  readonly world: CollisionWorld;
  /** Swap one node's buildings. Returns false when nothing about them changed. */
  setNode(id: NodeId, shape: NodeShape): boolean;
}

/**
 * Collision for the nine-node world. The wild never changes and a node that grows replaces only its
 * own buildings: rebuilding everything would drop frames for everyone each time a village grows up.
 */
export function createNodeCollision(): NodeCollision {
  const start = initialNodeStates();
  // The wild first, then node by node, so every collider that may have to go later is one we hold.
  const wild = worldScatter().map((p): Collider => ({ k: 'circle', x: p.x, z: p.z, r: p.r, h: p.h, tag: p.kind }));
  const world = createCollisionWorld(FRONTIER.bounds, wild, FRONTIER.height);
  const built = new Map<NodeId, readonly Collider[]>();
  const put = (id: NodeId, shape: NodeShape) => {
    const colliders = collidersOf(id, shape);
    world.swap(built.get(id) ?? [], colliders);
    built.set(id, colliders);
  };
  for (const id of NODE_IDS) put(id, start[id]);
  return {
    world,
    setNode(id, shape) {
      // Solved once per shape, so the same list means the same buildings.
      if (built.get(id) === collidersOf(id, shape)) return false;
      put(id, shape);
      return true;
    },
  };
}
