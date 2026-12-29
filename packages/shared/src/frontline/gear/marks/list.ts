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
export const PART_NAMES: Readonly<Record<MarkPart, string>> = { weapon: 'On a weapon', chest: 'On a chest piece', feet: 'On boots', lining: 'On head, hands and legs' };
/** So many pieces of a lining there are places for. */
export const LINED = 3;

// ── The same thing, by whatever name a class has for it. The other weapon's abilities stand for these, and are meant as well (talents/mods.ts). ──
const LEAP: Readonly<Record<ClassId, readonly [string, string]>> = { warrior: ['rush', 'Rush'], mage: ['blink', 'Blink'], ranger: ['disengage', 'Disengage'] };
const HUSHES: Readonly<Record<ClassId, readonly [readonly string[], string]>> = { warrior: [['shield_bash', 'hook_and_haul'], 'Shield Bash or Hook and Haul'], mage: [['hush'], 'Hush'], ranger: [['rattling_shot'], 'Rattling Shot'] };
const GREAT: Readonly<Record<ClassId, readonly [string, string]>> = { warrior: ['shield_slam', 'Shield Slam or Fell'], mage: ['meteor', 'Meteor or The Slow Moon'], ranger: ['aimed_shot', 'Aimed Shot or Through the Lot'] };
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
  gives: (_, n) => `${what} does you ${pct(LINE.off[at(n)])} less harm`, costs: (_, n) => `You hit ${pct(less * at(n))} less hard`,
  mods: (_, n) => [self({ [mod]: -LINE.off[at(n)], done: -less * at(n) })],
});

