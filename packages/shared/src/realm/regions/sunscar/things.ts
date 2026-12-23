import { by } from '../../author.ts';
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── Last Shade ──
  cracked_jar: { name: 'Cracked Jar', verb: 'Pitch the crack', doing: 'Holding it shut with a thumb', look: 'seed_sack', area: 'dry_side' },
  well_cord: { name: 'Knotted Well Cord', verb: 'Count the knots', doing: 'Counting', look: 'tally_post', area: 'thorn_flats', n: 6, apart: 60 },
  rain_jar: { name: 'Jar Marked "Oil"', verb: 'Shoulder it', doing: 'Listening to it slosh', look: 'supply_crate', area: 'thorn_flats' },
  false_cup: { name: 'Full Cup, Suspiciously Heavy', verb: 'Tip it out', doing: 'Counting pebbles', look: 'stolen_crate', area: 'the_feet' },
  // ── Saltgate ──
  splash: { name: 'Damp Patch', verb: 'Kneel and look', doing: 'Looking at the feet', look: 'moonpetal', area: 'ribbon', n: 8, apart: 34, ms: 2400 },
  old_cup: { name: 'Cup in the Salt', verb: 'Chip it out', doing: 'Chipping', look: 'egg_sac', area: 'white_pan', n: 9, apart: 40, ms: 2400 },
  // ── The Pan ──
  salt_find: { name: 'Something in the Salt', verb: 'Saw it free', doing: 'Sawing', look: 'fishing_net', area: 'white_pan', n: 5, apart: 40, ms: 2800 },
  the_boat: { name: 'A Boat, Upright, in the Salt', verb: 'Take the other handle', doing: 'Pull, and pull, and rest', look: 'supply_crate', area: 'white_pan', n: 1, at: by('quay', 'e', 190, { want: 'flat', within: 90 }), back: 90 },
  // ── The dunes ──
  sky_glass: { name: 'Root of Sky-Glass', verb: 'Dig round it', doing: 'Digging, with the fingers', look: 'moonpetal', area: 'glass_field', n: 5, apart: 36, ms: 2600 },
  drum: { name: 'Wedding Drum', verb: 'Wind it up', doing: 'Winding, and not breathing', look: 'powder_keg', area: 'long_dunes', n: 1 },
  // ── The kings ──
  king_jar: { name: 'Jar, in Case He Should Ask', verb: 'Lift it down', doing: 'Lifting it down quietly', look: 'supply_crate', area: 'tomb_road', n: 2 },
  statue_belt: { name: 'King Up to His Chin', verb: 'Dig down to the belt', doing: 'Digging down to the belt', look: 'restless_grave', area: 'half_buried', n: 3, apart: 40, ms: 3000 },
  // ── Hook Harbour ──
  well_lid: { name: 'Locked Well', verb: 'Break the lid', doing: 'Leaning on the bar', look: 'storehouse_chest', area: 'dry_wells', n: 3, apart: 34, ms: 2800 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  flat_bread: { name: 'Bread Baked on a Shield', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 190, worth: 32, minLevel: 28, effect: { t: 'eat', share: 0.65 } },
  date_goat: { name: 'Goat With Dates', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 300, worth: 48, minLevel: 28, effect: { t: 'eat', share: 0.8 } },
  coiled_skin: { name: 'Skin Like a Well Rope', kind: 'junk', desc: 'Two people have pulled on it by mistake. One of each.', worth: 104 },
  sting: { name: 'Sting, Corked', kind: 'junk', desc: 'The cork is not for show.', worth: 112 },
  jaw_bone: { name: 'White Jawbone', kind: 'junk', desc: 'It has cracked other bones for what was in them.', worth: 104 },
  court_feather: { name: 'Black Feather', kind: 'junk', desc: 'Judges\' clerks pay for these. They do not like to be told why.', worth: 108 },
  odd_button: { name: 'Something the Wind Had', kind: 'junk', desc: 'A button, a coin, half a letter. "My dear, do not".', worth: 116 },
  silver_spout: { name: 'Small Silver Spout', kind: 'junk', desc: 'Worn on the collar by Jugs.', worth: 122 },
  pebble: { name: 'Very Smooth Pebble', kind: 'junk', desc: 'Sold eleven times as water.', worth: 110 },
  mirror_bit: { name: 'Bit of Mirror', kind: 'junk', desc: 'One eye. It looks surprised.', worth: 120 },
  salt_slip: { name: 'Slip Off a Toe', kind: 'junk', desc: '"Settled in full." It does not say by whom.', worth: 118 },
  worm_ring: { name: 'Ring From a Worm', kind: 'junk', desc: 'It is a tooth. The hole is where the other tooth was.', worth: 128 },
  blue_paint: { name: 'Flake of Blue Paint', kind: 'junk', desc: 'As fresh as the day they shut the door.', worth: 126 },
  frog_leg: { name: 'Leg of Something', kind: 'junk', desc: 'It is not a frog\'s. There are none.', worth: 124 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  snake: { coins: 'none', goods: [['coiled_skin', 0.55], ['venom', 0.2]] }, scorpion: { coins: 'none', goods: [['sting', 0.55], ['coinage', 0.12]] }, dog: { coins: 'none', goods: [['jaw_bone', 0.55]] }, bird: { coins: 'none', goods: [['court_feather', 0.55], ['trinket', 0.06]] },
  dust: { coins: 'none', goods: [['odd_button', 0.6]] }, measure: { coins: 'more', goods: [['silver_spout', 0.4], ['flat_bread', 0.1], ['potion', 0.05]] }, seller: { coins: 'more', goods: [['pebble', 0.5], ['dice', 0.15], ['potion', 0.05]] },
  mirror: { coins: 'more', goods: [['mirror_bit', 0.5], ['trinket', 0.06], ['potion', 0.05]] }, laid: { coins: 'none', goods: [['salt_slip', 0.6]] }, worm: { coins: 'none', goods: [['worm_ring', 0.55], ['trinket', 0.08]] }, tomb: { coins: 'some', goods: [['blue_paint', 0.5], ['coinage', 0.25]] }, frog: { coins: 'none', goods: [['frog_leg', 0.55]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  fourth_tree: { title: 'The Fourth Tree', goods: ['date_goat', 'flat_bread', 'potion'] },
  two_fathom: { title: 'Two-Fathom, Blades and Straps', goods: ['potion', 'swift', 'bark'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 28, rarity: 'common' }, { slots: BODY, ilvl: 28, rarity: 'common' }, { slots: ['weapon'], ilvl: 30, rarity: 'uncommon' }] },
  covered_cup: { title: 'The Covered Cup', goods: ['date_goat', 'flat_bread', 'potion'] },
  pavo: { title: 'Pavo, Swords and Hats', goods: ['might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 31, rarity: 'common' }, { slots: ['head'], ilvl: 32, rarity: 'uncommon' }, { slots: ['weapon'], ilvl: 33, rarity: 'uncommon' }] },
  sela: { title: 'Sela, Cloth, Leather, Mail', goods: ['bark'], racks: [{ slots: BODY, ilvl: 31, rarity: 'common' }, { slots: ['chest', 'legs', 'back'], ilvl: 32, rarity: 'uncommon' }] },
  mirel: { title: 'Mirel, All Sealed', goods: ['potion', 'swift', 'bark', 'might'], racks: [{ slots: ['neck', 'trinket'], ilvl: 32, rarity: 'uncommon' }] },
  long_awning: { title: 'Under the Awning', goods: ['date_goat', 'flat_bread', 'potion', 'swift'], racks: [{ slots: ['hands', 'feet', 'waist'], ilvl: 32, rarity: 'uncommon' }] },
  storm_glass: { title: 'Storm Glass', goods: ['swift'], racks: [{ slots: ['weapon'], ilvl: 34, rarity: 'uncommon' }, { slots: ['ring', 'trinket'], ilvl: 33, rarity: 'uncommon' }, { slots: ['ring'], ilvl: 34, rarity: 'rare' }] },
  bitter_end: { title: 'The Bitter End', goods: ['date_goat', 'flat_bread', 'potion'] },
  gerda: { title: 'Gerda, Hooks and Blades', goods: ['potion', 'bark', 'might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 34, rarity: 'common' }, { slots: BODY, ilvl: 34, rarity: 'common' }, { slots: ['weapon', 'chest', 'legs'], ilvl: 36, rarity: 'uncommon' }] },
};
