import { GOODS, GOOD_COOLDOWN, stackOf, useKept, MAX_COINS, type GoodDef, type Goods, type InventoryState } from '@frontier/shared';
import { applyAura, removeAuras } from '../sim/combat/auras.ts';
import { sendInventory } from '../sim/combat/loot.ts';
import { snapshotAttacker } from '../sim/combat/rules.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import { emitAt, type Zone } from '../sim/zone.ts';
import { callHorse } from './riding.ts';

/** Money, and things that are carried by the handful. Part of `inv`, which is replaced and never mutated. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
export const goodsOf = (inv: InventoryState, id: string): number => (Object.hasOwn(inv.goods, id) ? inv.goods[id]! : 0);

/** `goods`: what to add, or with a minus what to take away. The caller has checked that there is enough. */
export function changePurse(inv: InventoryState, coins: number, goods: Goods = {}): InventoryState {
  const next: Record<string, number> = { ...inv.goods };
  for (const [id, n] of Object.entries(goods)) {
    const have = Math.min(stackOf(id), Math.max(0, (next[id] ?? 0) + n));
    if (have === 0) delete next[id]; else next[id] = have;
  }
  const now = { ...inv, coins: Math.max(0, Math.min(MAX_COINS, inv.coins + coins)), goods: next };
  if (!inv.kept) return now;
  // Never more kept than there is. What goes otherwise than into a thing of his own takes nothing off it: else one could sell one's own and give away the share.
  const kept = Object.fromEntries(Object.entries(inv.kept).flatMap(([id, n]) => { const m = Math.min(n, next[id] ?? 0); return m > 0 ? [[id, m]] : []; }));
  if (Object.keys(kept).length > 0) return { ...now, kept };
  const { kept: _, ...free } = now;
  return free;
}

/** The same for what goes into something he makes himself: out of his share first. */
export function spendOn(inv: InventoryState, coins: number, bill: Goods): InventoryState {
  const { kept: had, ...rest } = inv, kept = useKept(had, bill);
  return changePurse(kept ? { ...rest, kept } : rest, coins, Object.fromEntries(Object.entries(bill).map(([id, n]) => [id, -n])));
}

/** Setting up a camp with the kit: whoever does it says so here (frontline/wild/camp.ts), since every part of the game asks this file. */
export const ON_PITCH: ((zone: Zone, p: PlayerEntity) => void)[] = [];
/** Eat or drink. Checked here in full; the client only knows when the button would do nothing. */
export function consumeGood(zone: Zone, p: PlayerEntity, id: string, at: number): void {
  const def = Object.hasOwn(GOODS, id) ? GOODS[id]! : null;
  if (!def?.effect || p.state === 'dead' || def.kind === 'junk' || def.kind === 'material' || def.kind === 'recipe' || def.kind === 'rare') return;
  if (def.kind === 'horse') return callHorse(zone, p, def, at);
  if (def.kind === 'camp') { if (goodsOf(p.inv, id) > 0) for (const pitch of ON_PITCH) pitch(zone, p); return; }
  if (goodsOf(p.inv, id) < 1) return refuse(p, `You have no ${def.name} left.`);
  if (p.level < def.minLevel) return refuse(p, `You need to be level ${def.minLevel} for that.`);
  const wait = GOOD_COOLDOWN[def.kind];
  if ((p.self.cds[wait.key] ?? 0) > at) return refuse(p, def.kind === 'food' ? 'One bite at a time.' : 'Your stomach needs a moment.');
  if (def.effect.t !== 'aura' && p.hp >= p.stats.maxHp) return refuse(p, 'You are in perfect health.');
  if (def.kind === 'food' && p.self.combat) return refuse(p, 'Not while you are fighting.');
  p.inv = changePurse(p.inv, 0, { [id]: -1 });
  p.self.cds = { ...p.self.cds, [wait.key]: Math.round((at + wait.ms) * 10) / 10 };
  emitAt(zone, { e: 'consume', id: p.id, good: id }, p.move.x, p.move.z);
  takeEffect(zone, p, def);
  sendInventory(p);
}

function takeEffect(zone: Zone, p: PlayerEntity, { id, effect }: GoodDef): void {
  if (!effect) return;
  const by = snapshotAttacker(p);
  switch (effect.t) {
    case 'eat': p.meal = effect.share; applyAura(zone, p, 'eating', by, zone.now); return;
    case 'aura': applyAura(zone, p, effect.aura, by, zone.now); return;
    case 'heal': {
      const amt = Math.round(effect.flat + effect.share * p.stats.maxHp), gained = Math.min(amt, Math.max(0, Math.round(p.stats.maxHp - p.hp)));
      p.hp = Math.min(p.stats.maxHp, p.hp + amt);
      emitAt(zone, { e: 'heal', src: p.id, dst: p.id, abil: `goods:${id}`, amt: gained, over: amt - gained, crit: false, kind: 'direct' }, p.move.x, p.move.z);
    }
  }
}

/** Called every tick for everybody: a meal is over as soon as there is a fight. Returns what it gives, as a share of full health per second. */
export function mealPerSecond(zone: Zone, p: PlayerEntity): number {
  const eating = p.activeAuras.find((a) => a.def.endsInCombat);
  if (!eating) return 0;
  if (!p.self.combat) return (p.meal * 1000) / eating.def.durationMs;
  removeAuras(zone, p, (a) => a.def.endsInCombat === true);
  return 0;
}
