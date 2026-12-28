import { MELEE } from '../../data/abilities/kit.ts';
import type { AuraDef, PlayerAbilityDef } from '../../data/types.ts';
import { LEARNED_AT } from './ranks.ts';

/** What a weapon can do that another cannot (kits.ts). Only the second world knows these. */
export const KIT_ABILITIES: readonly PlayerAbilityDef[] = [
  // ── Great axe: a long haft, a beard to hook with, and all of one's weight ──
  {
    ...MELEE, id: 'hook_and_haul', name: 'Hook and Haul', classId: 'warrior', slot: 3, levelReq: 1,
    desc: 'Catch an enemy up to {range} m away with the beard of the axe and haul it in front of your feet. Ends whatever it was casting, deals {dmg} damage, and leaves it stumbling for {sec} sec. Builds {gain} Rage.',
    range: 13, cooldownMs: 14_000, gcd: false, impactDelayMs: 170,
    effects: [{ t: 'interrupt', lockoutMs: 3000 }, { t: 'haul', distance: 12, seconds: 0.42, hop: 0.7 }, { t: 'damage', base: 4, coeff: 0.4, threat: 1.5 }, { t: 'aura', aura: 'hauled', on: 'target' }, { t: 'resource', amount: 10 }],
    fx: { cast: 'swing', tier: 'medium' },
  },
  {
    ...MELEE, id: 'fell', name: 'Fell', classId: 'warrior', slot: 4, levelReq: 1,
    desc: 'All the way back, all the way down, as if it were a tree. {dmg} damage to everything in the way of the blade, 6 m deep, and it goes to the ground for {sec} sec.',
    area: { k: 'line', r: 6, width: 2.6, maxTargets: 6 }, range: 4, cost: 15, cooldownMs: 9000, impactDelayMs: 520,
    effects: [{ t: 'damage', base: 9, coeff: 1.35, threat: 1.5 }, { t: 'aura', aura: 'felled', on: 'target' }],
    fx: { cast: 'slam', tier: 'large' },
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
];
const foe = { harmful: true, maxStacks: 1, school: 'physical' } as const;
export const KIT_AURAS: readonly AuraDef[] = [
  // As long as it lasts it is in the hands; every blow takes one off (server/src/world/frontline/gear/arms.ts), and at none it comes apart.
  { harmful: false, maxStacks: 8, school: 'physical', id: 'arms_brutes_maul', name: 'Brute\'s Maul', desc: 'So many blows are left in it. Letting go of it is one, and the last.', durationMs: 0, innate: true, whole: true, empowers: { of: ['maul_crush'], spent: false } },
  { ...foe, id: 'hauled', name: 'Off Balance', desc: 'Stumbling.', durationMs: 900, stun: true },
  { ...foe, id: 'felled', name: 'Felled', desc: 'On the ground.', durationMs: 1200, stun: true },
];

/** The abilities of the old world as they are here: learned by rank, and asked for by no level. */
export const schooled = (all: readonly PlayerAbilityDef[]): PlayerAbilityDef[] => all.map((a) => ({ ...a, levelReq: a.talent ? 1 : LEARNED_AT[a.classId][a.id] ?? 1 }));
