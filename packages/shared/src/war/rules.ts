import { hypot } from '../exact.ts';
import type { RegionId } from '../continent/api.ts';
import { HOLDS, holdsOf } from './defs.ts';
import type { HoldDef, HoldId, HoldKind, HoldOwner, HoldStrength } from './types.ts';

/** What a hold is worth, how it is taken, and how much of a country the Host has. Numbers and pure rules; both sides ask here. */
export interface KindRules {
  /** In the middle of a sentence. */
  a: string;
  /** Its share in the grip on a country. */
  weight: number;
  /** Kills in and around it until the fire can be put out. An elite and its captain count twice. */
  need: number;
  /** Minutes until somebody comes to take it back, if everything behind it is as it should be. */
  back: number;
  /** How many people stand in it at the beginning: 0 to 3. */
  start: HoldStrength;
  /** What freeing it is worth: a share of a quest of its level, and points for the settlement whose country it is in. */
  worth: number; points: number;
}
export const HOLD_RULES: Readonly<Record<HoldKind, KindRules>> = {
  watch: { a: 'a beacon', weight: 1, need: 4, back: 50, start: 2, worth: 0.6, points: 14 },
  toll: { a: 'a toll gate', weight: 2, need: 6, back: 55, start: 2, worth: 0.8, points: 18 },
  camp: { a: 'a camp', weight: 2, need: 7, back: 65, start: 2, worth: 0.9, points: 24 },
  works: { a: 'a works', weight: 2, need: 7, back: 80, start: 2, worth: 0.9, points: 24 },
  fort: { a: 'a fort', weight: 4, need: 13, back: 130, start: 3, worth: 1.8, points: 55 },
  // Two days, and as long as it takes to walk there: a country breathes.
  stronghold: { a: 'a stronghold', weight: 9, need: 24, back: 2880, start: 3, worth: 4, points: 140 },
  kiln: { a: 'the Kiln', weight: 14, need: 45, back: 5760, start: 3, worth: 10, points: 300 },
};
/** How many stand in it on the first day. Where people come who have only just left home, the Host has not sent its best, nor many. */
export const startOf = (def: Pick<HoldDef, 'kind' | 'level'>): HoldStrength => (def.level <= 10 ? Math.min(1, HOLD_RULES[def.kind].start) as HoldStrength : HOLD_RULES[def.kind].start);
/** What a wagon from a works carries. */
export const LOADS: Readonly<Record<NonNullable<HoldDef['trade']>, string>> = { timber: 'timber', quarry: 'dressed stone', mine: 'ore', tannery: 'hides', salt: 'salt', peat: 'peat', ash: 'ash for the glaze', fishery: 'salt fish', resin: 'resin', bone: 'bone for the kilns' };

export type OwnerOf = (id: HoldId) => HoldOwner;
/** Kills against `held`: how far one of them brings it. */
export const weaken = (kind: HoldKind, held: number, by: 'normal' | 'elite' | 'captain'): number => Math.min(1, held + (by === 'normal' ? 1 : 2) / HOLD_RULES[kind].need);
/** From here on the fire can be put out, once its captain is down. Nobody has to hunt for the last sentry. */
export const FIRE_FROM = 0.6;
/** Left alone, they pull themselves together again: this much a minute, after so many minutes without a fight. */
export const RALLY = { perMinute: 0.05, afterMs: 180_000 } as const;
/** How many more have to fall before the fire can be put out. The captain is asked for by name. */
export const stillAbout = (kind: HoldKind, held: number): number => Math.max(0, Math.ceil((FIRE_FROM - held) * HOLD_RULES[kind].need - 1e-9));

// ── Grip ────────────────────────────────────────────────────────────────────────

/** 0: not one hold in the country is theirs. 1: all of them. */
export function gripOn(region: RegionId, owner: OwnerOf): number {
  let all = 0, theirs = 0;
  for (const h of holdsOf(region)) { const w = HOLD_RULES[h.kind].weight; all += w; if (owner(h.id) === 'host') theirs += w; }
  return all === 0 ? 0 : theirs / all;
}
export function gripOnAll(owner: OwnerOf): number {
  let all = 0, theirs = 0;
  for (const h of HOLDS) { const w = HOLD_RULES[h.kind].weight; all += w; if (owner(h.id) === 'host') theirs += w; }
  return theirs / all;
}
const WORDS: readonly (readonly [number, string])[] = [[0.999, 'The Host has all of it'], [0.8, 'The Host has the country'], [0.55, 'The Host has the upper hand'], [0.3, 'It could go either way'], [0.001, 'The Host is losing it'], [-1, 'Free, for now']];
export const gripWord = (grip: number): string => WORDS.find(([from]) => grip >= from)![1];
/** All its strongholds are free: no patrols from there, and goods come through. */
export function breathes(region: RegionId, owner: OwnerOf): boolean {
  let any = false;
  for (const h of holdsOf(region)) if (h.kind === 'stronghold') { if (owner(h.id) === 'host') return false; any = true; }
  return any;
}
/** What merchants ask, against the usual: a country that breathes is cheaper, and every toll that is gone helps a little. */
export function priceUnder(region: RegionId, owner: OwnerOf): number {
  let tolls = 0, open = 0;
  for (const h of holdsOf(region)) if (h.kind === 'toll') { tolls++; if (owner(h.id) === 'free') open++; }
  return Math.round((1 - (breathes(region, owner) ? 0.08 : 0) - (tolls ? (0.04 * open) / tolls : 0)) * 1000) / 1000;
}

/** What one piece costs at that rate. Asked by the counter and by whoever stands before it. */
export const askedAt = (price: number, rate = 1): number => (rate === 1 ? price : Math.max(1, Math.round(price * rate)));

/** Nobody plants a charter under their eyes, nor between somebody else's walls. Null: nothing against it. Both sides ask. */
const EYES_M = 170;
export function charterByHold(x: number, z: number, owner: OwnerOf): string | null {
  for (const h of HOLDS) {
    const d = hypot(h.x - x, h.z - z) - h.r;
    if (d < EYES_M && owner(h.id) === 'host') return `Not under the eyes of ${h.name}. They would tax the tents before they stand.`;
    if (d < 12) return `This is ${h.name}. Whoever holds it has use for every plank of it.`;
  }
  return null;
}
