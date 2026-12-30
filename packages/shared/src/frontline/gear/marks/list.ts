import type { AuraDef, ClassId, Effect } from '../../../data/types.ts';
import type { FieldDef } from '../../../data/fields.ts';
import type { ItemSlot } from '../../../items/types.ts';
import { ability, proc, self, stats } from '../../../talents/kit.ts';
import type { TalentMod } from '../../../talents/types.ts';

/**
 * Marks: what somebody has burnt, cut or sewn into a piece of gear. One to a piece, and each belongs to one part of it: a weapon says
 * how one strikes, a chest how one is struck, boots how one moves. Every one of them takes away as much as it gives. None makes
 * anybody stronger: tests/bots/frontMarks.ts holds each of them, alone and together, to what the same person does without it.
 *
 * A lining is a mark one wears three of, on head, hands and legs: together they halve one kind of harm.
 */
export type MarkPart = 'weapon' | 'chest' | 'feet' | 'lining';
export interface MarkDef {
  readonly id: string; readonly name: string; readonly part: MarkPart;
  /** The rare thing it is made of (stuff.ts). */ readonly of: string;
  /** What one gets, what it costs, each in one line. `n`: so many pieces of it (linings). */ gives(c: ClassId, n: number): string; costs(c: ClassId, n: number): string;
  mods(c: ClassId, n: number): readonly TalentMod[];
  /** The colour it has on the thing and in the fight. */ readonly tint: string;
}
export const PART_SLOTS: Readonly<Record<MarkPart, readonly ItemSlot[]>> = { weapon: ['mainhand', 'twohand'], chest: ['chest'], feet: ['feet'], lining: ['head', 'hands', 'legs'] };
export const PART_NAMES: Readonly<Record<MarkPart, string>> = { weapon: 'Weapon', chest: 'Chest', feet: 'Feet', lining: 'Head, hands and legs' };
/** So many pieces of a lining there are places for. */
export const LINED = 3;

// ── The same thing, by whatever name a class has for it. The other weapon's abilities stand for these, and are meant as well (talents/mods.ts). ──
const LEAP: Readonly<Record<ClassId, readonly [string, string]>> = { warrior: ['rush', 'Rush'], mage: ['blink', 'Blink'], ranger: ['disengage', 'Disengage'] };
const HUSHES: Readonly<Record<ClassId, readonly [readonly string[], string]>> = { warrior: [['shield_bash', 'hook_and_haul'], 'Shield Bash or Axe Hook'], mage: [['hush'], 'Hush'], ranger: [['rattling_shot'], 'Rattling Shot'] };
const GREAT: Readonly<Record<ClassId, readonly [string, string]>> = { warrior: ['shield_slam', 'Shield Slam or Felling Blow'], mage: ['meteor', 'Meteor or Frozen Orb'], ranger: ['aimed_shot', 'Aimed Shot or Piercing Bolt'] };
/** Blows at one enemy. */
const SINGLE: Readonly<Record<ClassId, readonly string[]>> = { warrior: ['savage_strike', 'shield_bash', 'shield_slam', 'put_down', 'split_plate', 'hobble', 'gut', 'harvest', 'hail'], mage: ['firebolt', 'arcane_blast', 'rime_lance', 'splinters', 'stillness'], ranger: ['quick_shot', 'aimed_shot', 'poison_arrow', 'last_word', 'long_knife', 'flense'] };
const WIDE: Readonly<Record<ClassId, readonly string[]>> = { warrior: ['cleave', 'reaping_wheel'], mage: ['frost_nova', 'meteor', 'flashfire'], ranger: ['volley', 'through', 'knife_dance'] };
const RES: Readonly<Record<ClassId, string>> = { warrior: 'Rage', mage: 'Mana', ranger: 'Focus' };
const also = (of: readonly string[], ...effects: Effect[]): TalentMod[] => of.map((id) => ({ t: 'also', of: id, effects }));
const pct = (v: number): string => `${Math.round(Math.abs(v) * 100)}%`;
const mark = (d: Omit<MarkDef, 'gives' | 'costs'> & { gives: string | MarkDef['gives']; costs: string | MarkDef['costs'] }): MarkDef => { const { gives, costs } = d; return { ...d, gives: typeof gives === 'string' ? () => gives : gives, costs: typeof costs === 'string' ? () => costs : costs }; };

