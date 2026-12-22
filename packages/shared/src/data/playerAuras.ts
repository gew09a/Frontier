import type { AuraDef } from './types.ts';

/**
 * What players put on others, on their friends and on themselves. Numbers here are those of somebody
 * without talents; how it is for a given player is `resolveAura` (talents/resolve.ts). Texts may
 * use {taken} {done} {threat} {speed} {haste} {crit} {regen} {sec}: they are filled in from the
 * numbers, so that a talent never makes a tooltip lie.
 */
const foe = { harmful: true, maxStacks: 1 } as const;
const own = { harmful: false, maxStacks: 1 } as const;

export const PLAYER_AURAS: readonly AuraDef[] = [
  // ── Warrior ────────────────────────────────────────────────────────────────────
  { ...own, id: 'defensive_stance', name: 'Defensive Stance', desc: 'Damage taken {taken}, damage dealt {done}, threat {threat}.', school: 'physical', durationMs: 0, damageTakenMult: 0.85, damageDoneMult: 0.85, threatMult: 2 },
  { ...foe, id: 'shield_bash_stun', name: 'Bashed', desc: 'Stunned.', school: 'physical', durationMs: 2000, stun: true },
  { ...foe, id: 'taunted', name: 'Taunted', desc: 'Forced to attack the taunter.', school: 'physical', durationMs: 3500 },
  { ...foe, id: 'deep_wound', name: 'Deep Wound', desc: 'Bleeding.', school: 'physical', durationMs: 6000, tag: 'bleeding', tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.16 } },
  { ...foe, id: 'bowled_over', name: 'Bowled Over', desc: 'Stunned.', school: 'physical', durationMs: 1000, stun: true },
  { ...own, id: 'roused', name: 'Roused', desc: 'Damage dealt {done}.', school: 'physical', durationMs: 10_000, damageDoneMult: 1.1 },
  { ...foe, id: 'split_plate', name: 'Split Plate', desc: 'Physical damage taken {takenPhysical}.', school: 'physical', durationMs: 20_000, maxStacks: 5, physicalTakenMult: 1.03 },
  { ...own, id: 'grit', name: 'Gritted Teeth', desc: 'Damage taken {taken}.', school: 'physical', durationMs: 8000, damageTakenMult: 0.7 },
  { ...foe, id: 'hobbled', name: 'Hobbled', desc: 'Movement speed {speed}.', school: 'physical', durationMs: 8000, speedMult: 0.5 },
  { ...own, id: 'braced', name: 'Braced', desc: 'The shield swallows the next blows.', school: 'physical', durationMs: 8000, absorb: { base: 6, coeff: 0.4, hp: 0.08 } },
  { ...own, id: 'last_stone', name: 'The Last Stone Standing', desc: 'Damage taken {taken}. Shield Slam has no cooldown.', school: 'physical', durationMs: 12_000, damageTakenMult: 0.65, empowers: { of: ['shield_slam'], cooldown: 0, spent: false } },
  { ...foe, id: 'gutted', name: 'Gutted', desc: 'Bleeding heavily.', school: 'physical', durationMs: 12_000, tag: 'bleeding', tick: { everyMs: 1500, kind: 'damage', base: 2, coeff: 0.24 } },
  { ...own, id: 'red_work', name: 'Red Work', desc: 'Put Down costs half, is ready twice as fast and does 60% more damage.', school: 'physical', durationMs: 12_000, empowers: { of: ['put_down'], cost: 0.5, cooldown: 0.5, might: 0.6, spent: false } },
  { ...own, id: 'blood_up', name: 'Blood Up', desc: 'Weapon speed {haste}, damage dealt {done}.', school: 'physical', durationMs: 12_000, attackSpeedMult: 1.35, damageDoneMult: 1.1 },
  { ...own, id: 'eye_of_storm', name: 'Eye of the Storm', desc: 'Everything within 5.5 m gets hit twice a second.', school: 'physical', durationMs: 6000, pulse: { everyMs: 500, r: 5.5, max: 10, base: 2.5, coeff: 0.32 } },
  // From talents.
  { ...foe, id: 'open_vein', name: 'Open Vein', desc: 'Bleeding.', school: 'physical', durationMs: 6000, tag: 'bleeding', tick: { everyMs: 1500, kind: 'damage', base: 0.5, coeff: 0.05 } },
  { ...foe, id: 'gut_wound', name: 'Doubled Over', desc: 'Movement speed {speed}.', school: 'physical', durationMs: 6000, speedMult: 0.7 },
  { ...foe, id: 'ringing_ears', name: 'Ringing Ears', desc: 'Damage dealt {done}.', school: 'physical', durationMs: 8000, damageDoneMult: 0.97 },
  { ...own, id: 'red_fist', name: 'Red Fist', desc: 'Weapon speed {haste}.', school: 'physical', durationMs: 8000, attackSpeedMult: 1.05 },
  { ...own, id: 'rhythm', name: 'In the Rhythm', desc: 'The next Cleave costs nothing and does 30% more damage.', school: 'physical', durationMs: 10_000, empowers: { of: ['cleave'], cost: 0, might: 0.3, spent: true } },
  { ...own, id: 'next_one', name: 'On to the Next', desc: 'Movement speed {speed}.', school: 'physical', durationMs: 5000, speedMult: 1.15 },

  // ── Mage ───────────────────────────────────────────────────────────────────────
  { ...foe, id: 'frost_nova', name: 'Frost Nova', desc: 'Movement speed {speed}.', school: 'frost', durationMs: 5000, speedMult: 0.35 },
  { ...foe, id: 'ablaze', name: 'Ablaze', desc: 'Fire damage over time.', school: 'fire', durationMs: 6000, tag: 'burning', tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.15 } },
  { ...foe, id: 'rimed', name: 'Rimed', desc: 'Movement speed {speed}.', school: 'frost', durationMs: 5000, speedMult: 0.7 },
  { ...foe, id: 'ember_brand', name: 'Ember Brand', desc: 'Fire damage over time.', school: 'fire', durationMs: 12_000, tag: 'burning', tick: { everyMs: 1500, kind: 'damage', base: 1.5, coeff: 0.21 } },
  { ...own, id: 'glass_ward', name: 'Glass Ward', desc: 'Swallows damage until it breaks.', school: 'arcane', durationMs: 10_000, absorb: { base: 14, coeff: 0.85 } },
  { ...own, id: 'clear_mind', name: 'Clear Mind', desc: '{regen} Mana a second.', school: 'arcane', durationMs: 8000, regen: 8 },
  { ...foe, id: 'chilled', name: 'Chilled', desc: 'Movement speed {speed}.', school: 'frost', durationMs: 1600, speedMult: 0.65 },
  { ...foe, id: 'lulled', name: 'Lulled', desc: 'Asleep. Any damage wakes it.', school: 'arcane', durationMs: 12_000, stun: true, fragile: true },
  { ...own, id: 'stoked', name: 'Stoked', desc: 'The next Firebolt or Meteor needs no casting and does 15% more damage.', school: 'fire', durationMs: 15_000, maxStacks: 2, empowers: { of: ['firebolt', 'meteor'], cast: 0, might: 0.15, spent: true } },
  { ...foe, id: 'stillness', name: 'Stillness', desc: 'Frozen stiff.', school: 'frost', durationMs: 4000, stun: true },
  { ...foe, id: 'dragged', name: 'Dragged', desc: 'Movement speed {speed}.', school: 'arcane', durationMs: 1600, speedMult: 0.35 },
  { ...own, id: 'banked_embers', name: 'Banked Embers', desc: 'Regaining health.', school: 'holy', durationMs: 12_000, tick: { everyMs: 2000, kind: 'heal', base: 4, coeff: 0.3 } },
  { ...own, id: 'hearthward', name: 'Hearthward', desc: 'Swallows damage until it is gone.', school: 'holy', durationMs: 12_000, absorb: { base: 14, coeff: 1.05 } },
  { ...own, id: 'lantern_light', name: 'Lantern Light', desc: 'Damage taken {taken}.', school: 'holy', durationMs: 1600, damageTakenMult: 0.85 },
  // From talents.
  { ...foe, id: 'smoulder', name: 'Smouldering', desc: 'Fire damage over time.', school: 'fire', durationMs: 6000, tag: 'burning', tick: { everyMs: 1500, kind: 'damage', base: 0.5, coeff: 0.055 } },
  { ...own, id: 'backdraft', name: 'Backdraft', desc: 'The next Flashfire costs nothing and does 40% more damage.', school: 'fire', durationMs: 12_000, empowers: { of: ['flashfire'], cost: 0, might: 0.4, spent: true } },
  { ...own, id: 'loose_thread', name: 'Loose Thread', desc: 'The next Arcane Blast costs nothing and does 30% more damage.', school: 'arcane', durationMs: 12_000, empowers: { of: ['arcane_blast'], cost: 0, might: 0.3, spent: true } },
  { ...own, id: 'slipped', name: 'Slipped Away', desc: 'The next Rime Lance needs no casting.', school: 'arcane', durationMs: 8000, empowers: { of: ['rime_lance'], cast: 0, spent: true } },
  { ...own, id: 'wool_blanket', name: 'Wool Blanket', desc: 'Damage taken {taken}.', school: 'holy', durationMs: 8000, damageTakenMult: 0.98 },
  { ...own, id: 'second_helping', name: 'Second Helping', desc: 'Regaining health.', school: 'holy', durationMs: 6000, tick: { everyMs: 2000, kind: 'heal', base: 1, coeff: 0.08 } },
  { ...own, id: 'nothing_wasted', name: 'Nothing Wasted', desc: 'Swallows damage until it is gone.', school: 'holy', durationMs: 10_000, absorb: { base: 0, coeff: 0 } },

  // ── Ranger ─────────────────────────────────────────────────────────────────────
  { ...foe, id: 'volley', name: 'Pinned', desc: 'Movement speed {speed}.', school: 'physical', durationMs: 2500, speedMult: 0.65 },
  { ...foe, id: 'poison_arrow', name: 'Poison', desc: 'Nature damage over time.', school: 'nature', durationMs: 9000, tag: 'poisoned', tick: { everyMs: 1500, kind: 'damage', base: 2, coeff: 0.3 } },
  { ...foe, id: 'pinned', name: 'Nailed Down', desc: 'Movement speed {speed}.', school: 'physical', durationMs: 4000, speedMult: 0.15 },
  { ...foe, id: 'marked', name: 'Marked', desc: 'Damage taken {taken}.', school: 'physical', durationMs: 20_000, tag: 'marked', damageTakenMult: 1.05 },
  { ...foe, id: 'jawed', name: 'Caught', desc: 'Held fast, and bleeding.', school: 'physical', durationMs: 4000, speedMult: 0, tag: 'bleeding', tick: { everyMs: 1000, kind: 'damage', base: 1, coeff: 0.1 } },
  { ...own, id: 'field_dressing', name: 'Field Dressing', desc: 'Regaining health.', school: 'nature', durationMs: 10_000, tick: { everyMs: 2000, kind: 'heal', base: 5, coeff: 0.22 } },
  { ...own, id: 'smoked', name: 'In the Smoke', desc: 'Damage taken {taken}.', school: 'nature', durationMs: 4000, damageTakenMult: 0.6 },
  { ...own, id: 'held_breath', name: 'Held Breath', desc: 'The next Aimed Shot needs no drawing, does 25% more damage and is 40% likelier to crit.', school: 'physical', durationMs: 12_000, empowers: { of: ['aimed_shot'], cast: 0, might: 0.25, crit: 0.4, spent: true } },
  { ...foe, id: 'thorned', name: 'Among Thorns', desc: 'Movement speed {speed}.', school: 'nature', durationMs: 1600, speedMult: 0.5 },
  { ...own, id: 'knife_dance', name: 'Knife Dance', desc: 'Flense costs nothing. Movement speed {speed}.', school: 'physical', durationMs: 8000, speedMult: 1.2, empowers: { of: ['flense'], cost: 0, spent: false } },
  { ...foe, id: 'hound_bite', name: 'Hound Bite', desc: 'Bleeding.', school: 'physical', durationMs: 6000, tag: 'bleeding', tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.13 } },
  { ...foe, id: 'worried', name: 'Worried', desc: 'Movement speed {speed}, damage dealt {done}.', school: 'physical', durationMs: 6000, speedMult: 0.5, damageDoneMult: 0.8 },
  { ...own, id: 'both_of_us', name: 'Both of Us', desc: 'Damage dealt {done}. The hound bites faster.', school: 'nature', durationMs: 12_000, damageDoneMult: 1.12, petHaste: 1.4 },
  // From talents.
  { ...own, id: 'clear_line', name: 'A Clear Line', desc: 'The next Aimed Shot is drawn twice as fast and costs half.', school: 'physical', durationMs: 10_000, empowers: { of: ['aimed_shot'], cast: 0.5, cost: 0.5, spent: true } },
  { ...foe, id: 'through_the_gap', name: 'Through the Gap', desc: 'Bleeding.', school: 'physical', durationMs: 6000, tag: 'bleeding', tick: { everyMs: 1500, kind: 'damage', base: 0.5, coeff: 0.06 } },
  { ...foe, id: 'nettle_poison', name: 'Nettle Poison', desc: 'Nature damage over time.', school: 'nature', durationMs: 9000, tag: 'poisoned', tick: { everyMs: 1500, kind: 'damage', base: 0.5, coeff: 0.05 } },
  { ...own, id: 'riled', name: 'Off the Leash', desc: 'The hound bites faster.', school: 'nature', durationMs: 6000, petHaste: 1.1 },
];