export const MARK_LIST: readonly MarkDef[] = [
  // ── How one strikes ──
  mark({ id: 'spill', name: 'Spill', part: 'weapon', of: 'split_tusk', tint: '#c8552e',
    gives: `Your blows at one enemy spill over: ${pct(SPILL.share)} of the harm goes to two more beside him`, costs: `Everything you do is ${pct(SPILL.less)} weaker`,
    mods: (c) => [...also(SINGLE[c], { t: 'splash', share: SPILL.share, r: 5, max: 2 }), self({ done: -SPILL.less })] }),
  mark({ id: 'mercy', name: 'Mercy Stroke', part: 'weapon', of: 'ledge_claw', tint: '#d8d2c0',
    gives: `Whoever has less than 35% of his health left gets ${pct(MERCY.more)} more from you`, costs: `Everybody else gets ${pct(MERCY.less)} less`,
    mods: () => [{ t: 'vs', state: 'weak', share: over(MERCY.more, MERCY.less) }, self({ done: -MERCY.less })] }),
  mark({ id: 'tongue', name: 'Tongue Nail', part: 'weapon', of: 'cut_tongue', tint: '#9a6bd0',
    gives: (c) => `Cut a cast short with ${HUSHES[c][1]}, and everybody within 6 m of him is stunned for 1.5 sec`, costs: `That takes 8 sec longer to come back, and you hit ${pct(NAIL)} less hard`,
    mods: (c) => [proc({ on: 'interrupt', of: HUSHES[c][0], chance: 1, everyMs: 1000, then: [{ t: 'field', field: 'mark_silence' }] }), ability(HUSHES[c][0].slice(0, 1), { cooldownMs: 8000 }), self({ done: -NAIL })] }),
  mark({ id: 'one_blow', name: 'One Good Blow', part: 'weapon', of: 'great_knuckle', tint: '#e0a03c',
    gives: (c) => `${GREAT[c][1]} does ${pct(ONE.more[c])} more`, costs: (c) => `It ${c === 'ranger' ? 'costs a quarter more Focus' : 'takes 3 sec longer to come back'}, and everything else you do is ${pct(ONE.less)} weaker`,
    mods: (c) => [ability([GREAT[c][0]], { might: over(ONE.more[c], ONE.less), ...(c === 'ranger' ? { cost: 0.25 } : { cooldownMs: 3000 }) }), self({ done: -ONE.less })] }),
  mark({ id: 'bread', name: 'Shared Bread', part: 'weapon', of: 'shared_cup', tint: '#7fc46a',
    gives: `${pct(BREAD.share)} of the harm your abilities do heals whoever near you is worst off. Yourself too, but less than half as much`, costs: `You do ${pct(BREAD.less)} less of it`,
    mods: (c) => [...also([...SINGLE[c], ...WIDE[c]], { t: 'kindle', share: BREAD.share, r: 25, own: BREAD.own }), self({ done: -BREAD.less })] }),
  mark({ id: 'counterweight', name: 'Counterweight', part: 'weapon', of: 'dead_weight', tint: '#c9a23a',
    gives: `Fall below 35% of your health, and you hit 25% harder for 10 sec, once in 45 sec`, costs: `Otherwise you hit ${pct(WEIGHT)} less hard`,
    mods: () => [proc({ on: 'low', chance: 1, everyMs: 45_000, then: [{ t: 'aura', aura: 'mark_heavy', on: 'self' }] }), self({ done: -WEIGHT })] }),
  mark({ id: 'open_ring', name: 'The Open Ring', part: 'weapon', of: 'cold_punch', tint: '#9fb4c0',
    gives: 'Your critical hits find the gap: for 8 sec he takes 4% more harm from everybody', costs: `You hit ${pct(RING)} less hard`,
    mods: () => [proc({ on: 'crit', chance: 1, everyMs: 1000, then: [{ t: 'aura', aura: 'mark_opened', on: 'target' }] }), self({ done: -RING })] }),
  // ── How one is struck ──
  mark({ id: 'give_back', name: 'Give It Back', part: 'chest', of: 'salt_horn', tint: '#b8c4c8',
    gives: 'Whoever hurts you is hurt himself, once a second at most', costs: 'You take 7% more harm',
    mods: () => [proc({ on: 'hurt', chance: 1, everyMs: 1000, then: [{ t: 'damage', base: 2, coeff: 0.13, threat: 1.5 }] }), self({ taken: 0.07 })] }),
  mark({ id: 'last_candle', name: 'Last Candle', part: 'chest', of: 'unlit_wick', tint: '#ffd27a',
    gives: 'Fall below 35% of your health, and a light swallows the next blows for 8 sec: up to a ninth of your health. Once a minute', costs: 'You have 10% less health',
    mods: () => [proc({ on: 'low', chance: 1, everyMs: 60_000, then: [{ t: 'aura', aura: 'mark_candle', on: 'self' }] }), stats({ hp: -0.1 })] }),
  mark({ id: 'broad_back', name: 'Broad Back', part: 'chest', of: 'bread_paw', tint: '#a0703c',
    gives: 'Everything looks at you first: 80% more threat, and you take 9% less harm', costs: 'You hit 12% less hard',
    mods: () => [self({ threat: 0.8, taken: -0.09, done: -0.12 })] }),
  mark({ id: 'nobody', name: 'Nobody There', part: 'chest', of: 'far_eyes_knot', tint: '#5f7f8c',
    gives: 'Half the threat. Fall below 35% of your health, and whoever is after you forgets nearly all of it, once a minute', costs: 'You have 6% less health',
    mods: () => [self({ threat: -0.5 }), proc({ on: 'low', chance: 1, everyMs: 60_000, then: [{ t: 'calm', share: 0.15 }, { t: 'aura', aura: 'mark_unseen', on: 'self' }] }), stats({ hp: -0.06 })] }),
  mark({ id: 'blood_price', name: 'Blood Price', part: 'chest', of: 'door_chain', tint: '#b02a3a',
    gives: (c) => `Every blow you take gives you ${BLOOD[c].hurt} ${RES[c]}, once a second at most`, costs: (c) => (c === 'warrior' ? 'Your own blows with the weapon give 4 Rage less' : `${RES[c]} comes back by itself more slowly: ${BLOOD[c].less} a second less`),
    mods: (c) => [proc({ on: 'hurt', chance: 1, everyMs: 1000, then: [{ t: 'resource', amount: BLOOD[c].hurt }] }), self(c === 'warrior' ? { autoGain: -4 } : { regen: -BLOOD[c].less })] }),
  // ── How one moves ──
  mark({ id: 'restless', name: 'Restless', part: 'feet', of: 'crown_point', tint: '#e0683c',
    gives: (c) => `${LEAP[c][1]} comes back 5 sec sooner`, costs: 'You have 6% less health',
    mods: (c) => [ability([LEAP[c][0]], { cooldownMs: -5000 }), stats({ hp: -0.06 })] }),
  mark({ id: 'cold_feet', name: 'Cold Feet', part: 'feet', of: 'sleepers_heel', tint: '#8fc6e8',
    gives: (c) => `${LEAP[c][1]} leaves the ground frozen ${c === 'warrior' ? 'where you land' : 'where you stood'}: whoever steps on it within 5 sec wades`, costs: (c) => `${LEAP[c][1]} takes 3 sec longer to come back, and you have 2% less health`,
    mods: (c) => [proc({ on: 'cast', of: [LEAP[c][0]], chance: 1, everyMs: 500, then: [{ t: 'field', field: 'mark_ice' }] }), ability([LEAP[c][0]], { cooldownMs: 3000 }), stats({ hp: -0.02 })] }),
  mark({ id: 'not_there', name: 'Not Where You Look', part: 'feet', of: 'ninth_ear', tint: '#7d8796',
    gives: (c) => `One plain blow in fourteen misses you, and every miss brings ${LEAP[c][1]} back 3 sec sooner`, costs: 'You have a third less armour',
    mods: (c) => [self({ dodge: 0.07 }), proc({ on: 'dodge', chance: 1, everyMs: 500, then: [{ t: 'cooldown', of: [LEAP[c][0]], ms: 3000 }] }), stats({ armor: -0.34 })] }),
  // ── What one is lined with ──
  lining('ash_lining', 'Ash Lining', 'singers_ash', '#ff8a3c', 'Fire', 'takenFire', 0.11),
  lining('night_lining', 'Night Lining', 'eaten_light', '#8a6cff', 'What comes from under the stones', 'takenShadow', 0.06),
];
const BLOOD: Readonly<Record<ClassId, { hurt: number; less: number }>> = { warrior: { hurt: 4, less: 0 }, mage: { hurt: 3, less: 1 }, ranger: { hurt: 4, less: 2.5 } };

