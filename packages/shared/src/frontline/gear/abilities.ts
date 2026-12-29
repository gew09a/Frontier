import { MELEE, SHOT, SPELL } from '../../data/abilities/kit.ts';
import type { FieldDef } from '../../data/fields.ts';
import type { AuraDef, PlayerAbilityDef } from '../../data/types.ts';
import { CHORUS_ABILITIES } from './chorus.ts';
import { MARK_AURAS, MARK_FIELDS } from './marks/list.ts';

/** What a weapon can do that another cannot (kits.ts). Only the second world knows these. */
export const KIT_ABILITIES: readonly PlayerAbilityDef[] = [
  // ── Great axe: a long haft, a beard to hook with, and all of one's weight ──
  {
    ...MELEE, id: 'hook_and_haul', name: 'Hook and Haul', classId: 'warrior', slot: 3, levelReq: 1, standsFor: 'shield_bash',
    desc: 'Catch an enemy up to {range} m away with the beard of the axe and haul it in front of your feet. Ends whatever it was casting, deals {dmg} damage, and leaves it stumbling for {sec} sec. Builds {gain} Rage.',
    range: 13, cooldownMs: 14_000, gcd: false, impactDelayMs: 170,
    effects: [{ t: 'interrupt', lockoutMs: 3000 }, { t: 'haul', distance: 12, seconds: 0.42, hop: 0.7 }, { t: 'damage', base: 4, coeff: 0.4, threat: 1.5 }, { t: 'aura', aura: 'hauled', on: 'target' }, { t: 'resource', amount: 10 }],
    fx: { cast: 'swing', tier: 'medium' },
  },
  {
    ...MELEE, id: 'fell', name: 'Fell', classId: 'warrior', slot: 4, levelReq: 1, standsFor: 'shield_slam',
    desc: 'All the way back, all the way down, as if it were a tree. {dmg} damage to everything in the way of the blade, 6 m deep, and it goes to the ground for {sec} sec.',
    area: { k: 'line', r: 6, width: 2.6, maxTargets: 6 }, range: 4, cost: 15, cooldownMs: 9000, impactDelayMs: 520,
    effects: [{ t: 'damage', base: 9, coeff: 1, threat: 1.5 }, { t: 'aura', aura: 'felled', on: 'target' }],
    fx: { cast: 'slam', tier: 'large' },
  },
  // ── Frost orb: it does the standing still, so that he need not ──
  {
    ...SPELL, id: 'cold_needles', name: 'Cold Needles', classId: 'mage', slot: 1, levelReq: 1, standsFor: 'firebolt',
    desc: '{n} needles off the rim of the orb, {dmg} damage each. Whoever they stick in wades for {sec} sec. No need to stand still for it.',
    school: 'frost', cost: 10, projectileSpeed: 36, repeat: { times: 3, everyMs: 130 },
    effects: [{ t: 'damage', base: 2, coeff: 0.19 }, { t: 'aura', aura: 'needled', on: 'target' }],
    fx: { cast: 'throw', tier: 'small' },
  },
  {
    ...SPELL, id: 'slow_moon', name: 'The Slow Moon', classId: 'mage', slot: 6, levelReq: 1, standsFor: 'meteor',
    desc: 'Let go of the cold in the orb. It hangs over the target for {sec} sec and bites everything within {r} m, {dmg} damage at a time. Then it falls, and whoever is under it does not move.',
    school: 'frost', cooldownMs: 16_000, cost: 30,
    effects: [{ t: 'field', field: 'slow_moon' }],
    fx: { cast: 'throw', tier: 'large' },
  },
  // ── Heavy crossbow: stand, crank, and nothing stays where it was ──
  {
    ...SHOT, id: 'crank_bolt', name: 'Crank and Loose', classId: 'ranger', slot: 1, levelReq: 1, standsFor: 'quick_shot',
    desc: 'Wind it, and let it go: {dmg} damage, and the target is pushed back a step. Builds {gain} Focus.',
    range: 23, castMs: 900, projectileSpeed: 70,
    effects: [{ t: 'damage', base: 10, coeff: 0.78 }, { t: 'haul', distance: -1.8, seconds: 0.16, hop: 0.7 }, { t: 'resource', amount: 32 }],
    fx: { cast: 'shoot', tier: 'medium' },
  },
  {
    ...SHOT, id: 'through_the_lot', name: 'Through the Lot', classId: 'ranger', slot: 2, levelReq: 1, standsFor: 'aimed_shot',
    desc: 'A bolt as thick as a thumb. It does not care how many of them there are: {dmg} damage to everything on a line of {r} m, and all of them go back with it.',
    area: { k: 'line', r: 23, width: 2.4, maxTargets: 8 }, range: 23, castMs: 1300, cost: 55, projectileSpeed: 0, impactDelayMs: 130,
    effects: [{ t: 'damage', base: 22, coeff: 1.7 }, { t: 'haul', distance: -4, seconds: 0.26, hop: 1.8 }],
    fx: { cast: 'shoot', tier: 'large' },
  },
  // ── A brute's maul: a boulder on a tree. Nobody of our size would have made it, and for a while nobody is asked ──
  {
    ...MELEE, id: 'maul_crush', name: 'Bring It Down', classId: 'warrior', anyone: true, slot: 3, levelReq: 1,
    desc: 'Get it up there somehow, and let it fall. {dmg} damage to everything within {r} m in front of you, and nobody who is under it gets up for {sec} sec.',
    target: 'none', area: { k: 'frontCone', r: 5, angle: Math.PI * 0.7, maxTargets: 8 }, range: 0, cooldownMs: 2600, impactDelayMs: 620,
    effects: [{ t: 'damage', base: 14, coeff: 1.75, threat: 1.5 }, { t: 'aura', aura: 'felled', on: 'target' }],
    fx: { cast: 'slam', tier: 'large' },
  },
  {
    ...MELEE, id: 'maul_hurl', name: 'Let Go', classId: 'warrior', anyone: true, slot: 4, levelReq: 1,
    desc: 'Twice round, and let go. It flies up to {range} m and comes apart on whoever is there: {dmg} damage to everything within {r} m of him. Then it is gone.',
    area: { k: 'aroundTarget', r: 4, maxTargets: 8 }, range: 18, projectileSpeed: 24, cooldownMs: 1000,
    effects: [{ t: 'damage', base: 20, coeff: 2.4 }, { t: 'aura', aura: 'felled', on: 'target' }],
    fx: { cast: 'throw', tier: 'large' },
  },
  ...CHORUS_ABILITIES,
];
const foe = { harmful: true, maxStacks: 1, school: 'physical' } as const;
export const KIT_AURAS: readonly AuraDef[] = [
  // As long as it lasts it is in the hands; every blow takes one off (server/src/world/frontline/gear/arms.ts), and at none it comes apart.
  { harmful: false, maxStacks: 8, school: 'physical', id: 'arms_brutes_maul', name: 'Brute\'s Maul', desc: 'So many blows are left in it. Letting go of it is one, and the last.', durationMs: 0, innate: true, whole: true, empowers: { of: ['maul_crush'], spent: false } },
  { ...foe, id: 'hauled', name: 'Off Balance', desc: 'Stumbling.', durationMs: 900, stun: true },
  { ...foe, school: 'frost', id: 'moonstruck', name: 'Moonstruck', desc: 'Frozen to the spot.', durationMs: 1400, stun: true },
  { ...foe, id: 'felled', name: 'Felled', desc: 'On the ground.', durationMs: 1000, stun: true },
  { ...foe, school: 'frost', id: 'needled', name: 'Wading', desc: 'Movement speed {speed}.', durationMs: 600, speedMult: 0.79 },
  // Of the old world, and shorter or longer over here (HERE, below).
  { ...foe, id: 'shield_bash_stun', name: 'Bashed', desc: 'Stunned.', durationMs: 1000, stun: true },
  { ...foe, school: 'arcane', id: 'lulled', name: 'Lulled', desc: 'Asleep. Any damage wakes it.', durationMs: 9000, stun: true, fragile: true },
  { ...foe, id: 'pinned', name: 'Nailed Down', desc: 'Movement speed {speed}.', durationMs: 5000, speedMult: 0.15 },
  { ...foe, school: 'nature', id: 'poison_arrow', name: 'Poison', desc: 'Nature damage over time.', durationMs: 9000, tag: 'poisoned', tick: { everyMs: 1500, kind: 'damage', base: 2, coeff: 0.33 } },
  { ...foe, id: 'gutted', name: 'Gutted', desc: 'Bleeding heavily.', durationMs: 12_000, tag: 'bleeding', tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.12 } },
  { harmful: false, maxStacks: 1, school: 'physical', id: 'roused', name: 'Roused', desc: 'Damage dealt {done}.', durationMs: 10_000, damageDoneMult: 1.06 },
  ...MARK_AURAS,
];