const SPILL = { share: 0.32, less: 0.13 }, MERCY = { more: 0.3, less: 0.13 }, ONE = { more: { warrior: 0.45, mage: 0.15, ranger: 0.35 }, less: 0.13 } as const, BREAD = { share: 0.08, own: 0.4, less: 0.1 };
const WEIGHT = 0.1, RING = 0.05, NAIL = 0.06;
/** What has to be added to come out this much above what it was, when everything else has become less. */
const over = (more: number, less: number): number => (1 + more) / (1 - less) - 1;
/** What a lining takes off is much, and so is what it costs, or whoever wears one among singers would be twice what he is. The dead under the stones strike with more than cold, so that against them it does less, and costs less. */
const LINE = { off: [0, 0.14, 0.3, 0.5] } as const;
const at = (n: number): 0 | 1 | 2 | 3 => Math.max(0, Math.min(LINED, Math.round(n))) as 0 | 1 | 2 | 3;
const lining = (id: string, name: string, of: string, tint: string, what: string, mod: 'takenFire' | 'takenShadow', less: number): MarkDef => ({
  id, name, part: 'lining', of, tint,
  gives: (_, n) => `${what} damage taken reduced by ${pct(LINE.off[at(n)])}`, costs: (_, n) => `Damage dealt reduced by ${pct(less * at(n))}`,
  mods: (_, n) => [self({ [mod]: -LINE.off[at(n)], done: -less * at(n) })],
});

