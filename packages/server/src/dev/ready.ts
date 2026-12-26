import { REGIONS, TREES, taughtBy, type RegionId } from '@frontier/shared';
import { setLevel } from '../sim/combat/progression.ts';
import { sendInventory } from '../sim/combat/loot.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { zoneOf, type World } from '../sim/world.ts';
import { changePurse } from '../world/purse.ts';
import { refreshBuild, takeTree } from '../world/talents.ts';
import { giveSet } from './gearCommands.ts';
import { goTo } from './placeCommands.ts';

/** The country that has just begun to be right for somebody of this level. Null: still Briarvale. */
export function countryFor(level: number): RegionId | null {
  let best: RegionId | null = null;
  for (const id of Object.keys(REGIONS) as RegionId[]) if (REGIONS[id].levels[0] <= level && (best === null || REGIONS[id].levels[0] > REGIONS[best].levels[0])) best = id;
  return best;
}

/**
 * Somebody who has played up to this level, in one word: what the trainers teach until then, talents in one tree, an
 * outfit as good as the country gives, money, food and draughts, and there. Whoever wants to judge level 30 does not have to play 29 levels first.
 */
export function makeReady(world: World, p: PlayerEntity, level: number, tree?: string, stay = false): string {
  const zone = zoneOf(world, p), trees = TREES[p.classId], want = tree?.toLowerCase(), pick = (want && trees.find((t) => t.id.toLowerCase().includes(want) || t.name.toLowerCase().includes(want))) || trees.find((t) => t.role === 'damage')!;
  p.skills = taughtBy(p.classId, level);
  setLevel(zone, p, level);
  p.self.xp = 0;
  refreshBuild(p);
  takeTree(zone, p, pick.id);
  giveSet(p, zone.rng, { k: 'giveSet', ilvl: level, rarity: level < 10 ? 'uncommon' : 'rare', role: ({ tank: 'tank', healer: 'heal', damage: 'damage' } as const)[pick.role] });
  p.inv = changePurse(p.inv, 2_000 + level * 1_000, { potion: 10, stew: 10 });
  sendInventory(p);
  const at = stay ? null : countryFor(level), gone = at && world.zones.has('continent') ? goTo(world, p, at) : null;
  return `Level ${level}, ${pick.name}.${gone?.ok ? ` Off to ${REGIONS[at!].name}.` : ''} Other trees: ${trees.filter((t) => t !== pick).map((t) => t.name).join(', ')}.`;
}
