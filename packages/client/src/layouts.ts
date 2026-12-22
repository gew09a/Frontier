import { NODES, NODE_IDS, nodeLayout, structureColliders, type Collider, type NodeId, type NodeState, type Structure } from '@frontier/shared';
import { finish, type Steps } from './steps.ts';

/**
 * What stands in a node in a given state, solved once. Working out a big town takes 10 to 30 ms,
 * several frames' worth, but it is a pure function with a few dozen possible inputs. The scenery and
 * the collision ask here, so they also cannot disagree about where a house is.
 */
export type NodeShape = Pick<NodeState, 'owner' | 'tier' | 'stronghold' | 'ruined'>;

interface Layout { structures: readonly Structure[]; colliders: readonly Collider[] }
const solved = new Map<string, Layout>();

const solve = (id: NodeId, n: NodeShape): Layout => {
  const key = `${id}:${n.owner === 'ai' ? `ai${n.stronghold}` : n.ruined ? 'ruin' : n.tier}`;
  let l = solved.get(key);
  if (!l) {
    const structures = nodeLayout(id, n);
    solved.set(key, (l = { structures, colliders: structureColliders(structures) }));
  }
  return l;
};

export const layoutOf = (id: NodeId, n: NodeShape): readonly Structure[] => solve(id, n).structures;
export const collidersOf = (id: NodeId, n: NodeShape): readonly Collider[] => solve(id, n).colliders;
/** How many different layouts have been worked out so far. */
export const layoutsSolved = (): number => solved.size;

/** Everything any node can become. Call it behind the loading screen; afterwards a town can grow mid-fight. */
export function* layoutSteps(): Steps<void> {
  for (const [i, id] of NODE_IDS.entries()) {
    yield i / NODE_IDS.length;
    const kind = NODES[id].kind;
    if (kind !== 'player') for (const stronghold of [1, 2, 3] as const) if (kind === 'frontier' || stronghold === 3) { solve(id, { owner: 'ai', tier: 0, stronghold, ruined: false }); yield i / NODE_IDS.length; }
    if (kind === 'heartland') continue;
    for (const tier of [0, 1, 2, 3, 4] as const) { solve(id, { owner: 'player', tier, stronghold: 0, ruined: false }); yield i / NODE_IDS.length; }
    solve(id, { owner: 'neutral', tier: 0, stronghold: 0, ruined: true });
  }
}
export const prewarmLayouts = (): void => finish(layoutSteps());