export const MARK_LIST: readonly MarkDef[] = [
  // ── How one strikes ──
  mark({ id: 'spill', name: 'Cleave', part: 'weapon', of: 'split_tusk', tint: '#c8552e',
    gives: `Your single-target attacks also deal ${pct(SPILL.share)} of their damage to two enemies nearby`, costs: `Damage dealt reduced by ${pct(SPILL.less)}`,
    mods: (c) => [...also(SINGLE[c], { t: 'splash', share: SPILL.share, r: 5, max: 2 }), self({ done: -SPILL.less })] }),
  mark({ id: 'mercy', name: 'Execution', part: 'weapon', of: 'ledge_claw', tint: '#d8d2c0',
    gives: `You deal ${pct(MERCY.more)} more damage to enemies below 35% health`, costs: `You deal ${pct(MERCY.less)} less damage to all others`,
    mods: () => [{ t: 'vs', state: 'weak', share: over(MERCY.more, MERCY.less) }, self({ done: -MERCY.less })] }),
  mark({ id: 'tongue', name: 'Silence', part: 'weapon', of: 'cut_tongue', tint: '#9a6bd0',
    gives: (c) => `Interrupting a cast with ${HUSHES[c][1]} stuns all enemies within 6 m for 1.5 sec`, costs: `Its cooldown is 8 sec longer, and damage dealt is reduced by ${pct(NAIL)}`,
    mods: (c) => [proc({ on: 'interrupt', of: HUSHES[c][0], chance: 1, everyMs: 1000, then: [{ t: 'field', field: 'mark_silence' }] }), ability(HUSHES[c][0].slice(0, 1), { cooldownMs: 8000 }), self({ done: -NAIL })] }),
  mark({ id: 'one_blow', name: 'Power', part: 'weapon', of: 'great_knuckle', tint: '#e0a03c',
    gives: (c) => `${GREAT[c][1]} deals ${pct(ONE.more[c])} more damage`, costs: (c) => `It ${c === 'ranger' ? 'costs 25% more Focus' : 'has a 3 sec longer cooldown'}, and all other damage is reduced by ${pct(ONE.less)}`,
    mods: (c) => [ability([GREAT[c][0]], { might: over(ONE.more[c], ONE.less), ...(c === 'ranger' ? { cost: 0.25 } : { cooldownMs: 3000 }) }), self({ done: -ONE.less })] }),
  mark({ id: 'bread', name: 'Healing', part: 'weapon', of: 'shared_cup', tint: '#7fc46a',
    gives: `${pct(BREAD.share)} of your ability damage heals the friend nearby with the lowest health. You are healed for less than half as much`, costs: `Damage dealt reduced by ${pct(BREAD.less)}`,
    mods: (c) => [...also([...SINGLE[c], ...WIDE[c]], { t: 'kindle', share: BREAD.share, r: 25, own: BREAD.own }), self({ done: -BREAD.less })] }),
  mark({ id: 'counterweight', name: 'Desperation', part: 'weapon', of: 'dead_weight', tint: '#c9a23a',
    gives: 'When you fall below 35% health, you deal 25% more damage for 10 sec. Once every 45 sec', costs: `Otherwise damage dealt is reduced by ${pct(WEIGHT)}`,
    mods: () => [proc({ on: 'low', chance: 1, everyMs: 45_000, then: [{ t: 'aura', aura: 'mark_heavy', on: 'self' }] }), self({ done: -WEIGHT })] }),
  mark({ id: 'open_ring', name: 'Exposure', part: 'weapon', of: 'cold_punch', tint: '#9fb4c0',
    gives: 'Your critical hits make the target take 4% more damage for 8 sec', costs: `Damage dealt reduced by ${pct(RING)}`,
    mods: () => [proc({ on: 'crit', chance: 1, everyMs: 1000, then: [{ t: 'aura', aura: 'mark_opened', on: 'target' }] }), self({ done: -RING })] }),
  // ── How one is struck ──
  mark({ id: 'give_back', name: 'Thorns', part: 'chest', of: 'salt_horn', tint: '#b8c4c8',
    gives: 'Enemies that hit you take damage, up to once per second', costs: 'Damage taken increased by 7%',
    mods: () => [proc({ on: 'hurt', chance: 1, everyMs: 1000, then: [{ t: 'damage', base: 2, coeff: 0.13, threat: 1.5 }] }), self({ taken: 0.07 })] }),
  mark({ id: 'last_candle', name: 'Warding', part: 'chest', of: 'unlit_wick', tint: '#ffd27a',
    gives: 'When you fall below 35% health, you gain a shield worth 11% of your health for 8 sec. Once per minute', costs: 'Maximum health reduced by 10%',
    mods: () => [proc({ on: 'low', chance: 1, everyMs: 60_000, then: [{ t: 'aura', aura: 'mark_candle', on: 'self' }] }), stats({ hp: -0.1 })] }),
  mark({ id: 'broad_back', name: 'Guardian', part: 'chest', of: 'bread_paw', tint: '#a0703c',
    gives: 'Threat increased by 80%, damage taken reduced by 9%', costs: 'Damage dealt reduced by 12%',
    mods: () => [self({ threat: 0.8, taken: -0.09, done: -0.12 })] }),
  mark({ id: 'nobody', name: 'Shadow', part: 'chest', of: 'far_eyes_knot', tint: '#5f7f8c',
    gives: 'Threat reduced by 50%. When you fall below 35% health, enemies lose most of their threat on you. Once per minute', costs: 'Maximum health reduced by 6%',
    mods: () => [self({ threat: -0.5 }), proc({ on: 'low', chance: 1, everyMs: 60_000, then: [{ t: 'calm', share: 0.15 }, { t: 'aura', aura: 'mark_unseen', on: 'self' }] }), stats({ hp: -0.06 })] }),
  mark({ id: 'blood_price', name: 'Vengeance', part: 'chest', of: 'door_chain', tint: '#b02a3a',
    gives: (c) => `Every hit you take gives you ${BLOOD[c].hurt} ${RES[c]}, up to once per second`, costs: (c) => (c === 'warrior' ? 'Your weapon attacks generate 4 less Rage' : `${RES[c]} regeneration reduced by ${BLOOD[c].less} per second`),
    mods: (c) => [proc({ on: 'hurt', chance: 1, everyMs: 1000, then: [{ t: 'resource', amount: BLOOD[c].hurt }] }), self(c === 'warrior' ? { autoGain: -4 } : { regen: -BLOOD[c].less })] }),
  // ── How one moves ──
  mark({ id: 'restless', name: 'Swiftness', part: 'feet', of: 'crown_point', tint: '#e0683c',
    gives: (c) => `The cooldown of ${LEAP[c][1]} is reduced by 5 sec`, costs: 'Maximum health reduced by 6%',
    mods: (c) => [ability([LEAP[c][0]], { cooldownMs: -5000 }), stats({ hp: -0.06 })] }),
  mark({ id: 'cold_feet', name: 'Frost', part: 'feet', of: 'sleepers_heel', tint: '#8fc6e8',
    gives: (c) => `${LEAP[c][1]} leaves ice on the ground ${c === 'warrior' ? 'where you land' : 'where you stood'} for 5 sec. Enemies on it are slowed`, costs: (c) => `The cooldown of ${LEAP[c][1]} is 3 sec longer, and maximum health is reduced by 2%`,
    mods: (c) => [proc({ on: 'cast', of: [LEAP[c][0]], chance: 1, everyMs: 500, then: [{ t: 'field', field: 'mark_ice' }] }), ability([LEAP[c][0]], { cooldownMs: 3000 }), stats({ hp: -0.02 })] }),
  mark({ id: 'not_there', name: 'Evasion', part: 'feet', of: 'ninth_ear', tint: '#7d8796',
    gives: (c) => `7% chance to dodge attacks. Every dodge reduces the cooldown of ${LEAP[c][1]} by 3 sec`, costs: 'Armor reduced by 34%',
    mods: (c) => [self({ dodge: 0.07 }), proc({ on: 'dodge', chance: 1, everyMs: 500, then: [{ t: 'cooldown', of: [LEAP[c][0]], ms: 3000 }] }), stats({ armor: -0.34 })] }),
  // ── What one is lined with ──
  lining('ash_lining', 'Fire Lining', 'singers_ash', '#ff8a3c', 'Fire', 'takenFire', 0.11),
  lining('night_lining', 'Shadow Lining', 'eaten_light', '#8a6cff', 'Shadow', 'takenShadow', 0.06),
];
const BLOOD: Readonly<Record<ClassId, { hurt: number; less: number }>> = { warrior: { hurt: 4, less: 0 }, mage: { hurt: 3, less: 1 }, ranger: { hurt: 4, less: 2.5 } };

