import { randomUUID } from 'node:crypto';
import { BRACKET_NAMES, INVENTORY_SIZE, ITEM_BASES, NODES, rollItem, siegeBracket, siegeReward, type Rarity } from '@frontier/shared';
import type { WaitingReward } from '../db/state.ts';
import { sendInventory } from '../sim/combat/loot.ts';
import { grantXp } from '../sim/combat/progression.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { emitAt, type Zone } from '../sim/zone.ts';
import { saveTogether, type LivingWorld } from './living.ts';
import { NAMELESS, type Siege } from './siegeState.ts';
import type { SiegeEarnings } from './types.ts';

/**
 * What defenders get when a siege is decided. Everyone who is here gets it at once, in the same
 * transaction as the outcome. For everyone else a reward is stored that is paid when they return.
 */
export function rewardDefenders(w: LivingWorld, s: Siege): void {
  const { id, nodeId: node, outcome } = s.record;
  const here = new Map<string, { zone: Zone; p: PlayerEntity }>();
  for (const zone of w.zones()) for (const p of zone.players.values()) here.set(p.characterId ?? `${NAMELESS}${p.id}`, { zone, p });
  for (const [key, c] of s.tally) {
    const bracket = siegeBracket(c.effort);
    if (!bracket || !outcome) continue;
    const payload: SiegeEarnings = { siegeId: id, node, outcome, bracket }, one = here.get(key);
    if (one && pay(one.zone, one.p, payload)) { saveTogether(w, one.p.characterId); continue; }
    if (one) one.p.outbox.push({ t: 'notice', text: 'Your bag is full. Your siege reward waits for you until your next visit.', kind: 'error' });
    if (!key.startsWith(NAMELESS)) w.war.unsaved.rewards.push({ id: randomUUID(), characterId: key, siegeId: id, payload });
  }
}

/** Rewards from the time away, right after entering the world. What does not fit stays for the next time. */
export function claimRewards(zone: Zone, p: PlayerEntity, waiting: readonly WaitingReward[]): void {
  const paid = waiting.filter((r) => pay(zone, p, r.payload)).map((r) => r.id);
  if (paid.length > 0) p.claimedRewards = [...p.claimedRewards, ...paid];
}

/** False: no room for the item, and nothing was paid. */
function pay(zone: Zone, p: PlayerEntity, { node, outcome, bracket }: SiegeEarnings): boolean {
  const { xp, item } = siegeReward(bracket, outcome, p.level);
  if (item && p.inv.bag.length >= INVENTORY_SIZE) return false;
  const ilvl = p.level + 1;
  p.outbox.push({ t: 'notice', kind: 'siege', text: `${BRACKET_NAMES[bracket]} of ${NODES[node].name}: ${xp} experience${item ? ` and ${item === 'epic' || item === 'uncommon' ? 'an' : 'a'} ${item} item` : ''} for your part in the ${outcome === 'victory' ? 'victory' : 'defence'}.` });
  if (item) giveItem(zone, p, item, ilvl);
  grantXp(zone, p, xp, 'objective');
  return true;
}

/** Always something the player's class can use. The caller has made sure that there is room. */
export function giveItem(zone: Zone, p: PlayerEntity, rarity: Rarity, ilvl: number): void {
  const bases = Object.values(ITEM_BASES).filter((b) => !b.classes || b.classes.includes(p.classId));
  const item = rollItem(bases[Math.floor(zone.rng() * bases.length)]!.id, ilvl, rarity, zone.rng, randomUUID());
  p.inv = { ...p.inv, bag: [...p.inv.bag, item] };
  emitAt(zone, { e: 'loot', items: [item] }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}