export const MARK_AURAS: readonly AuraDef[] = [
  { id: 'mark_candle', name: 'Last Candle', desc: 'A light that swallows blows until it is gone.', school: 'holy', harmful: false, durationMs: 8000, maxStacks: 1, absorb: { base: 0, coeff: 0, hp: 0.11 } },
  { id: 'mark_unseen', name: 'Nobody There', desc: 'Movement speed {speed}.', school: 'arcane', harmful: false, durationMs: 4000, maxStacks: 1, speedMult: 1.25 },
  { id: 'mark_heavy', name: 'Counterweight', desc: 'Damage dealt {done}.', school: 'physical', harmful: false, durationMs: 10_000, maxStacks: 1, damageDoneMult: 1.25 / (1 - WEIGHT) },
  { id: 'mark_opened', name: 'The Open Ring', desc: 'Damage taken {taken}.', school: 'physical', harmful: true, durationMs: 8000, maxStacks: 1, damageTakenMult: 1.04 },
  { id: 'mark_struck_dumb', name: 'Struck Dumb', desc: 'Stunned.', school: 'arcane', harmful: true, durationMs: 1500, maxStacks: 1, stun: true },
  { id: 'mark_frozen_ground', name: 'On the Ice', desc: 'Movement speed {speed}.', school: 'frost', harmful: true, durationMs: 1200, maxStacks: 1, speedMult: 0.5 },
];
export const MARK_FIELDS: readonly FieldDef[] = [
  { id: 'mark_silence', name: 'Tongue Nail', school: 'arcane', r: 6, ms: 300, everyMs: 200, max: 6, for: 'foes', effects: [{ t: 'aura', aura: 'mark_struck_dumb', on: 'target' }] },
  { id: 'mark_ice', name: 'Cold Feet', school: 'frost', r: 4.5, ms: 5000, everyMs: 500, max: 8, for: 'foes', effects: [{ t: 'aura', aura: 'mark_frozen_ground', on: 'target' }] },
];
