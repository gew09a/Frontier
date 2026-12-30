import type { Known } from '../../data/training.ts';
import type { ClassId } from '../../data/types.ts';
import { ability, proc } from '../../talents/kit.ts';
import type { TalentMod, Talents } from '../../talents/types.ts';
import { KITS, kitKnown, type ArmsId, type KitId } from './kits.ts';

/**
 * What a weapon still has in it for whoever has fought with its kind for a few evenings. It stays with the person, whatever
 * piece of that kind he holds, and it makes nobody stronger: farther, sooner, or in a better order, never harder.
 */
export type KnackKit = Exclude<KitId, ArmsId>;
export interface KnackDef { readonly id: string; readonly kit: KnackKit; readonly classId: ClassId; readonly name: string; readonly text: string; readonly mods: readonly TalentMod[] }
const knack = (kit: KnackKit, name: string, text: string, ...mods: TalentMod[]): KnackDef => ({ id: `knack_${kit}`, kit, classId: KITS[kit].classId!, name, text, mods });

const ALL: readonly KnackDef[] = [
  knack('shield', 'Shield Combo', 'Interrupting a cast with Shield Bash resets the cooldown of Shield Slam.', proc({ on: 'interrupt', of: ['shield_bash'], chance: 1, everyMs: 1000, then: [{ t: 'cooldown', of: ['shield_slam'] }] })),
  knack('greataxe', 'Relentless Hook', 'Killing an enemy resets the cooldown of Axe Hook.', proc({ on: 'kill', chance: 1, everyMs: 1000, then: [{ t: 'cooldown', of: ['hook_and_haul'] }] })),
  knack('ember', 'Quick Escape', 'Casting Meteor resets the cooldown of Blink.', proc({ on: 'cast', of: ['meteor'], chance: 1, everyMs: 1000, then: [{ t: 'cooldown', of: ['blink'] }] })),
  knack('orb', 'Greater Orb', 'The radius of Frozen Orb is increased by 1.5 m.', ability(['slow_moon'], { radius: 1.5 })),
  knack('longbow', 'Long Range', 'The range of Quick Shot and Aimed Shot is increased by 4 m.', ability(['quick_shot', 'aimed_shot'], { range: 4 })),
  knack('crossbow', 'Crippling Bolt', 'Enemies knocked back by Piercing Bolt are slowed for 3 sec.', { t: 'also', of: 'through_the_lot', effects: [{ t: 'aura', aura: 'hamstrung', on: 'target' }] }),
];
export const KNACKS: Readonly<Record<string, KnackDef>> = Object.fromEntries(ALL.map((k) => [k.id, k]));
export const knackOf = (kit: KitId): KnackDef | undefined => KNACKS[`knack_${kit}`];

/** So long somebody fights with a kind of weapon until it has nothing more to hide from him. */
export const MASTER_MS = 4 * 3_600_000;
/** By weapon: milliseconds fought with it. Nothing is counted beyond the end. */
export type Mastery = Readonly<Record<string, number>>;
export const masteredShare = (m: Mastery | undefined, kit: KitId): number => Math.min(1, (m?.[kit] ?? 0) / MASTER_MS);
export const isAwake = (m: Mastery | undefined, kit: KitId): boolean => masteredShare(m, kit) >= 1;
/** So much more has been fought with it. `woke`: this was the last of it. */
export function practise(m: Mastery, kit: KitId, ms: number): { mastery: Mastery; woke: boolean } {
  const had = m[kit] ?? 0;
  if (!knackOf(kit) || ms <= 0 || had >= MASTER_MS) return { mastery: m, woke: false };
  const now = Math.min(MASTER_MS, Math.round(had + ms));
  return { mastery: { ...m, [kit]: now }, woke: now >= MASTER_MS };
}

/** One object for one set of talents: what is worked out from them is remembered by the object. */
const together = new WeakMap<Talents, Map<string, Talents>>();
/** What somebody has learned, and what the weapon in his hands adds, if it is awake. Client and server ask the same way. */
export function withKnack(classId: ClassId, known: Known, talents: Talents, mastery: Mastery | undefined): Talents {
  const kit = kitKnown(classId, known), k = knackOf(kit);
  if (!k || !isAwake(mastery, kit)) return talents;
  let mine = together.get(talents);
  if (!mine) together.set(talents, mine = new Map());
  let t = mine.get(k.id);
  if (!t) mine.set(k.id, t = { ...talents, [k.id]: 1 });
  return t;
}
