import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from '../../draft.ts';

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── Lastlight and the road ──
  bench: { name: 'Bench, Row B', verb: 'Wipe it down', doing: 'Wiping off the film', look: 'tally_post', area: 'noon_slope', n: 2, apart: 30 },
  road_post: { name: 'Post, Out', verb: 'Light it from your lamp', doing: 'Holding him up to it', look: 'tally_post', area: 'the_round', n: 9, want: 'road', apart: 24, ms: 2400 },
  // ── Candlecross and the High Numbers ──
  chink: { name: 'A Chink of Light', verb: 'Stuff it with wax', doing: 'Pressing it in', look: 'moonpetal', area: 'high_numbers', n: 3, apart: 30, ms: 2000 },
  shutter: { name: 'Closed Shutter', verb: 'Open it', doing: 'Digging out the wax', look: 'supply_crate', area: 'high_numbers', n: 3, apart: 30, ms: 2600 },
  pale_hen: { name: 'Hen, Going Round a House', verb: 'Pick her up', doing: 'Saying her name', look: 'lost_hen', area: 'high_numbers', n: 8, apart: 22 },
  last_window: { name: 'Window of Two Hundred and Eleven', verb: 'Set him on the sill', doing: 'Opening the shutter', look: 'supply_crate', area: 'high_numbers', n: 1, at: { by: 'high_numbers', dir: 'e', dist: 70, want: 'flat' }, back: 90 },
  sill_52: { name: 'The Sill at Fifty-Two', verb: 'Put Ellis in the window', doing: 'Turning him to face the street', look: 'supply_crate', area: 'high_numbers', n: 2, at: { by: 'candlecross', dir: 'e', dist: 30, want: 'flat', within: 34 }, apart: 5, ms: 4200 },
  // ── The Wake House, the church, the lake ──
  church_stone: { name: 'Headstone', verb: 'Read it', doing: 'Reading with a thumb', look: 'restless_grave', area: 'blind_church', n: 3, apart: 26, ms: 2200 },
  sunk_lamp: { name: 'Light Under the Water', verb: 'Bring it up', doing: 'Reaching down', look: 'moonpetal', area: 'blackwater', n: 8, want: 'shallows', apart: 20, ms: 2600 },
  // ── Dimhollow ──
  cut_rope: { name: 'Rope, Cut Through', verb: 'Splice it', doing: 'Splicing, by feel', look: 'wolf_snare', area: 'roperies', n: 4, apart: 34, ms: 2600 },
  // ── The heaps, the garden, the north ──
  dead_lantern: { name: 'Dead Lantern', verb: 'Read the base aloud', doing: 'Rubbing off the soot', look: 'powder_keg', area: 'lantern_heaps', n: 4, apart: 30, ms: 2200 },
  ash_bed: { name: 'Bed, Gone Over', verb: 'Dig it over', doing: 'Digging', look: 'restless_grave', area: 'ashgarden', n: 4, apart: 28, ms: 2600 },
  curtain: { name: 'Drawn Curtain', verb: 'Draw it back', doing: 'Pulling. It is heavy', look: 'fishing_net', area: 'curtains', n: 4, apart: 30, ms: 2800 },
  unopened: { name: 'Post, Unopened', verb: 'Open it', doing: 'Untying the twigs', look: 'seed_sack', area: 'rent_office', n: 4, apart: 30, ms: 2200 },
  tree_root: { name: 'Root of the Unlit Tree', verb: 'Knock three times', doing: 'Knocking, and waiting', look: 'tally_post', area: 'unlit_tree', n: 1, at: { by: 'landmark#1', want: 'flat', within: 40 }, back: 90 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  grey_bun: { name: 'Noon Bun', kind: 'food', desc: 'Restores 80% of your health over 10 sec. Only out of combat.', price: 320, worth: 54, minLevel: 35, effect: { t: 'eat', share: 0.8 } },
  white_perch: { name: 'White Perch', kind: 'food', desc: 'Restores 65% of your health over 10 sec. Only out of combat.', price: 210, worth: 36, minLevel: 34, effect: { t: 'eat', share: 0.65 } },
  pig_tallow: { name: 'Lump of Tallow', kind: 'junk', desc: 'Smokes, spits, smells of Sunday. It has never been anybody.', worth: 120 },
  soot_twist: { name: 'Twist of Soot', kind: 'junk', desc: 'Very fine. Somebody will make ink of it.', worth: 118 },
  rib_eye: { name: 'Eye, One of Several', kind: 'junk', desc: 'From along the ribs. It is not looking at anything now.', worth: 128 },
  grey_antler: { name: 'Hung Antler', kind: 'junk', desc: 'There are ribbons on it. Somebody made a wish once.', worth: 130 },
  black_plume: { name: 'Black Plume', kind: 'junk', desc: 'They use these for hearses. Now you know where they get them.', worth: 124 },
  pale_skin: { name: 'Shed Skin, White', kind: 'junk', desc: 'Four metres. It came off in one go.', worth: 134 },
  warm_glass: { name: 'Warm Lamp Glass', kind: 'junk', desc: 'It had been swallowed.', worth: 190 },
  hat_ribbon: { name: 'Hat Ribbon', kind: 'junk', desc: 'It weighs nothing. You have to look to see that you have it.', worth: 126 },
  watch_rattle: { name: 'Watchman\'s Rattle', kind: 'junk', desc: 'Worn smooth. It has been a long shift.', worth: 136 },
  dance_card: { name: 'Dance Card', kind: 'junk', desc: 'Every dance is taken. All of them by the same hand.', worth: 144 },
  red_ink: { name: 'Bottle of Red Ink', kind: 'junk', desc: 'Nearly empty. There are a great many like it.', worth: 146 },
  charcoal_heart: { name: 'Heart of Charcoal', kind: 'junk', desc: 'Burnt from the inside.', worth: 180 },
  dry_bowl: { name: 'Small Dry Bowl', kind: 'junk', desc: 'Cracked right across. Turned by hand, and kept clean.', worth: 128 },
  tin_key: { name: 'Little Tin Key', kind: 'junk', desc: 'For a lantern. Not that one.', worth: 130 },
  good_wax: { name: 'Cake of Good Wax', kind: 'junk', desc: 'No smell at all. That ought to have told somebody something.', worth: 140 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  tallow_pig: { coins: 'none', goods: [['pig_tallow', 0.6], ['tusk', 0.3]] }, soot: { coins: 'none', goods: [['soot_twist', 0.55]] }, gloam_cat: { coins: 'none', goods: [['rib_eye', 0.5]] }, hart: { coins: 'none', goods: [['grey_antler', 0.55]] }, bird: { coins: 'none', goods: [['black_plume', 0.6]] }, adder: { coins: 'none', goods: [['pale_skin', 0.5], ['venom', 0.3]] },
  eater: { coins: 'some', goods: [['warm_glass', 0.8]] }, thin: { coins: 'some', goods: [['hat_ribbon', 0.45]] }, watch: { coins: 'some', goods: [['watch_rattle', 0.5]] }, guest: { coins: 'more', goods: [['dance_card', 0.45], ['trinket', 0.1]] }, clerk: { coins: 'some', goods: [['red_ink', 0.55]] }, charwood: { coins: 'none', goods: [['charcoal_heart', 0.7]] },
  bowl: { coins: 'none', goods: [['dry_bowl', 0.55]] }, unlit: { coins: 'more', goods: [['tin_key', 0.35], ['potion', 0.05]] }, chandlery: { coins: 'more', goods: [['good_wax', 0.45], ['grey_bun', 0.06], ['potion', 0.05]] },
};

const BODY = ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet'] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  full_hour: { title: 'The Full Hour', goods: ['bread', 'stew', 'white_perch', 'grey_bun'] },
  buns: { title: 'Tarn, Buns and Sundries', goods: ['grey_bun', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['neck', 'ring'], ilvl: 36, rarity: 'uncommon' }] },
  stubbs: { title: 'Stubbs, Orange While You Wait', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 35, rarity: 'common' }, { slots: BODY, ilvl: 35, rarity: 'common' }, { slots: ['weapon', 'chest', 'legs'], ilvl: 37, rarity: 'uncommon' }] },
  lorimers: { title: 'Off the Cart', goods: ['white_perch', 'potion', 'swift'], racks: [{ slots: ['back', 'hands'], ilvl: 36, rarity: 'uncommon' }] },
  bakehouse: { title: 'Fifty-Two, Bread', goods: ['bread', 'stew', 'grey_bun'] },
  chandlery: { title: 'The Chandlery', goods: ['potion', 'swift', 'bark', 'might'], racks: [{ slots: ['offhand', 'trinket'], ilvl: 38, rarity: 'uncommon' }] },
  the_snug: { title: 'The Snug', goods: ['bread', 'stew', 'white_perch', 'grey_bun'] },
  number_sixteen: { title: 'Keep, Blacked Blades', goods: [], racks: [{ slots: ['weapon', 'offhand'], ilvl: 37, rarity: 'common' }, { slots: ['weapon', 'offhand'], ilvl: 40, rarity: 'common' }, { slots: ['weapon'], ilvl: 39, rarity: 'uncommon' }, { slots: ['weapon', 'offhand'], ilvl: 41, rarity: 'uncommon' }] },
  number_twenty: { title: 'Tallis, Bells Extra', goods: [], racks: [{ slots: BODY, ilvl: 37, rarity: 'common' }, { slots: BODY, ilvl: 40, rarity: 'common' }, { slots: ['chest', 'legs', 'head'], ilvl: 39, rarity: 'uncommon' }, { slots: ['shoulders', 'waist', 'wrists'], ilvl: 41, rarity: 'uncommon' }] },
  ropewalk: { title: 'The Ropewalk', goods: ['potion', 'swift', 'bark'], racks: [{ slots: ['waist', 'wrists', 'back'], ilvl: 39, rarity: 'uncommon' }] },
  warm_end: { title: 'The Warm End', goods: ['bread', 'stew', 'white_perch', 'grey_bun'] },
  by_ear: { title: 'Thrum, by Ear', goods: ['might'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 39, rarity: 'common' }, { slots: ['feet', 'hands', 'head'], ilvl: 39, rarity: 'uncommon' }] },
  given_up: { title: 'Cask, Given Up', goods: ['grey_bun', 'potion', 'swift', 'bark', 'might'], racks: [{ slots: ['weapon', 'chest'], ilvl: 40, rarity: 'uncommon' }, { slots: ['ring', 'neck', 'trinket'], ilvl: 41, rarity: 'rare' }] },
};
