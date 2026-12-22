import { THINGS, type ThingId } from '../vale/things.ts';
import type { AbilityDef, ClassId, PlayerAbilityDef } from './types.ts';

/**
 * Player abilities. Everything about timing, cost and power is here; the engine only interprets.
 * Tuning intent: a button does something every GCD, and each kit has one "big" moment.
 */
const list: PlayerAbilityDef[] = [
  // ── Warrior: a butcher who can be taught to hold the line ────────────────────────
  // The first two are what he is born with, and neither is about shields. Guarding others comes with the
  // last three lessons, and mostly with the stance: without it he holds nobody a mage really wants to burn.
  {
    id: 'savage_strike', name: 'Savage Strike', classId: 'warrior', slot: 1, levelReq: 1,
    desc: 'Hack into the target for {dmg} damage and leave it bleeding for 6 sec. Hits a stunned enemy 50% harder. Builds 15 Rage.',
    school: 'physical', target: 'enemy', area: { k: 'single' }, range: 3.4, castMs: 0, cooldownMs: 5000, gcd: true, cost: 0,
    projectileSpeed: 0, impactDelayMs: 150,
    effects: [{ t: 'damage', base: 7, coeff: 0.85, vsStunned: 1.5 }, { t: 'aura', aura: 'deep_wound', on: 'target' }, { t: 'resource', amount: 15 }],
    fx: { cast: 'cut', tier: 'medium' },
  },
  {
    id: 'cleave', name: 'Cleave', classId: 'warrior', slot: 2, levelReq: 1,
    desc: 'Sweep every enemy in front of you for {dmg} damage.',
    school: 'physical', target: 'none', area: { k: 'frontCone', r: 4.4, angle: Math.PI * 0.95, maxTargets: 8 }, range: 0, castMs: 0, cooldownMs: 0, gcd: true, cost: 20,
    projectileSpeed: 0, impactDelayMs: 150,
    effects: [{ t: 'damage', base: 6, coeff: 0.85, threat: 1.3 }],
    fx: { cast: 'swing', tier: 'medium' },
  },
  {
    id: 'shield_bash', name: 'Shield Bash', classId: 'warrior', slot: 3, levelReq: 1,
    desc: 'Interrupt the target\'s cast and stun it for 2 sec. Deals {dmg} damage.',
    school: 'physical', target: 'enemy', area: { k: 'single' }, range: 3.4, castMs: 0, cooldownMs: 10_000, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 60,
    effects: [{ t: 'interrupt', lockoutMs: 3000 }, { t: 'damage', base: 4, coeff: 0.35, threat: 2 }, { t: 'aura', aura: 'shield_bash_stun', on: 'target' }],
    fx: { cast: 'bash', tier: 'medium' },
  },
  {
    id: 'shield_slam', name: 'Shield Slam', classId: 'warrior', slot: 4, levelReq: 1,
    desc: 'Slam the target with your shield for {dmg} damage and very high threat. Builds 5 Rage.',
    school: 'physical', target: 'enemy', area: { k: 'single' }, range: 3.4, castMs: 0, cooldownMs: 7000, gcd: true, cost: 0,
    projectileSpeed: 0, impactDelayMs: 130,
    effects: [{ t: 'damage', base: 5, coeff: 0.6, threat: 4 }, { t: 'resource', amount: 5 }],
    fx: { cast: 'slam', tier: 'medium' },
  },
  {
    id: 'taunt', name: 'Taunt', classId: 'warrior', slot: 5, levelReq: 1,
    desc: 'Force the target to attack you and match the highest threat on it.',
    school: 'physical', target: 'enemy', area: { k: 'single' }, range: 20, castMs: 0, cooldownMs: 8000, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0,
    effects: [{ t: 'taunt', ms: 3500 }, { t: 'aura', aura: 'taunted', on: 'target' }],
    fx: { cast: 'shout', tier: 'small' },
  },
  {
    id: 'defensive_stance', name: 'Defensive Stance', classId: 'warrior', slot: 6, levelReq: 2,
    desc: 'Toggle. Generate twice the threat. Take and deal 15% less damage.',
    school: 'physical', target: 'self', area: { k: 'single' }, range: 0, castMs: 0, cooldownMs: 1500, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0,
    effects: [{ t: 'toggleAura', aura: 'defensive_stance' }],
    fx: { cast: 'shout', tier: 'small' },
  },

  // ── Mage: burn it, freeze it, or be somewhere else ───────────────────────────────
  {
    id: 'firebolt', name: 'Firebolt', classId: 'mage', slot: 1, levelReq: 1,
    desc: 'Hurl a bolt of fire for {dmg} damage.',
    school: 'fire', target: 'enemy', area: { k: 'single' }, range: 24, castMs: 1500, cooldownMs: 0, gcd: true, cost: 11,
    projectileSpeed: 26, impactDelayMs: 0,
    effects: [{ t: 'damage', base: 9, coeff: 1.2 }],
    fx: { cast: 'channel', tier: 'medium' },
  },
  {
    id: 'arcane_blast', name: 'Arcane Blast', classId: 'mage', slot: 2, levelReq: 1,
    desc: 'Instantly rupture the target for {dmg} damage.',
    school: 'arcane', target: 'enemy', area: { k: 'single' }, range: 24, castMs: 0, cooldownMs: 9000, gcd: true, cost: 20,
    projectileSpeed: 44, impactDelayMs: 0,
    effects: [{ t: 'damage', base: 15, coeff: 1.9 }],
    fx: { cast: 'throw', tier: 'large' },
  },
  {
    id: 'frost_nova', name: 'Frost Nova', classId: 'mage', slot: 3, levelReq: 1,
    desc: 'Blast nearby enemies for {dmg} damage and slow them by 65% for 5 sec.',
    school: 'frost', target: 'none', area: { k: 'aroundSelf', r: 7, maxTargets: 10 }, range: 0, castMs: 0, cooldownMs: 14_000, gcd: true, cost: 14,
    projectileSpeed: 0, impactDelayMs: 0,
    effects: [{ t: 'damage', base: 5, coeff: 0.55 }, { t: 'aura', aura: 'frost_nova', on: 'target' }],
    fx: { cast: 'nova', tier: 'large' },
  },
  {
    id: 'arcane_mend', name: 'Arcane Mend', classId: 'mage', slot: 4, levelReq: 1,
    desc: 'Heal a friendly target (or yourself) for {heal}.',
    school: 'holy', target: 'ally', area: { k: 'single' }, range: 26, castMs: 1200, cooldownMs: 0, gcd: true, cost: 16,
    projectileSpeed: 0, impactDelayMs: 0,
    effects: [{ t: 'heal', base: 14, coeff: 1.5 }],
    fx: { cast: 'bless', tier: 'medium' },
  },
  {
    id: 'blink', name: 'Blink', classId: 'mage', slot: 5, levelReq: 2,
    desc: 'Vanish, and reappear 12 m further the way you are moving, or straight ahead if you stand still.',
    school: 'arcane', target: 'self', area: { k: 'single' }, range: 0, castMs: 0, cooldownMs: 15_000, gcd: false, cost: 12,
    projectileSpeed: 0, impactDelayMs: 0,
    effects: [{ t: 'dash', dir: 'heading', distance: 12, seconds: 0.15, hop: 0 }],
    fx: { cast: 'dash', tier: 'medium' },
  },
  {
    id: 'meteor', name: 'Meteor', classId: 'mage', slot: 6, levelReq: 3,
    desc: 'Drag a burning rock out of the sky onto the target: {dmg} damage to everything within 4.5 m, and it burns for 6 sec.',
    school: 'fire', target: 'enemy', area: { k: 'aroundTarget', r: 4.5, maxTargets: 8 }, range: 24, castMs: 2000, cooldownMs: 14_000, gcd: true, cost: 30,
    projectileSpeed: 0, impactDelayMs: 600,
    effects: [{ t: 'damage', base: 18, coeff: 1.9 }, { t: 'aura', aura: 'ablaze', on: 'target' }],
    fx: { cast: 'channel', tier: 'large' },
  },

  // ── Ranger: build focus, dump it, never stand still for long ─────────────────────
  {
    id: 'quick_shot', name: 'Quick Shot', classId: 'ranger', slot: 1, levelReq: 1,
    desc: 'A snap shot for {dmg} damage. Builds 20 Focus. Usable while moving.',
    school: 'physical', target: 'enemy', area: { k: 'single' }, range: 25, castMs: 0, cooldownMs: 0, gcd: true, cost: 0,
    projectileSpeed: 46, impactDelayMs: 0,
    effects: [{ t: 'damage', base: 5, coeff: 0.42 }, { t: 'resource', amount: 20 }],
    fx: { cast: 'shoot', tier: 'small' },
  },
  {
    id: 'aimed_shot', name: 'Aimed Shot', classId: 'ranger', slot: 2, levelReq: 1,
    desc: 'Draw deep and loose for {dmg} damage.',
    school: 'physical', target: 'enemy', area: { k: 'single' }, range: 28, castMs: 1400, cooldownMs: 0, gcd: true, cost: 55,
    projectileSpeed: 60, impactDelayMs: 0,
    effects: [{ t: 'damage', base: 14, coeff: 1.95 }],
    fx: { cast: 'shoot', tier: 'large' },
  },
  {
    id: 'poison_arrow', name: 'Poison Arrow', classId: 'ranger', slot: 3, levelReq: 1,
    desc: 'Deal {dmg} damage and poison the target for 9 sec.',
    school: 'nature', target: 'enemy', area: { k: 'single' }, range: 25, castMs: 0, cooldownMs: 6000, gcd: true, cost: 15,
    projectileSpeed: 46, impactDelayMs: 0,
    effects: [{ t: 'damage', base: 3, coeff: 0.3 }, { t: 'aura', aura: 'poison_arrow', on: 'target' }],
    fx: { cast: 'shoot', tier: 'small' },
  },
  {
    id: 'volley', name: 'Volley', classId: 'ranger', slot: 4, levelReq: 2,
    desc: 'Rain arrows around the target for {dmg} damage to everything within 5 m and slow it by 35% for 2.5 sec.',
    school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 5, maxTargets: 8 }, range: 25, castMs: 0, cooldownMs: 8000, gcd: true, cost: 30,
    projectileSpeed: 0, impactDelayMs: 650,
    effects: [{ t: 'damage', base: 8, coeff: 0.95 }, { t: 'aura', aura: 'volley', on: 'target' }],
    fx: { cast: 'shoot', tier: 'large' },
  },
  {
    id: 'disengage', name: 'Disengage', classId: 'ranger', slot: 5, levelReq: 1,
    desc: 'Leap 9 m backward.',
    school: 'physical', target: 'self', area: { k: 'single' }, range: 0, castMs: 0, cooldownMs: 12_000, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0,
    effects: [{ t: 'dash', dir: 'back', distance: 9, seconds: 0.42, hop: 4.6 }],
    fx: { cast: 'dash', tier: 'medium' },
  },
];