export const KIT_FIELDS: readonly FieldDef[] = [
  { id: 'slow_moon', name: 'The Slow Moon', school: 'frost', r: 6, ms: 6000, everyMs: 750, max: 8, for: 'foes', effects: [{ t: 'damage', base: 2.2, coeff: 0.23 }, { t: 'aura', aura: 'chilled', on: 'target' }], finale: [{ t: 'damage', base: 7, coeff: 0.8 }, { t: 'aura', aura: 'moonstruck', on: 'target' }] },
  ...MARK_FIELDS,
];

/**
 * What is another number over here than in the old world, so that two of theirs at once are the same fight for every class and either weapon.
 * Somebody alone meets two all the time. Measured with tests/bots/frontEven.ts; whoever changes one of these prints that table again.
 */
const hit = (a: PlayerAbilityDef, coeff: number, base?: number): Partial<PlayerAbilityDef> => ({ effects: a.effects.map((f) => (f.t === 'damage' ? { ...f, coeff, base: base ?? f.base } : f)) });
const HERE: Readonly<Record<string, (a: PlayerAbilityDef) => Partial<PlayerAbilityDef>>> = {
  // Two before one's blade are twice the blow: with 0.85 a warrior who keeps both before him won nine of ten.
  cleave: (a) => hit(a, 0.57), put_down: (a) => hit(a, 0.85), shield_slam: (a) => hit(a, 1.3), reaping_wheel: (a) => hit(a, 0.85), shield_bash: () => ({ cooldownMs: 14_000 }),
  // The staff ran out of Mana before the first of two was down.
  firebolt: () => ({ cost: 6 }),
  rouse: () => ({ desc: 'Shout something nobody will repeat to their mother. You and every friend within {r} m deal 6% more damage for {sec} sec.' }),
  quick_shot: (a) => hit(a, 0.5, 7), poison_arrow: (a) => hit(a, 0.45), aimed_shot: (a) => ({ ...hit(a, 1.95, 22), castMs: 1200 }), pinning_shot: () => ({ cooldownMs: 12_000 }),
  disengage: (a) => ({ desc: 'Leap 9 m backward. Whoever stood within {r} m of you limps for 3 sec.', target: 'none', area: { k: 'aroundSelf', r: 5, maxTargets: 5 }, effects: [...a.effects, { t: 'aura', aura: 'hamstrung', on: 'target' }] }),
};
/** The abilities of the old world as they are here: learned one by one (learning.ts), and asked for by no level. */
export const schooled = (all: readonly PlayerAbilityDef[]): PlayerAbilityDef[] => all.map((a) => ({ ...a, ...HERE[a.id]?.(a), levelReq: 1 }));
