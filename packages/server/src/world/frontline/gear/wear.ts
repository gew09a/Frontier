import { randomUUID } from 'node:crypto';
import { scrapsOf } from '@frontier/shared/crafts';
import { GEAR_SLOTS, GOODS, type GearSlot, type ItemInstance } from '@frontier/shared';
import { WARN_AT, crudeFor, kitKnown, leftOf, wearDown, type KitId } from '@frontier/shared/frontline';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { recalcStats } from '../../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { changePurse } from '../../purse.ts';
import { rareBack } from './marks.ts';
import { writeMastery } from './mastery.ts';

/**
 * Six hours of fighting, and a thing is done (shared/src/frontline/gear/wear.ts). What somebody has fought is counted here
 * and written onto his gear now and then: every write is a save. Nothing ever comes apart in a fight.
 */
interface Tally { ms: number; fought: boolean; /** The same time by what was in his hands. */ by: Map<KitId, number> }
const tallies = new WeakMap<PlayerEntity, Tally>(), lastAt = new WeakMap<Zone, number>();
/** A long fight is written down in pieces; after a short one it waits for the next. */
const WRITE_MS = 300_000, WORTH_MS = 60_000;

const say = (p: PlayerEntity, text: string, kind: 'info' | 'error' = 'info'): void => { p.outbox.push({ t: 'notice', text, kind }); };
const known = (zone: Zone, p: PlayerEntity, t: Tally): void => { writeMastery(zone, p, t.by); t.by.clear(); };
/** What has been fought until now goes onto what he wears. `whole`: he is not in a fight, so what is done for comes apart. */
export function writeWear(p: PlayerEntity, ms: number, whole: boolean): void {
  const { warn, gone, ...w } = wearDown(p.inv.gear, ms, whole), gear: Record<GearSlot, ItemInstance | null> = { ...w.gear };
  if (ms <= 0 && gone.length === 0) return;
  const back: Record<string, number> = {};
  for (const g of gone) {
    for (const [id, n] of [...Object.entries(scrapsOf(g.item)), ...(g.item.mark ? Object.entries(rareBack(g.item.mark)) : [])]) back[id] = (back[id] ?? 0) + n;
    // Nobody stands there with empty hands: the camp's own is never far.
    if (!(g.place === 'offhand' && gear.mainhand?.slot === 'twohand')) gear[g.place] = crudeFor(p.classId, g.place, randomUUID);
  }
  if (gone.some((g) => g.item.slot === 'twohand') && !gear.offhand) gear.offhand = crudeFor(p.classId, 'offhand', randomUUID);
  p.inv = changePurse({ ...p.inv, gear }, 0, back);
  for (const { item, at } of warn) say(p, at === WARN_AT[0] ? `${item.name} is getting thin: a quarter of it is left.` : `${item.name} will not last much longer. A tenth of it is left.`, 'error');
  for (const g of gone) say(p, `${g.item.name} has come apart.${Object.keys(scrapsOf(g.item)).length ? ` You keep ${Object.entries(scrapsOf(g.item)).map(([id, n]) => `${n} ${GOODS[id]?.name ?? id}`).join(' and ')}.` : ''}`, 'error');
  if (gone.length > 0) recalcStats(p);
  sendInventory(p);
}

export function runWear(zone: Zone): void {
  const dt = Math.min(1000, zone.now - (lastAt.get(zone) ?? zone.now));
  lastAt.set(zone, zone.now);
  for (const p of zone.players.values()) {
    let t = tallies.get(p);
    if (!t) tallies.set(p, t = { ms: 0, fought: true, by: new Map() });
    // Not only whoever is being chased: whoever shoots from behind the shield wears his things out as well.
    if (p.self.combat && p.state !== 'dead') {
      const kit = kitKnown(p.classId, p.build.known);
      t.ms += dt; t.fought = true; t.by.set(kit, (t.by.get(kit) ?? 0) + dt);
      if (t.ms >= WRITE_MS) { writeWear(p, t.ms, false); t.ms = 0; known(zone, p, t); }
      continue;
    }
    if (!t.fought || p.state === 'dead') continue;
    t.fought = false;
    const due = t.ms >= WORTH_MS;
    if (due || GEAR_SLOTS.some((s) => { const i = p.inv.gear[s]; return i !== null && leftOf(i) <= 0; })) { writeWear(p, due ? t.ms : 0, true); if (due) { t.ms = 0; known(zone, p, t); } }
  }
}
/** He leaves: what is not written yet is written now. */
export function wearOnLeaving(zone: Zone, p: PlayerEntity): void { const t = tallies.get(p); if (t && t.ms > 0) { writeWear(p, t.ms, false); t.ms = 0; known(zone, p, t); } }
