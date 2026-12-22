import { NODE_IDS, mulberry32, type NodeStates } from '@frontier/shared';
import { createEntityGrid } from '../../sim/grid.ts';
import type { Zone } from '../../sim/zone.ts';
import type { LivingWorld } from '../living.ts';
import { createWar } from '../siegeState.ts';
import { FORGETFUL_STORE } from '../types.ts';

/**
 * A copy of everything the dungeon master can change, on which the very same functions run that
 * later change the real thing. It has its own nodes, sieges, modifiers, dice, news and to-do lists.
 * Its zone is empty; only the players are visible in it, because their number matters. `rehearsal`
 * keeps armies and buildings from following.
 */
export function rehearse(w: LivingWorld): LivingWorld {
  const { war } = w;
  const zone: Zone = {
    ...w.zone, entities: new Map(), enemies: new Map(), npcs: new Map(), players: new Map(w.zone.players), grid: createEntityGrid(), roster: null,
    slots: [], events: [], impacts: [], telegraphs: [], departures: [], faults: [], broken: new Set(), rng: mulberry32(1), nextId: () => 0,
  };
  const copy: LivingWorld = {
    ...w, zone, rehearsal: true, store: FORGETFUL_STORE, zones: () => [],
    states: Object.fromEntries(NODE_IDS.map((id) => [id, { ...w.states[id] }])) as NodeStates,
    war: {
      ...createWar(null), modifiers: [...war.modifiers],
      sieges: war.sieges.map((s) => ({ ...s, record: { ...s.record }, quests: [...s.quests], tally: new Map(s.tally), props: [] })),
    },
    announcements: [], dirty: new Set(), dirtyPlayers: new Set(), told: new Map(), shapes: {}, colliders: {}, people: {}, commanderDownUntil: {}, cappedAt: {}, beforeScene: new Map(),
  };
  zone.living = copy;
  return copy;
}