export const ABILITIES: Readonly<Record<string, PlayerAbilityDef>> = Object.fromEntries(list.map((a) => [a.id, a]));

export function abilitiesForClass(classId: ClassId): PlayerAbilityDef[] {
  return list.filter((a) => a.classId === classId).sort((a, b) => a.slot - b.slot);
}

/**
 * Casts the server starts for a player who uses something in the world. They are on no hotbar and
 * are never requested by id: the client learns of them through `castStart` and its own entity's `cast`.
 */
const work = (id: string, name: string, castMs: number): AbilityDef => ({
  id, name, desc: '', school: 'physical', target: 'none', area: { k: 'single' }, range: 0, castMs, cooldownMs: 0, gcd: false, cost: 0,
  projectileSpeed: 0, impactDelayMs: 0, effects: [], breaksOnDamage: true, fx: { cast: 'channel', tier: 'small' },
});
/** Working on a thing for a tale: `use_` and its ThingId (see vale/things.ts). */
const THING_WORK = Object.fromEntries(Object.values(THINGS).map((t) => [`use_${t.id}`, work(`use_${t.id}`, t.doing, t.ms)])) as Record<`use_${ThingId}`, AbilityDef>;
export const WORLD_ABILITIES: Readonly<Record<'use_crate' | 'use_engine' | 'use_fixture' | `use_${ThingId}`, AbilityDef>> = {
  ...THING_WORK,
  /** Levers, wheels and chests in dungeons: how long it takes stands in the FixtureDef. */
  use_fixture: {
    id: 'use_fixture', name: 'Using', desc: '', school: 'physical', target: 'none', area: { k: 'single' }, range: 0, castMs: 2000, cooldownMs: 0, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [], breaksOnDamage: true, fx: { cast: 'channel', tier: 'small' },
  },
  use_crate: {
    id: 'use_crate', name: 'Lifting a crate', desc: '', school: 'physical', target: 'none', area: { k: 'single' }, range: 0, castMs: 2000, cooldownMs: 0, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [], breaksOnDamage: true, fx: { cast: 'channel', tier: 'small' },
  },
  use_engine: {
    id: 'use_engine', name: 'Setting fire', desc: '', school: 'fire', target: 'none', area: { k: 'single' }, range: 0, castMs: 3000, cooldownMs: 0, gcd: false, cost: 0,
    projectileSpeed: 0, impactDelayMs: 0, effects: [], breaksOnDamage: true, fx: { cast: 'channel', tier: 'medium' },
  },
};
