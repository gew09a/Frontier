import { by } from '../../author.ts';
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  hay_rick: { name: 'Great Rick', verb: 'Keep watch by it', doing: 'Settling down to watch', look: 'seed_sack', area: 'the_ricks', n: 1, at: by('the_ricks', { want: 'flat', within: 60 }), back: 90 },
  hay_bundle: { name: 'Stolen Hay', verb: 'Shoulder the hay', doing: 'Shouldering it', look: 'seed_sack', area: 'the_ricks' },
  charcoal: { name: 'Charcoal, Floating', verb: 'Fish it out', doing: 'Fishing it out', look: 'powder_keg', area: 'cold_forge', n: 8, want: 'shore', apart: 16 },
  bare_rock: { name: 'Bare Rock', verb: 'Fry the onion', doing: 'Frying, slowly', look: 'ember_brazier', area: 'kettles', n: 3, apart: 50, ms: 6000 },
  measuring_spot: { name: 'Trodden Spot', verb: 'Push the stick down', doing: 'Pushing it down', look: 'tally_post', area: 'the_lie', n: 9, apart: 28, ms: 2400 },
  firebreak: { name: 'Peg and String', verb: 'Cut along the string', doing: 'Cutting', look: 'tally_post', area: 'the_lie', n: 11, apart: 20, ms: 2600 },
  old_grass: { name: 'The Oldest of It', verb: 'Strike the flint', doing: 'Striking the flint', look: 'seed_sack', area: 'the_lie', n: 1, at: by('the_lie', { want: 'flat', within: 50 }), ms: 3000, back: 90 },
  queue_stone: { name: 'Place Stone', verb: 'Set it back in line', doing: 'Setting it back', look: 'restless_grave', area: 'long_wait', n: 9, apart: 26, ms: 2200 },
  salt_block: { name: 'Loose Salt', verb: 'Lift the block', doing: 'Lifting it', look: 'stolen_crate', area: 'salt_licks', n: 4, apart: 40 },
  grave_box: { name: 'Fallen Grave', verb: 'Lift it, politely', doing: 'Lifting it', look: 'stolen_crate', area: 'kettles', n: 4, apart: 44, ms: 2600 },
  wind_pole: { name: 'Wind Pole', verb: 'Turn it to the wind', doing: 'Turning it till it hums', look: 'tally_post', area: 'whistling_field', n: 4, apart: 40, ms: 2400 },
  foal_bell: { name: 'Foal\'s Bell', verb: 'Pick up the bell', doing: 'Reaching for it', look: 'lost_hen', area: 'feather_steps', n: 3, apart: 40 },
  herd_gate: { name: 'Pen Gate', verb: 'Open the gate', doing: 'Untying it', look: 'tally_post', area: 'red_fence', n: 1, ms: 2400 },
  green_shoot: { name: 'First Green', verb: 'Put a thorn ring round it', doing: 'Setting thorns', look: 'moonpetal', area: 'last_turn', n: 9, apart: 24 },
  standing_beast: { name: 'Horns in the Clay', verb: 'Take the bearing', doing: 'Sighting along the horns', look: 'restless_grave', area: 'clay_ground', n: 9, apart: 26, ms: 2400 },
  lost_tack: { name: 'Mammoth Tack', verb: 'Roll up the strap', doing: 'Rolling it up', look: 'supply_crate', area: 'cold_grass', n: 4, apart: 40 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  cold_pie: { name: 'Cold Pie', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 190, worth: 32, minLevel: 22, effect: { t: 'eat', share: 0.8 } },
  sour_curd: { name: 'Sour Curd', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 120, worth: 20, minLevel: 22, effect: { t: 'eat', share: 0.65 } },
  gold_horn: { name: 'Beetle Horn', kind: 'junk', desc: 'Children in Haysend knock on it and say "come in".', worth: 86 },
  straw_plait: { name: 'Straw Plait', kind: 'junk', desc: 'Good for a hat, or for showing you are not in a hurry.', worth: 80 },
  notched_stick: { name: 'Notched Stick', kind: 'junk', desc: 'The mud goes up to the ninth notch.', worth: 90 },
  bone_grin: { name: 'Laugher\'s Jaw', kind: 'junk', desc: 'It still seems to be in on something.', worth: 88 },
  gold_hide: { name: 'Runner Hide', kind: 'junk', desc: 'Lies flat only if one points it downhill.', worth: 92 },
  quill: { name: 'Mane Quill', kind: 'junk', desc: 'Writes beautifully. Always the same word.', worth: 98 },
  tail_feather: { name: 'Singed Feather', kind: 'junk', desc: 'The kite had plans for it.', worth: 92 },
  sting: { name: 'Salted Sting', kind: 'junk', desc: 'Keeps for years. So does the grudge.', worth: 98 },
  place_peg: { name: 'Somebody\'s Place', kind: 'junk', desc: 'A pebble with a thumbprint. They will be wanting it back.', worth: 84 },
  red_strap: { name: 'Red Saddle Strap', kind: 'junk', desc: 'Worn through from the inside.', worth: 102 },
  baked_clay: { name: 'Baked Hoofprint', kind: 'junk', desc: 'Facing the way they all face.', worth: 108 },
  mammoth_wool: { name: 'Mammoth Wool', kind: 'junk', desc: 'A pillow, or a very small mammoth.', worth: 116 },
  warm_scale: { name: 'Warm Scale', kind: 'junk', desc: 'Do not take it to Haysend.', worth: 112 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  beetle: { coins: 'none', goods: [['gold_horn', 0.55]] }, thief: { coins: 'more', goods: [['straw_plait', 0.3], ['place_peg', 0.2], ['dice', 0.12], ['potion', 0.05]] }, saighe: { coins: 'some', goods: [['notched_stick', 0.5], ['potion', 0.05]] }, laugher: { coins: 'none', goods: [['bone_grin', 0.55]] },
  runner_beast: { coins: 'none', goods: [['gold_hide', 0.6]] }, quill: { coins: 'none', goods: [['quill', 0.6]] }, bird: { coins: 'none', goods: [['tail_feather', 0.55]] }, scorpion: { coins: 'none', goods: [['sting', 0.55]] },
  saddle: { coins: 'more', goods: [['red_strap', 0.45], ['trinket', 0.08], ['potion', 0.06]] }, clay: { coins: 'some', goods: [['baked_clay', 0.5]] }, mammoth: { coins: 'none', goods: [['mammoth_wool', 0.9]] }, ash: { coins: 'none', goods: [['warm_scale', 0.55]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  slake: { title: 'Slake, Quenched Steel', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 24, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 27, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 26, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 29, rarity: 'uncommon' }] },
  tilt: { title: 'Joss Tilt, Coats and Leather', goods: [], racks: [{ slots: BODY, ilvl: 24, rarity: 'common' }, { slots: BODY, ilvl: 27, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 28, rarity: 'uncommon' }] },
  wisp: { title: 'Wisp\'s, Nothing That Sparks', goods: ['bread', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['back', 'neck'], ilvl: 25, rarity: 'common' }] },
  cold_plate: { title: 'The Cold Plate', goods: ['bread', 'cold_pie', 'sour_curd'] },
  brona: { title: 'Second of Two, Iron', goods: ['potion', 'might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 26, rarity: 'uncommon' }, { slots: ['hands', 'feet', 'waist'], ilvl: 26, rarity: 'uncommon' }] },
  only: { title: 'Only\'s, No Waiting', goods: ['potion', 'swift', 'bark'], racks: [{ slots: ['ring', 'trinket', 'neck'], ilvl: 26, rarity: 'uncommon' }, { slots: ['ring'], ilvl: 28, rarity: 'rare' }] },
  after_you: { title: 'The After You', goods: ['bread', 'cold_pie', 'sour_curd'] },
  bishop: { title: 'Kasper, with the Bishop', goods: ['potion', 'might', 'swift'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 29, rarity: 'uncommon' }, { slots: ['chest', 'shoulders', 'legs'], ilvl: 29, rarity: 'uncommon' }] },
  bread_tent: { title: 'Fenna, with Bread', goods: ['bread', 'cold_pie', 'sour_curd'] },
  axle: { title: 'Off the Tail of the Wagon', goods: ['bread', 'sour_curd', 'potion', 'bark'], racks: [{ slots: ['feet', 'back'], ilvl: 26, rarity: 'uncommon' }] },
  geese: { title: 'Two Geese, Late', goods: ['potion', 'swift', 'might'], racks: [{ slots: ['trinket', 'back'], ilvl: 28, rarity: 'uncommon' }, { slots: ['trinket'], ilvl: 30, rarity: 'rare' }] },
};
