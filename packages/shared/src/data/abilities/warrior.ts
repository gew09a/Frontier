import type { PlayerAbilityDef } from '../types.ts';
import { INSTANT, MELEE, SELF, talented } from './kit.ts';

/**
 * Warrior: a butcher who can be taught to hold the line. The first two are what he is born with, and
 * neither is about shields. Guarding others comes with later lessons, and mostly with the stance:
 * without it he holds nobody a mage really wants to burn.
 */
export const WARRIOR: readonly PlayerAbilityDef[] = [
  {
    ...MELEE, id: 'savage_strike', name: 'Savage Strike', classId: 'warrior', slot: 1, levelReq: 1,
    desc: 'Hack into the target for {dmg} damage and leave it bleeding for {sec} sec. Hits a stunned enemy 50% harder. Builds {gain} Rage.',
    cooldownMs: 5000, impactDelayMs: 150,
    effects: [{ t: 'damage', base: 7, coeff: 0.85, vsStunned: 1.5 }, { t: 'aura', aura: 'deep_wound', on: 'target' }, { t: 'resource', amount: 15 }],
    fx: { cast: 'cut', tier: 'medium' },
  },
  {
    ...INSTANT, id: 'cleave', name: 'Cleave', classId: 'warrior', slot: 2, levelReq: 1,
    desc: 'Sweep every enemy in front of you for {dmg} damage.',
    school: 'physical', target: 'none', area: { k: 'frontCone', r: 4.4, angle: Math.PI * 0.95, maxTargets: 8 }, range: 0, cost: 20, impactDelayMs: 150,
    effects: [{ t: 'damage', base: 6, coeff: 0.85, threat: 1.3 }],
    fx: { cast: 'swing', tier: 'medium' },
  },
  {
    ...MELEE, id: 'shield_bash', name: 'Shield Bash', classId: 'warrior', slot: 3, levelReq: 1,
    desc: 'Interrupt the target\'s cast and stun it for {sec} sec. Deals {dmg} damage.',
    cooldownMs: 10_000, gcd: false, impactDelayMs: 60,
    effects: [{ t: 'interrupt', lockoutMs: 3000 }, { t: 'damage', base: 4, coeff: 0.35, threat: 2 }, { t: 'aura', aura: 'shield_bash_stun', on: 'target' }],
    fx: { cast: 'bash', tier: 'medium' },
  },
  {
    ...MELEE, id: 'shield_slam', name: 'Shield Slam', classId: 'warrior', slot: 4, levelReq: 1,
    desc: 'Slam the target with your shield for {dmg} damage and very high threat. Builds {gain} Rage.',
    cooldownMs: 7000, impactDelayMs: 130,
    effects: [{ t: 'damage', base: 5, coeff: 0.6, threat: 4 }, { t: 'resource', amount: 5 }],
    fx: { cast: 'slam', tier: 'medium' },
  },
  {
    ...MELEE, id: 'taunt', name: 'Taunt', classId: 'warrior', slot: 5, levelReq: 1,
    desc: 'Force the target to attack you and match the highest threat on it.',
    range: 20, cooldownMs: 8000, gcd: false,
    effects: [{ t: 'taunt', ms: 3500 }, { t: 'aura', aura: 'taunted', on: 'target' }],
    fx: { cast: 'shout', tier: 'small' },
  },
  {
    ...SELF, id: 'defensive_stance', name: 'Defensive Stance', classId: 'warrior', slot: 6, levelReq: 2,
    desc: 'Toggle. Generate twice the threat. Take and deal 15% less damage.',
    school: 'physical', cooldownMs: 1500,
    effects: [{ t: 'toggleAura', aura: 'defensive_stance' }],
    fx: { cast: 'shout', tier: 'small' },
  },
  {
    ...MELEE, id: 'rush', name: 'Headlong Rush', classId: 'warrior', slot: 7, levelReq: 9,
    desc: 'Throw yourself at an enemy up to {range} m away. The impact deals {dmg} damage and stuns it for {sec} sec. Builds {gain} Rage.',
    range: 18, cooldownMs: 15_000, gcd: false, impactDelayMs: 340,
    effects: [{ t: 'dash', dir: 'target', distance: 18, seconds: 0.62, hop: 1.5 }, { t: 'damage', base: 4, coeff: 0.35 }, { t: 'aura', aura: 'bowled_over', on: 'target' }, { t: 'resource', amount: 15 }],
    fx: { cast: 'dash', tier: 'medium' },
  },
  {
    ...SELF, id: 'rouse', name: 'Rouse', classId: 'warrior', slot: 8, levelReq: 10,
    desc: 'Shout something nobody will repeat to their mother. You and every friend within {r} m deal 10% more damage for {sec} sec.',
    school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 15, maxTargets: 10 }, allies: true, cooldownMs: 45_000,
    effects: [{ t: 'aura', aura: 'roused', on: 'target' }],
    fx: { cast: 'shout', tier: 'large' },
  },
  {
    ...MELEE, id: 'split_plate', name: 'Split Plate', classId: 'warrior', slot: 9, levelReq: 12,
    desc: 'Work a gap into its armour: {dmg} damage, high threat, and it takes 3% more physical damage for {sec} sec. Adds up to 5 times.',
    cost: 10, impactDelayMs: 140,
    effects: [{ t: 'damage', base: 4, coeff: 0.5, threat: 2.5 }, { t: 'aura', aura: 'split_plate', on: 'target' }],
    fx: { cast: 'slam', tier: 'small' },
  },
  {
    ...MELEE, id: 'put_down', name: 'Put Down', classId: 'warrior', slot: 10, levelReq: 14,
    desc: 'End it. Deals {dmg} damage, and 120% more to an enemy below 35% health.',
    cost: 25, cooldownMs: 6000, impactDelayMs: 160,
    effects: [{ t: 'damage', base: 7, coeff: 0.95, vs: { weak: 2.2 } }],
    fx: { cast: 'cut', tier: 'large' },
  },
  {
    ...SELF, id: 'grit', name: 'Grit Your Teeth', classId: 'warrior', slot: 11, levelReq: 18,
    desc: 'Take 30% less damage for {sec} sec.',
    school: 'physical', cooldownMs: 90_000,
    effects: [{ t: 'aura', aura: 'grit', on: 'self' }],
    fx: { cast: 'shout', tier: 'medium' },
  },
  {
    ...MELEE, id: 'hobble', name: 'Hobble', classId: 'warrior', slot: 12, levelReq: 22,
    desc: 'Cut low: {dmg} damage, and the target walks at half speed for {sec} sec.',
    cost: 10, cooldownMs: 8000, impactDelayMs: 130,
    effects: [{ t: 'damage', base: 3, coeff: 0.35 }, { t: 'aura', aura: 'hobbled', on: 'target' }],
    fx: { cast: 'cut', tier: 'small' },
  },
  {
    ...INSTANT, id: 'reaping_wheel', name: 'Reaping Wheel', classId: 'warrior', slot: 13, levelReq: 26,
    desc: 'Swing all the way round and hit everything within {r} m for {dmg} damage.',
    school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 5.5, maxTargets: 10 }, range: 0, cost: 30, cooldownMs: 8000, impactDelayMs: 190,
    effects: [{ t: 'damage', base: 9, coeff: 1.1 }],
    fx: { cast: 'swing', tier: 'large' },
  },

  // ── Bulwark ────────────────────────────────────────────────────────────────────
  talented({
    ...SELF, id: 'brace', name: 'Brace', classId: 'warrior', slot: 20, levelReq: 15,
    desc: 'Get behind the shield. It swallows the next {ward} damage within {sec} sec.',
    school: 'physical', cost: 15, cooldownMs: 18_000,
    effects: [{ t: 'aura', aura: 'braced', on: 'self' }],
    fx: { cast: 'bash', tier: 'small' },
  }),
  talented({
    ...INSTANT, id: 'no_one_passes', name: 'No One Passes', classId: 'warrior', slot: 21, levelReq: 25,
    desc: 'Every enemy within {r} m has to deal with you for the next 4 sec. Builds {gain} Rage.',
    school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 9, maxTargets: 12 }, range: 0, cooldownMs: 40_000, gcd: false,
    effects: [{ t: 'taunt', ms: 4000 }, { t: 'aura', aura: 'taunted', on: 'target' }, { t: 'resource', amount: 20 }],
    fx: { cast: 'shout', tier: 'large' },
  }),
  talented({
    ...SELF, id: 'last_stone', name: 'The Last Stone Standing', classId: 'warrior', slot: 22, levelReq: 40,
    desc: 'For {sec} sec you take 35% less damage, and Shield Slam has no cooldown.',
    school: 'physical', cooldownMs: 120_000,
    effects: [{ t: 'aura', aura: 'last_stone', on: 'self' }],
    fx: { cast: 'slam', tier: 'large' },
  }),

  // ── Red Harvest ────────────────────────────────────────────────────────────────
  talented({
    ...MELEE, id: 'gut', name: 'Gut', classId: 'warrior', slot: 23, levelReq: 15,
    desc: 'Open it up for {dmg} damage and leave a wound that bleeds heavily for {sec} sec.',
    cost: 20, cooldownMs: 9000, impactDelayMs: 150,
    effects: [{ t: 'damage', base: 4, coeff: 0.45 }, { t: 'aura', aura: 'gutted', on: 'target' }],
    fx: { cast: 'cut', tier: 'medium' },
  }),
  talented({
    ...MELEE, id: 'harvest', name: 'Bring In the Harvest', classId: 'warrior', slot: 24, levelReq: 25,
    desc: 'Deals {dmg} damage and tears every wound you have left in the target wide open: all they still had to bleed comes at once, and a quarter more.',
    cost: 10, cooldownMs: 15_000, impactDelayMs: 170,
    effects: [{ t: 'damage', base: 5, coeff: 0.55 }, { t: 'reap', auras: ['deep_wound', 'gutted', 'open_vein'], mult: 1.25 }],
    fx: { cast: 'swing', tier: 'large' },
  }),
  talented({
    ...SELF, id: 'red_work', name: 'Red Work', classId: 'warrior', slot: 25, levelReq: 40,
    desc: 'For {sec} sec Put Down costs half as much, is ready twice as fast, and does 60% more damage to anybody, whatever state they are in.',
    school: 'physical', cooldownMs: 90_000,
    effects: [{ t: 'aura', aura: 'red_work', on: 'self' }],
    fx: { cast: 'shout', tier: 'large' },
  }),

  // ── Stormblood ─────────────────────────────────────────────────────────────────
  talented({
    ...MELEE, id: 'hail', name: 'Hail of Blows', classId: 'warrior', slot: 26, levelReq: 15,
    desc: 'Hit the target {n} times in quick succession, for {dmg} damage each.',
    cost: 30, cooldownMs: 7000, impactDelayMs: 120, repeat: { times: 4, everyMs: 170 },
    effects: [{ t: 'damage', base: 2.5, coeff: 0.4 }],
    fx: { cast: 'cut', tier: 'small' },
  }),
  talented({
    ...SELF, id: 'blood_up', name: 'Blood Up', classId: 'warrior', slot: 27, levelReq: 25,
    desc: 'For {sec} sec your weapon swings 35% faster and all your damage is 10% higher.',
    school: 'physical', cooldownMs: 60_000,
    effects: [{ t: 'aura', aura: 'blood_up', on: 'self' }],
    fx: { cast: 'shout', tier: 'medium' },
  }),
  talented({
    ...SELF, id: 'eye_of_storm', name: 'Eye of the Storm', classId: 'warrior', slot: 28, levelReq: 40,
    desc: 'Let go. For {sec} sec the blade never stops: everything within 5.5 m takes {pulse} damage twice a second. You can still walk, and still hit.',
    school: 'physical', cost: 20, cooldownMs: 75_000,
    effects: [{ t: 'aura', aura: 'eye_of_storm', on: 'self' }],
    fx: { cast: 'swing', tier: 'large' },
  }),
];
