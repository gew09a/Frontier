import { FRONTIER, NODES, type NodeId, type ServerMsg } from '@frontier/shared';
import { setNode } from '../src/dev/worldCommands.ts';
import type { LivingWorld } from '../src/world/living.ts';
import { declareSiege } from '../src/world/siege.ts';
import { siegeAt, type Siege } from '../src/world/siegeState.ts';
import type { WorldSnapshot, WorldStore } from '../src/world/types.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';

/** A besieged town on a stepped clock, and what the database would have seen of it. */
export interface Store extends WorldStore { saves: { change: WorldSnapshot; characters: readonly string[] }[] }
export function recorder(): Store {
  const saves: Store['saves'] = [];
  return { saves, load: () => Promise.resolve(null), save: (change, characters = []) => { saves.push({ change, characters }); }, count: () => {} };
}

export interface Field { a: Arena; w: LivingWorld; store: Store; s: Siege; team: SimPlayer[] }
/** Millbrook as a Town, attacked from the Broken Spire, with `players` heroes at its waystone. */
export function besieged(intensity: 1 | 2 | 3 = 1, players = 0, node: NodeId = 'millbrook', prepare?: (w: LivingWorld) => void): Field {
  const store = recorder(), a = createArena(FRONTIER, 5, { store, dayMs: 3_600_000 }), w = a.world.living!;
  setNode(w, { node, tier: 2 });
  prepare?.(w);
  const team = Array.from({ length: players }, (_, i) => {
    const s = a.join((['warrior', 'mage', 'ranger'] as const)[i % 3]!, NODES[node].x + (i % 5), NODES[node].z + 4 + Math.floor(i / 5));
    s.p.characterId = `hero-${i}`;
    return s;
  });
  const r = declareSiege(w, node, intensity, 'test');
  if (!r.ok) throw new Error(r.reason);
  a.run(50);
  return { a, w, store, team, s: siegeAt(w, node)! };
}

export const cries = (w: LivingWorld): string[] => w.announcements.flatMap((m) => (m.t === 'chat' ? [m.text] : []));
export const notices = (s: SimPlayer): string[] => s.messages.flatMap((m) => (m.t === 'notice' ? [m.text] : []));
export const last = <T extends ServerMsg['t']>(s: SimPlayer, t: T): Extract<ServerMsg, { t: T }> | undefined => s.messages.findLast((m): m is Extract<ServerMsg, { t: T }> => m.t === t);
