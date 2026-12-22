import type { PlayerAbilityDef } from '../types.ts';
import { INSTANT, SELF, SPELL, talented } from './kit.ts';

/** Mage: burn it, freeze it, or be somewhere else. Mending is not every mage's trade: it belongs to the Hearthkeeper (see talents/trees). */
export const MAGE: readonly PlayerAbilityDef[] = [
  {
    ...SPELL, id: 'firebolt', name: 'Firebolt', classId: 'mage', slot: 1, levelReq: 1,
    desc: 'Hurl a bolt of fire for {dmg} damage.',
    school: 'fire', castMs: 1500, cost: 11, projectileSpeed: 26,
    effects: [{ t: 'damage', base: 9, coeff: 1.2 }],
    fx: { cast: 'channel', tier: 'medium' },
  },
  {
    ...SPELL, id: 'arcane_blast', name: 'Arcane Blast', classId: 'mage', slot: 2, levelReq: 1,
    desc: 'Instantly rupture the target for {dmg} damage.',
    school: 'arcane', cooldownMs: 9000, cost: 20, projectileSpeed: 44,
    effects: [{ t: 'damage', base: 15, coeff: 1.9 }],
    fx: { cast: 'throw', tier: 'large' },
  },
  {
    ...INSTANT, id: 'frost_nova', name: 'Frost Nova', classId: 'mage', slot: 3, levelReq: 1,
    desc: 'Blast everything within {r} m for {dmg} damage and slow it by 65% for {sec} sec.',
    school: 'frost', target: 'none', area: { k: 'aroundSelf', r: 7, maxTargets: 10 }, range: 0, cooldownMs: 14_000, cost: 14,
    effects: [{ t: 'damage', base: 5, coeff: 0.55 }, { t: 'aura', aura: 'frost_nova', on: 'target' }],
    fx: { cast: 'nova', tier: 'large' },
  },
  {
    ...SPELL, id: 'hush', name: 'Hush', classId: 'mage', slot: 4, levelReq: 2,
    desc: 'A finger on somebody else\'s lips. Interrupts the target\'s cast, keeps it from trying again for 4 sec, and deals {dmg} damage.',
    school: 'arcane', cooldownMs: 20_000, gcd: false, cost: 8, impactDelayMs: 60,
    effects: [{ t: 'interrupt', lockoutMs: 4000 }, { t: 'damage', base: 2, coeff: 0.2 }],
    fx: { cast: 'throw', tier: 'small' },
  },
  {
    ...SELF, id: 'blink', name: 'Blink', classId: 'mage', slot: 5, levelReq: 2,
    desc: 'Vanish, and reappear 12 m further the way you are moving, or straight ahead if you stand still.',
    school: 'arcane', cooldownMs: 15_000, cost: 12,
    effects: [{ t: 'dash', dir: 'heading', distance: 12, seconds: 0.15, hop: 0 }],
    fx: { cast: 'dash', tier: 'medium' },
  },
  {
    ...SPELL, id: 'meteor', name: 'Meteor', classId: 'mage', slot: 6, levelReq: 3,
    desc: 'Drag a burning rock out of the sky onto the target: {dmg} damage to everything within {r} m, and it burns for {sec} sec.',
    school: 'fire', area: { k: 'aroundTarget', r: 4.5, maxTargets: 8 }, castMs: 2000, cooldownMs: 14_000, cost: 30, impactDelayMs: 600,
    effects: [{ t: 'damage', base: 18, coeff: 1.9 }, { t: 'aura', aura: 'ablaze', on: 'target' }],
    fx: { cast: 'channel', tier: 'large' },
  },
  {
    ...SPELL, id: 'rime_lance', name: 'Rime Lance', classId: 'mage', slot: 7, levelReq: 7,
    desc: 'A spear of ice for {dmg} damage. The target is slowed by 30% for {sec} sec.',
    school: 'frost', castMs: 1700, cost: 12, projectileSpeed: 32,
    effects: [{ t: 'damage', base: 10, coeff: 1.32 }, { t: 'aura', aura: 'rimed', on: 'target' }],
    fx: { cast: 'channel', tier: 'medium' },
  },
  {
    ...SPELL, id: 'ember_brand', name: 'Ember Brand', classId: 'mage', slot: 8, levelReq: 9,
    desc: 'Press a coal into the target from afar: {dmg} damage, and it keeps burning for {sec} sec.',
    school: 'fire', cost: 16, impactDelayMs: 120,
    effects: [{ t: 'damage', base: 2, coeff: 0.2 }, { t: 'aura', aura: 'ember_brand', on: 'target' }],
    fx: { cast: 'throw', tier: 'small' },
  },
  {
    ...SELF, id: 'glass_ward', name: 'Glass Ward', classId: 'mage', slot: 9, levelReq: 11,
    desc: 'Stand behind thin glass. It takes the next {ward} damage within {sec} sec, then it breaks.',
    school: 'arcane', gcd: true, cooldownMs: 24_000, cost: 18,
    effects: [{ t: 'aura', aura: 'glass_ward', on: 'self' }],
    fx: { cast: 'bless', tier: 'medium' },
  },
  {
    ...SELF, id: 'clear_mind', name: 'Clear Mind', classId: 'mage', slot: 10, levelReq: 15,
    desc: 'Think of nothing. For {sec} sec you regain another {regen} Mana every second.',
    school: 'arcane', cooldownMs: 100_000,
    effects: [{ t: 'aura', aura: 'clear_mind', on: 'self' }],
    fx: { cast: 'bless', tier: 'small' },
  },
  {
    ...SPELL, id: 'hoarfrost', name: 'Hoarfrost', classId: 'mage', slot: 11, levelReq: 20,
    desc: 'Winter comes down on the ground under the target for {sec} sec. Everything within {r} m takes {dmg} damage a second and walks 35% slower.',
    school: 'frost', cooldownMs: 12_000, cost: 32,
    effects: [{ t: 'field', field: 'hoarfrost' }],
    fx: { cast: 'throw', tier: 'large' },
  },
  {
    ...SPELL, id: 'lull', name: 'Lull', classId: 'mage', slot: 12, levelReq: 25,
    desc: 'Sing the target to sleep for up to {sec} sec. Any damage wakes it.',
    school: 'arcane', castMs: 1500, cooldownMs: 20_000, cost: 15,
    effects: [{ t: 'aura', aura: 'lulled', on: 'target' }],
    fx: { cast: 'channel', tier: 'small' },
  },

  // ── Cinderwright ───────────────────────────────────────────────────────────────
  talented({
    ...INSTANT, id: 'flashfire', name: 'Flashfire', classId: 'mage', slot: 20, levelReq: 15,
    desc: 'Breathe out a sheet of flame, {r} m deep: {dmg} damage to everything in front of you, a quarter more to whatever is burning already.',
    school: 'fire', target: 'none', area: { k: 'frontCone', r: 9, angle: Math.PI * 0.42, maxTargets: 8 }, range: 0, cooldownMs: 9000, cost: 20, impactDelayMs: 140,
    effects: [{ t: 'damage', base: 10, coeff: 0.85, vs: { burning: 1.25 } }],
    fx: { cast: 'throw', tier: 'large' },
  }),
  talented({
    ...SELF, id: 'stoke', name: 'Stoke the Coals', classId: 'mage', slot: 21, levelReq: 25,
    desc: 'Your next two Firebolts or Meteors within {sec} sec need no casting and do 10% more damage.',
    school: 'fire', cooldownMs: 45_000,
    effects: [{ t: 'aura', aura: 'stoked', on: 'self' }],
    fx: { cast: 'bless', tier: 'medium' },
  }),
  talented({
    ...SPELL, id: 'pyre', name: 'The Pyre', classId: 'mage', slot: 22, levelReq: 40,
    desc: 'The ground under the target burns for {sec} sec. Everything within {r} m takes {dmg} damage a second and is set ablaze.',
    school: 'fire', cooldownMs: 60_000, cost: 35,
    effects: [{ t: 'field', field: 'pyre' }],
    fx: { cast: 'throw', tier: 'large' },
  }),

  // ── Starless ───────────────────────────────────────────────────────────────────
  talented({
    ...SPELL, id: 'splinters', name: 'Splinters', classId: 'mage', slot: 23, levelReq: 15,
    desc: '{n} splinters of nothing in particular, {dmg} damage each. A slowed target cannot get out of the way: a quarter more.',
    school: 'arcane', cooldownMs: 9000, cost: 24, projectileSpeed: 40, repeat: { times: 5, everyMs: 150 },
    effects: [{ t: 'damage', base: 2.5, coeff: 0.36, vs: { slowed: 1.25 } }],
    fx: { cast: 'throw', tier: 'small' },
  }),
  talented({
    ...SPELL, id: 'stillness', name: 'Stillness', classId: 'mage', slot: 24, levelReq: 25,
    desc: 'The cold gets in and stays: {dmg} damage, and the target cannot move a finger for {sec} sec.',
    school: 'frost', range: 20, cooldownMs: 30_000, cost: 20, impactDelayMs: 120,
    effects: [{ t: 'damage', base: 7, coeff: 0.9 }, { t: 'aura', aura: 'stillness', on: 'target' }],
    fx: { cast: 'throw', tier: 'medium' },
  }),
  talented({
    ...SPELL, id: 'hollow_star', name: 'Hollow Star', classId: 'mage', slot: 25, levelReq: 40,
    desc: 'Hang a hole in the air over the target. For {sec} sec everything within {r} m takes {dmg} damage a second and can barely walk. Then it closes, and that is worse: {finale} damage.',
    school: 'arcane', cooldownMs: 60_000, cost: 35,
    effects: [{ t: 'field', field: 'hollow_star' }],
    fx: { cast: 'throw', tier: 'large' },
  }),

  // ── Hearthkeeper ───────────────────────────────────────────────────────────────
  talented({
    ...SPELL, id: 'arcane_mend', name: 'Arcane Mend', classId: 'mage', slot: 26, levelReq: 5,
    desc: 'Heal a friendly target (or yourself) for {heal}.',
    school: 'holy', target: 'ally', range: 26, castMs: 1200, cost: 14,
    effects: [{ t: 'heal', base: 14, coeff: 1.2 }],
    fx: { cast: 'bless', tier: 'medium' },
  }),
  talented({
    ...SPELL, id: 'banked_embers', name: 'Banked Embers', classId: 'mage', slot: 27, levelReq: 10,
    desc: 'A warmth that keeps. The target regains health every 2 sec for {sec} sec.',
    school: 'holy', target: 'ally', range: 26, cost: 13,
    effects: [{ t: 'aura', aura: 'banked_embers', on: 'target' }],
    fx: { cast: 'bless', tier: 'small' },
  }),
  talented({
    ...SPELL, id: 'hearthward', name: 'Hearthward', classId: 'mage', slot: 28, levelReq: 20,
    desc: 'Four walls and a door, for a while. The target is spared the next {ward} damage within {sec} sec.',
    school: 'holy', target: 'ally', range: 26, cooldownMs: 6000, cost: 17,
    effects: [{ t: 'aura', aura: 'hearthward', on: 'target' }],
    fx: { cast: 'bless', tier: 'medium' },
  }),
  talented({
    ...SPELL, id: 'gather_round', name: 'Gather Round', classId: 'mage', slot: 29, levelReq: 25,
    desc: 'Heal up to 5 friends within {r} m of the target for {heal} each.',
    school: 'holy', target: 'ally', area: { k: 'aroundTarget', r: 10, maxTargets: 5 }, allies: true, range: 26, castMs: 1800, cost: 32,
    effects: [{ t: 'heal', base: 10, coeff: 0.85 }],
    fx: { cast: 'bless', tier: 'large' },
  }),
  talented({
    ...SELF, id: 'last_lantern', name: 'The Last Lantern', classId: 'mage', slot: 30, levelReq: 40,
    desc: 'Set down a light that will not go out. For {sec} sec every friend within {r} m of it regains {heal} health a second and takes 15% less damage.',
    school: 'holy', gcd: true, cooldownMs: 90_000, cost: 20,
    effects: [{ t: 'field', field: 'last_lantern' }],
    fx: { cast: 'bless', tier: 'large' },
  }),
];