export const MARK_AURAS: readonly AuraDef[] = [
  { id: 'mark_candle', name: 'Warding', desc: 'Absorbs damage.', school: 'holy', harmful: false, durationMs: 8000, maxStacks: 1, absorb: { base: 0, coeff: 0, hp: 0.11 } },
  { id: 'mark_unseen', name: 'Shadow', desc: 'Movement speed {speed}.', school: 'arcane', harmful: false, durationMs: 4000, maxStacks: 1, speedMult: 1.25 },
  { id: 'mark_heavy', name: 'Desperation', desc: 'Damage dealt {done}.', school: 'physical', harmful: false, durationMs: 10_000, maxStacks: 1, damageDoneMult: 1.25 / (1 - WEIGHT) },
  { id: 'mark_opened', name: 'Exposure', desc: 'Damage taken {taken}.', school: 'physical', harmful: true, durationMs: 8000, maxStacks: 1, damageTakenMult: 1.04 },
  { id: 'mark_struck_dumb', name: 'Stunned', desc: 'Stunned.', school: 'arcane', harmful: true, durationMs: 1500, maxStacks: 1, stun: true },
  { id: 'mark_frozen_ground', name: 'Slowed', desc: 'Movement speed {speed}.', school: 'frost', harmful: true, durationMs: 1200, maxStacks: 1, speedMult: 0.5 },
];
export const MARK_FIELDS: readonly FieldDef[] = [
  { id: 'mark_silence', name: 'Silence', school: 'arcane', r: 6, ms: 300, everyMs: 200, max: 6, for: 'foes', effects: [{ t: 'aura', aura: 'mark_struck_dumb', on: 'target' }] },
  { id: 'mark_ice', name: 'Frost', school: 'frost', r: 4.5, ms: 5000, everyMs: 500, max: 8, for: 'foes', effects: [{ t: 'aura', aura: 'mark_frozen_ground', on: 'target' }] },
];
